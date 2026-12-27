// ─────────────────────────────────────────────────────────────────────────────
//  Resume Parser — pdfjs-dist (legacy Node build)
//  Handles every real-world resume edge case for Indian tech talent.
// ─────────────────────────────────────────────────────────────────────────────

// Silence pdfjs worker warnings in Node
const pdfjsLib = require('pdfjs-dist/legacy/build/pdf.js');
pdfjsLib.GlobalWorkerOptions.workerSrc = '';

// ─────────────────────────────────────────────────────────────────────────────
//  TYPES
// ─────────────────────────────────────────────────────────────────────────────

export interface ExtractedLink {
  url: string;
  source: 'annotation' | 'text' | 'inferred' | 'not_found';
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
  techStack: string[];
  claimedExperience: { company: string; role: string; endDate: string; durationMonths: number }[];
  totalYoeMonths: number;
  claimedProjects: string[];
  rawText: string;
  parseWarnings: string[];
}

// ─────────────────────────────────────────────────────────────────────────────
//  CONSTANTS
// ─────────────────────────────────────────────────────────────────────────────

const TECH_KEYWORDS = [
  'JavaScript','TypeScript','Python','Java','Kotlin','Swift','Go','Rust','C++','C#','Ruby','PHP','Scala',
  'React','Vue','Angular','Next.js','Nuxt','Svelte','Node.js','Express','FastAPI','Django','Flask','Spring',
  'MongoDB','PostgreSQL','MySQL','Redis','Elasticsearch','DynamoDB','Firebase','Supabase',
  'AWS','GCP','Azure','Docker','Kubernetes','Terraform','GitHub Actions','Jenkins','CI/CD','Vercel',
  'GraphQL','REST','gRPC','WebSockets','Kafka','RabbitMQ','Celery','Apollo',
  'TensorFlow','PyTorch','scikit-learn','Pandas','NumPy','LangChain','OpenAI','HuggingFace',
  'Linux','Git','Bash','Shell','PowerShell','Figma','TailwindCSS','SASS',
];

// ─────────────────────────────────────────────────────────────────────────────
//  PDF PAGE LOADING
// ─────────────────────────────────────────────────────────────────────────────

async function loadPdf(buffer: Buffer) {
  const data = new Uint8Array(buffer);
  return pdfjsLib.getDocument({ data, verbosity: 0 }).promise;
}

// ─────────────────────────────────────────────────────────────────────────────
//  URL PARSING HELPERS (NO REGEX)
// ─────────────────────────────────────────────────────────────────────────────

function tryParseUrl(text: string): URL | null {
  // Clean trailing commas, parentheses, etc. which might be attached to text
  let cleaned = text.trim();
  const badTrailing = [',', ')', ']', '.'];
  while (cleaned.length > 0 && badTrailing.includes(cleaned[cleaned.length - 1])) {
    cleaned = cleaned.slice(0, -1);
  }

  if (!cleaned) return null;

  // Most raw text won't have spaces if it's a URL, but label text might be split
  if (cleaned.includes(' ')) return null;

  if (!cleaned.toLowerCase().startsWith('http')) {
    // Only attempt if it looks kinda like a domain (has a dot) to avoid parsing random words
    if (!cleaned.includes('.')) return null;
    cleaned = 'https://' + cleaned;
  }

  try {
    return new URL(cleaned);
  } catch {
    return null;
  }
}

function classifyUrl(url: URL): 'github' | 'linkedin' | 'leetcode' | 'portfolio' | 'other' {
  const host = url.hostname.toLowerCase();
  if (host.includes('github.com')) return 'github';
  if (host.includes('linkedin.com')) return 'linkedin';
  if (host.includes('leetcode.com')) return 'leetcode';
  
  if (
    host.includes('netlify.app') ||
    host.includes('vercel.app') ||
    host.includes('github.io') ||
    host.includes('web.app') ||
    host.includes('pages.dev') ||
    host.includes('onrender.com')
  ) {
    return 'portfolio';
  }
  
  // Custom domains that aren't the major 3 platforms
  if (!['github.com', 'linkedin.com', 'leetcode.com'].some(p => host.includes(p))) {
    return 'portfolio';
  }

  return 'other';
}

function normalizeUrlString(url: URL): string {
  let str = url.toString().replace(/\/$/, '');
  return str;
}

// ─────────────────────────────────────────────────────────────────────────────
//  FIND NEARBY TEXT FOR AN ANNOTATION
// ─────────────────────────────────────────────────────────────────────────────

