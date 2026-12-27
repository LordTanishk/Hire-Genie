// ─────────────────────────────────────────────────────────────────────────────
//  Resume Parser — pdfjs-dist (legacy Node build)
//  Handles every real-world resume edge case for Indian tech talent.
// ─────────────────────────────────────────────────────────────────────────────

// Silence pdfjs worker warnings in Node
const pdfjsLib = require("pdfjs-dist/legacy/build/pdf.js");
pdfjsLib.GlobalWorkerOptions.workerSrc = "";

// ─────────────────────────────────────────────────────────────────────────────
//  TYPES
// ─────────────────────────────────────────────────────────────────────────────

export interface ExtractedLink {
  url: string;
  source: "annotation" | "text" | "inferred" | "not_found";
  confidence: number;
}

export interface ResumeParseResult {
  name: string | null;
  email: string | null;
  phone: string | null;
  links: {
    github: ExtractedLink;
    linkedin: ExtractedLink;
    leetcode: ExtractedLink;
    portfolio: ExtractedLink;
  };
  annotationLinks: { url: string; rawText: string }[];
  techStack: {
    frontend: string[];
    backend: string[];
    devops: string[];
    databases: string[];
    languages: string[];
    other: string[];
  };
  claimedExperience: {
    company: string;
    role: string;
    startDate?: string;
    endDate?: string;
    durationMonths: number;
  }[];
  totalYoeMonths: number;
  claimedProjects: {
    title: string;
    description: string;
    tech?: string[];
  }[];
  rawText: string;
  parseWarnings: string[];
}

// ─────────────────────────────────────────────────────────────────────────────
//  CONSTANTS & CATEGORIES
// ─────────────────────────────────────────────────────────────────────────────

const SKILL_MAP = {
  languages: ["JavaScript", "TypeScript", "Python", "Java", "Kotlin", "Swift", "Go", "Rust", "C++", "C#", "Ruby", "PHP", "Scala", "Solidity"],
  frontend: ["React", "Vue", "Angular", "Next.js", "Nuxt", "Svelte", "TailwindCSS", "SASS", "Redux", "Zustand", "Framer Motion", "Three.js"],
  backend: ["Node.js", "Express", "FastAPI", "Django", "Flask", "Spring Boot", "NestJS", "GraphQL", "Apollo", "tRPC"],
  databases: ["PostgreSQL", "MongoDB", "MySQL", "Redis", "Elasticsearch", "DynamoDB", "Firebase", "Supabase", "Prisma", "Drizzle"],
  devops: ["AWS", "GCP", "Azure", "Docker", "Kubernetes", "Terraform", "Jenkins", "CI/CD", "GitHub Actions", "Vercel", "Linux", "Nginx"],
  other: ["Git", "Rest API", "WebSockets", "Kafka", "RabbitMQ", "Microservices", "Unit Testing", "Jest", "Cypress", "Agile"],
};

// ─────────────────────────────────────────────────────────────────────────────
//  HELPERS
// ─────────────────────────────────────────────────────────────────────────────

async function loadPdf(buffer: Buffer) {
  const data = new Uint8Array(buffer);
  return pdfjsLib.getDocument({ data, verbosity: 0 }).promise;
}

function tryParseUrl(text: string): URL | null {
  let cleaned = text.trim().replace(/[,\)\]\.]$/, "");
  if (!cleaned || cleaned.includes(" ")) return null;
  if (!cleaned.toLowerCase().startsWith("http")) {
    if (!cleaned.includes(".")) return null;
    cleaned = "https://" + cleaned;
  }
  try {
    return new URL(cleaned);
  } catch {
    return null;
  }
}

function classifyUrl(url: URL): "github" | "linkedin" | "leetcode" | "portfolio" | "other" {
  const host = url.hostname.toLowerCase();
  if (host.includes("github.com")) return "github";
  if (host.includes("linkedin.com")) return "linkedin";
  if (host.includes("leetcode.com")) return "leetcode";
  if (["netlify.app", "vercel.app", "github.io", "web.app", "pages.dev"].some((p) => host.includes(p))) return "portfolio";
  return "other";
}

function findNearbyText(items: any[], annotRect: number[]): string {
  const [ax1, ay1, ax2, ay2] = annotRect;
  const TOL = 5;
  return items
    .filter((it) => it.str && it.transform && it.transform[4] + (it.width || 0) >= ax1 - TOL && it.transform[4] <= ax2 + TOL && it.transform[5] >= ay1 - TOL && it.transform[5] <= ay2 + TOL + 20)
    .map((it) => it.str)
    .join(" ")
    .trim();
}

// ─────────────────────────────────────────────────────────────────────────────
//  EXTRACTORS
// ─────────────────────────────────────────────────────────────────────────────

function extractName(text: string): string | null {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  for (const line of lines.slice(0, 5)) {
    if (line.length > 50 || /@/.test(line) || /\d/.test(line)) continue;
    const words = line.split(/\s+/);
    if (words.length >= 2 && words.length <= 4 && words.every((w) => /^[A-Z]/.test(w))) return line;
  }
  return null;
}

