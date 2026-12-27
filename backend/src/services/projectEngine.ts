// ── Types ─────────────────────────────────────────────────────────────────────

export interface ProjectRecommendation {
  title: string;
  whyThisProject: string;
  techStack: string[];
  steps: string[];
  estimatedTime: string;
  impactOnScore: string;
  targetCompanies: string[];
}

// ── Main Project Engine ───────────────────────────────────────────────────────

export async function generateProjects(
  resumeData: any,
  criticalGaps: string[],
  companies?: any[],
  leetcodeData?: any
): Promise<ProjectRecommendation[]> {
  const userSkills = new Set([
    ...(resumeData.techStack?.languages || []),
    ...(resumeData.techStack?.frontend || []),
    ...(resumeData.techStack?.backend || []),
  ].map((s: string) => s.toLowerCase()));

  const yoeMonths = resumeData.totalYoeMonths || 0;
  const isJunior = yoeMonths < 12;
  const isMid = yoeMonths >= 12 && yoeMonths < 36;

  const topCompanyNames = (companies || []).slice(0, 3).map((c: any) => c.name || c);
  const weakDsaTopics = leetcodeData?.weakTopics?.slice(0, 3) || [];

  const projects: ProjectRecommendation[] = [];

  // ── Project 1: Addresses top critical gap ─────────────────────────────────
  const primaryGap = criticalGaps?.[0] || "System Design";
  const gapLower = primaryGap.toLowerCase();

  // Determine tech stack for the gap project
  let gapTech: string[] = [];
  let gapSteps: string[] = [];
  let gapImpact = "";

  if (gapLower.includes("system design") || gapLower.includes("scalab")) {
    gapTech = ["Node.js", "Redis", "PostgreSQL", "Docker", "Nginx"];
    gapSteps = [
      "Design a URL shortener with rate limiting",
      "Add Redis caching layer for high-traffic routes",
      "Implement horizontal scaling with load balancer",
      "Add monitoring with health check endpoints",
      "Write architecture diagram in README",
    ];
    gapImpact = "+12 points: Demonstrates system design at scale — critical for companies like Razorpay, Swiggy";
  } else if (gapLower.includes("api") || gapLower.includes("backend")) {
    gapTech = ["Node.js", "Express", "PostgreSQL", "JWT", "Docker"];
    gapSteps = [
      "Build RESTful API with auth (JWT + refresh tokens)",
      "Add rate limiting and request validation",
      "Implement pagination and filtering",
      "Write OpenAPI/Swagger documentation",
      "Deploy to Railway or Render with CI/CD",
    ];
    gapImpact = "+8 points: Proves production API skills — essential for mid-level roles";
  } else if (gapLower.includes("react") || gapLower.includes("frontend")) {
    gapTech = ["React", "TypeScript", "Tailwind", "React Query", "Vite"];
    gapSteps = [
      "Build a data-rich dashboard with real API integration",
      "Implement optimistic updates and error states",
      "Add skeleton loaders and empty states for every view",
      "Achieve 90+ Lighthouse performance score",
      "Deploy to Vercel with custom domain",
    ];
    gapImpact = "+7 points: Shows senior-level frontend thinking";
  } else {
    gapTech = ["Python", "FastAPI", "PostgreSQL", "Redis", "Docker"];
    gapSteps = [
      `Research and prototype solution for ${primaryGap}`,
      "Build a working MVP with clean architecture",
      "Write comprehensive README with demo GIF",
      "Add tests for core business logic",
      "Deploy and share the live link",
    ];
    gapImpact = "+6 points: Directly addresses your most critical skill gap";
  }

  projects.push({
    title: `Gap-Filler: ${primaryGap} Showcase Project`,
    whyThisProject: `Your profile lacks demonstrated evidence of ${primaryGap}. Recruiters at ${topCompanyNames[0] || "top companies"} specifically look for this. Building this project directly addresses your #1 weak signal.`,
    techStack: gapTech,
    steps: gapSteps,
    estimatedTime: isMid ? "1–2 weeks" : "2–3 weeks",
    impactOnScore: gapImpact,
    targetCompanies: topCompanyNames,
  });

  // ── Project 2: GitHub visibility booster ─────────────────────────────────
  const userHasReact = userSkills.has("react");
  const apiTech = userHasReact
    ? ["React", "TypeScript", "Recharts", "TailwindCSS"]
    : ["Next.js", "TypeScript", "TailwindCSS", "Prisma"];

  projects.push({
    title: "GitHub Portfolio Dashboard — Open Source Tool",
    whyThisProject: "Public tools attract stars and followers. One popular open-source project can elevate your GitHub score by 15+ points and create passive recruiter discovery.",
    techStack: apiTech,
    steps: [
      "Build a GitHub stats visualizer using the GitHub API",
      "Add contribution heatmap and language breakdown charts",
      "Make it fully responsive with dark/light mode",
      "Add 'Powered by HireGenie' attribution for virality",
      "Submit to ProductHunt and GitHub trending",
    ],
    estimatedTime: "1 week",
    impactOnScore: "+15 GitHub score: First meaningful open-source tool with potential for stars",
    targetCompanies: topCompanyNames,
  });

  // ── Project 3: DSA-aligned backend project ────────────────────────────────
  if (weakDsaTopics.length > 0) {
    const dsaTopic = weakDsaTopics[0];
    projects.push({
      title: `Algorithm in Production: ${dsaTopic} Applied`,
      whyThisProject: `Your LeetCode data shows ${dsaTopic} as a weak area. Build a real project that visibly uses ${dsaTopic} — this is a powerful way to learn DSA while improving your GitHub quality simultaneously.`,
      techStack: ["Python", "FastAPI", "React", "TypeScript"],
      steps: [
        `Research real-world applications of ${dsaTopic}`,
        "Build an API that solves a practical problem using this algorithm",
        "Create a visual frontend showing the algorithm in action",
        "Benchmark your solution vs brute-force",
        "Write a detailed blog post explaining your implementation",
      ],
      estimatedTime: "1–2 weeks",
      impactOnScore: `+5 LeetCode understanding: Bridges gap between ${dsaTopic} theory and real-world application`,
      targetCompanies: topCompanyNames,
    });
  }

  // ── Project 4: Company-specific project ───────────────────────────────────
  const targetCompany = topCompanyNames[0];
  if (targetCompany) {
    const companyTechMap: Record<string, { tech: string[]; idea: string }> = {
      "Zomato":   { tech: ["React", "Node.js", "PostgreSQL", "Redis"], idea: "build a restaurant discovery feed with real-time seat availability" },
      "Razorpay": { tech: ["Node.js", "React", "TypeScript", "Stripe API"], idea: "build a payment gateway simulator with webhook handling" },
      "Swiggy":   { tech: ["React Native", "Node.js", "MongoDB", "Socket.io"], idea: "build a real-time delivery tracking system" },
      "CRED":     { tech: ["React", "Node.js", "PostgreSQL", "Tailwind"], idea: "build a minimalist credit score dashboard" },
      "PhonePe":  { tech: ["Java", "Spring Boot", "MySQL", "React"], idea: "build a UPI transaction simulator with analytics" },
    };

    const ctm = companyTechMap[targetCompany] || {
      tech: ["React", "Node.js", "MongoDB"],
      idea: "build a full-stack product clone of their core feature",
    };

    projects.push({
      title: `Company-Specific: ${targetCompany} Clone Feature`,
      whyThisProject: `Directly studying and building a core ${targetCompany} feature signals genuine interest and domain familiarity — it's a strong talking point in interviews.`,
      techStack: ctm.tech,
      steps: [
        `Study ${targetCompany}'s engineering blog for technical decisions`,
        `Prototype: ${ctm.idea}`,
        "Include production-grade error handling and tests",
        "Document your architectural choices in README",
        "Email to ${targetCompany} engineering blog / submit to Hacker News",
      ],
      estimatedTime: "2–3 weeks",
      impactOnScore: "+10 overall: Demonstrates company-specific domain knowledge — rare and memorable",
      targetCompanies: [targetCompany],
    });
  }

  return projects.slice(0, 4);
}