function findNearbyText(items: any[], annotRect: number[]): string {
  const [ax1, ay1, ax2, ay2] = annotRect;
  const TOL = 5; // ±5px tolerance
  const overlapping: string[] = [];

  for (const item of items) {
    if (!item.str || !item.transform) continue;
    const x = item.transform[4];
    const y = item.transform[5];
    const w = item.width  || 0;
    const h = item.height || 12;

    if (
      x + w >= ax1 - TOL &&
      x     <= ax2 + TOL &&
      y     >= ay1 - TOL &&
      y + h <= ay2 + TOL + 20
    ) {
      overlapping.push(item.str);
    }
  }

  return overlapping.join(' ').trim();
}

// ─────────────────────────────────────────────────────────────────────────────
//  NAME EXTRACTION
// ─────────────────────────────────────────────────────────────────────────────

function extractName(text: string): string | null {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  for (const line of lines.slice(0, 5)) {
    if (line.length > 60) continue;
    if (/@/.test(line) || /\d/.test(line)) continue;
    // 2+ capitalised words
    const words = line.split(/\s+/);
    const capitalised = words.filter(w => /^[A-Z][A-Za-z]+/.test(w) || /^[A-Z]+$/.test(w));
    if (capitalised.length >= 2 && words.length <= 6) {
      return line;
    }
  }
  return null;
}

// ─────────────────────────────────────────────────────────────────────────────
//  VARIOUS EXTRACTORS
// ─────────────────────────────────────────────────────────────────────────────

function extractEmail(text: string): string | null {
  const match = text.match(/[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}/);
  return match ? match[0].toLowerCase() : null;
}

function extractPhone(text: string): string | null {
  const match = text.match(
    /(?:\+91[\s-]?|0)?(?:\(?[6-9]\d{2}\)?[\s-]?)(?:\d{3}[\s-]?\d{4}|\d{7})/
  );
  return match ? match[0].replace(/\s/g, '') : null;
}

function extractTechStack(text: string): string[] {
  const found: string[] = [];
  const lower = text.toLowerCase();
  for (const tech of TECH_KEYWORDS) {
    if (lower.includes(tech.toLowerCase())) {
      found.push(tech);
    }
  }
  return [...new Set(found)];
}

function extractClaimedProjects(text: string): string[] {
  const projects: string[] = [];
  const projectSection = text.match(/projects?\s*\n([\s\S]{0,3000}?)(?:\n(?:experience|education|skills|certifications)\s*\n)/i);
  if (!projectSection) return projects;

  const lines = projectSection[1].split('\n');
  for (const line of lines) {
    const clean = line.trim();
    if (clean.length > 5 && clean.length < 80 && /^[A-Z]/.test(clean)) {
      if (!/^[-•|]/.test(clean) && !/^\d+\./.test(clean)) {
        projects.push(clean);
      }
    }
  }
  return projects.slice(0, 10);
}

// ─────────────────────────────────────────────────────────────────────────────
//  MAIN EXPORT
// ─────────────────────────────────────────────────────────────────────────────