function extractTechStack(text: string): ResumeParseResult["techStack"] {
  const lower = text.toLowerCase();
  const result: ResumeParseResult["techStack"] = { frontend: [], backend: [], devops: [], databases: [], languages: [], other: [] };

  for (const [category, skills] of Object.entries(SKILL_MAP)) {
    for (const skill of skills) {
      // Use word boundaries for more accuracy
      const regex = new RegExp(`\\b${skill.replace(".", "\\.")}\\b`, "i");
      if (regex.test(lower)) {
        (result as any)[category].push(skill);
      }
    }
  }
  return result;
}

function extractExperience(text: string): { totalMonths: number; blocks: ResumeParseResult["claimedExperience"] } {
  const blocks: ResumeParseResult["claimedExperience"] = [];
  // Basic heuristic: look for Month Year - (Month Year | Present)
  const dateRegex = /(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4}/gi;
  const presentRegex = /Present|Current|Now/i;

  const matches = text.matchAll(/([A-Z][A-Za-z\s]{2,40})\n.*?(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{4})\s*[\-–—]\s*(Present|Current|Now|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{4}))/gi);

  let totalMonths = 0;
  for (const match of matches) {
    const company = match[1].trim();
    const startMonth = match[2];
    const startYear = parseInt(match[3]);
    const endPart = match[4];

    let endMonth = new Date().getMonth();
    let endYear = new Date().getFullYear();

    if (!presentRegex.test(endPart)) {
      const endMatch = endPart.match(/(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{4})/i);
      if (endMatch) {
        endMonth = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"].indexOf(endMatch[1].toLowerCase().slice(0, 3));
        endYear = parseInt(endMatch[2]);
      }
    }

    const startIdx = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"].indexOf(startMonth.toLowerCase().slice(0, 3));
    const months = (endYear - startYear) * 12 + (endMonth - startIdx);
    
    if (months > 0 && months < 300) {
      blocks.push({ company, role: "Unknown", durationMonths: months, startDate: `${startMonth} ${startYear}`, endDate: endPart });
      totalMonths += months;
    }
  }

  return { totalMonths, blocks };
}

// ─────────────────────────────────────────────────────────────────────────────
//  MAIN
// ─────────────────────────────────────────────────────────────────────────────

export async function parseResume(pdfBuffer: Buffer): Promise<ResumeParseResult> {
  const warnings: string[] = [];
  let fullText = "";
  const finalLinks: ResumeParseResult["links"] = {
    github: { url: "", source: "not_found", confidence: 0 },
    linkedin: { url: "", source: "not_found", confidence: 0 },
    leetcode: { url: "", source: "not_found", confidence: 0 },
    portfolio: { url: "", source: "not_found", confidence: 0 },
  };

  const updateLinkIfBetter = (platform: keyof typeof finalLinks, url: string, source: ExtractedLink["source"], confidence: number) => {
    const pInfo = finalLinks[platform];
    const PRIORITY = { not_found: 0, inferred: 1, text: 2, annotation: 3 };
    if (PRIORITY[source] > PRIORITY[pInfo.source] || (PRIORITY[source] === PRIORITY[pInfo.source] && confidence > pInfo.confidence)) {
      finalLinks[platform] = { url, source, confidence };
    }
  };

  try {
    const pdf = await loadPdf(pdfBuffer);
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const items = textContent.items as any[];
      const pageText = items.map((it) => it.str).join(" ");
      fullText += pageText + "\n";

      // Link detection in text
      const tokens = pageText.split(/[\s|:]+/).filter(Boolean);
      for (const token of tokens) {
        const u = tryParseUrl(token);
        if (u) {
          const platform = classifyUrl(u);
          if (platform !== "other") updateLinkIfBetter(platform, u.toString().replace(/\/$/, ""), "text", 0.8);
        }
      }

      // Annotations
      const annots = await page.getAnnotations();
      for (const annot of annots.filter((a: any) => a.subtype === "Link")) {
        const url = annot.url || annot.unsafeUrl || annot.action?.URI;
        if (!url || url.startsWith("#") || url.startsWith("mailto:")) continue;
        const pUrl = tryParseUrl(url);
        if (!pUrl) continue;
        const platform = classifyUrl(pUrl);
        const nearby = annot.rect ? findNearbyText(items, annot.rect) : "";
        if (platform !== "other") updateLinkIfBetter(platform, pUrl.toString().replace(/\/$/, ""), "annotation", 0.95);
      }
    }

    const { totalMonths, blocks } = extractExperience(fullText);

    return {
      name: extractName(fullText),
      email: fullText.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/)?.[0].toLowerCase() || null,
      phone: fullText.match(/(?:\+91[\s-]?|[0])?[6-9]\d{9}/)?.[0] || null,
      links: finalLinks,
      annotationLinks: [],
      techStack: extractTechStack(fullText),
      claimedExperience: blocks,
      totalYoeMonths: totalMonths,
      claimedProjects: [], // For intelligence engine to extract via LLM later
      rawText: fullText,
      parseWarnings: warnings,
    };
  } catch (err: any) {
    return {
      name: null, email: null, phone: null, links: finalLinks, annotationLinks: [], techStack: { frontend: [], backend: [], devops: [], databases: [], languages: [], other: [] },
      claimedExperience: [], totalYoeMonths: 0, claimedProjects: [], rawText: "", parseWarnings: ["Parsing Error: " + err.message],
    };
  }
}