export async function parseResume(pdfBuffer: Buffer): Promise<ResumeParseResult> {
  const warnings: string[] = [];
  let fullText = '';
  
  const finalLinks: ResumeParseResult['links'] = {
    github: { url: '', source: 'not_found', confidence: 0 },
    linkedin: { url: '', source: 'not_found', confidence: 0 },
    leetcode: { url: '', source: 'not_found', confidence: 0 },
    portfolio: { url: '', source: 'not_found', confidence: 0 }
  };
  
  const savedAnnotationLinks: { url: string, rawText: string }[] = [];

  const updateLinkIfBetter = (platform: keyof typeof finalLinks, url: string, source: ExtractedLink['source'], confidence: number) => {
    const pInfo = finalLinks[platform];
    const PRIORITY = { not_found: 0, inferred: 1, text: 2, annotation: 3 };
    if (PRIORITY[source] > PRIORITY[pInfo.source] || (PRIORITY[source] === PRIORITY[pInfo.source] && confidence > pInfo.confidence)) {
      finalLinks[platform] = { url, source, confidence };
    }
  };

  try {
    const pdf = await loadPdf(pdfBuffer);
    const numPages = pdf.numPages;

    for (let pageNum = 1; pageNum <= numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);

      // ── Text content ────────────────────────────────────────────────────
      const textContent = await page.getTextContent();
      const items = textContent.items as any[];
      const pageText = items.map((i: any) => i.str).join('\n');
      fullText += pageText + '\n';

      // ── Step 4: Text-based fallback (No regex) ──
      const lines = pageText.split('\n').map(l => l.trim()).filter(Boolean);
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];

        // Try direct parsing
        // We split by spaces just in case a line has "LinkedIn: linkedin.com/in/user"
        const tokens = line.split(/[\s|:]+/).filter(Boolean);
        for (const token of tokens) {
          const u = tryParseUrl(token);
          if (u) {
            const platform = classifyUrl(u);
            if (platform !== 'other') {
              updateLinkIfBetter(platform, normalizeUrlString(u), 'text', 0.8);
            }
          }
        }

        // Try sequential label parsing
        const lowerLine = line.toLowerCase();
        if (i < lines.length - 1) {
          const nextTokens = lines[i + 1].split(/[\s|:]+/).filter(Boolean);
          
          if (lowerLine.includes('github') || lowerLine.includes('linkedin') || lowerLine.includes('leetcode')) {
            for (const ntok of nextTokens) {
               const u = tryParseUrl(ntok);
               if (u) {
                 const platform = classifyUrl(u);
                 if (platform !== 'other') {
                    updateLinkIfBetter(platform, normalizeUrlString(u), 'inferred', 0.6);
                 }
               }
            }
          }
        }
      }

      // ── Annotation layer ────────────────────────────────────────────────
      try {
        const annotations = await page.getAnnotations();
        const linkAnns = annotations.filter((a: any) => a.subtype === 'Link');

        for (const annot of linkAnns) {
          let annotUrl: string | null = null;
          if (annot.url) annotUrl = annot.url;
          else if (annot.unsafeUrl) annotUrl = annot.unsafeUrl;
          else if (annot.action?.URI) annotUrl = annot.action.URI;
          else if (typeof annot.dest === 'string') annotUrl = annot.dest;

          if (!annotUrl) continue;
          if (annotUrl.startsWith('#') || annotUrl.startsWith('mailto:')) continue;

          // Process URL via new URL()
          const pUrl = tryParseUrl(annotUrl);
          if (!pUrl) continue; // Invalid URL
          
          const normalisedUrl = normalizeUrlString(pUrl);
          const nearbyText = annot.rect ? findNearbyText(items, annot.rect) : '';
          
          savedAnnotationLinks.push({ url: normalisedUrl, rawText: nearbyText || annotUrl });

          let assigned = false;
          
          // ── Step 2: Match text with annotations ──
          const textLower = nearbyText.toLowerCase();
          if (textLower.includes('github')) { updateLinkIfBetter('github', normalisedUrl, 'annotation', 0.95); assigned = true; }
          else if (textLower.includes('linkedin')) { updateLinkIfBetter('linkedin', normalisedUrl, 'annotation', 0.95); assigned = true; }
          else if (textLower.includes('leetcode')) { updateLinkIfBetter('leetcode', normalisedUrl, 'annotation', 0.95); assigned = true; }
          
          // ── Step 3: Handle icon-only links ──
          if (!assigned) {
            const platform = classifyUrl(pUrl);
            if (platform !== 'other') {
              updateLinkIfBetter(platform, normalisedUrl, 'annotation', 0.85);
            }
          }
        }
      } catch {
        warnings.push(`Could not read annotations on page ${pageNum}`);
      }
    }

    // ── Structured extraction ────────────────────────────────────────────
    const name      = extractName(fullText);
    const email     = extractEmail(fullText);
    const phone     = extractPhone(fullText);
    const techStack = extractTechStack(fullText);
    const claimedProjects = extractClaimedProjects(fullText);

    const yoeMatch = fullText.match(/(\d+)\+?\s*(?:years?|yrs?)\s*(?:of\s+)?(?:experience|exp)/i);
    const totalYoeMonths = yoeMatch ? parseInt(yoeMatch[1]) * 12 : 0;

    // Validate warnings
    if (finalLinks.github.source === 'not_found' && finalLinks.linkedin.source === 'not_found' && finalLinks.leetcode.source === 'not_found') {
      warnings.push('No platform links detected — you may need to add them manually.');
    }
    if (!name) warnings.push('Could not extract candidate name from first 5 lines.');
    if (!email) warnings.push('No email address found in resume.');

    return {
      name,
      email,
      phone,
      links: finalLinks,
      annotationLinks: savedAnnotationLinks,
      techStack,
      claimedExperience: [],
      totalYoeMonths,
      claimedProjects,
      rawText: fullText,
      parseWarnings: warnings,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    warnings.push(`PDF parsing failed: ${msg}`);
    return {
      name: null, email: null, phone: null,
      links: finalLinks,
      annotationLinks: [],
      techStack: [], claimedExperience: [],
      totalYoeMonths: 0, claimedProjects: [], rawText: '', parseWarnings: warnings,
    };
  }
}
