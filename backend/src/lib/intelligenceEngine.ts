// ═══════════════════════════════════════════════════════════════════════════
// HireGenie — Deep Candidate Intelligence Engine
// All logic: skill graph, depth detection, claim/proof validation,
// gap detection, scoring, seniority inference, market alignment
// Used by BOTH student (single) and recruiter (bulk XLSX) flows
// ═══════════════════════════════════════════════════════════════════════════

interface SkillNode {
  frameworks: string[];
  applications: string[];
  roles: string[];
}

const SKILL_GRAPH: Record<string, SkillNode> = {
  JavaScript: {
    frameworks: ["React", "Vue", "Angular", "Next.js", "Node.js", "Express", "NestJS", "Svelte"],
    applications: ["REST API", "SPA", "SSR", "Microservices", "WebSockets"],
    roles: ["Frontend Developer", "Backend Developer", "Full Stack Developer"],
  },
  TypeScript: {
    frameworks: ["Angular", "NestJS", "Next.js", "React", "tRPC"],
    applications: ["Enterprise APIs", "Type-safe backends", "React apps"],
    roles: ["Full Stack Developer", "Backend Developer", "Frontend Developer"],
  },
  Python: {
    frameworks: ["Django", "FastAPI", "Flask", "Celery", "SQLAlchemy"],
    applications: ["ML pipelines", "REST API", "Data processing", "Automation"],
    roles: ["Backend Developer", "Data Scientist", "ML Engineer"],
  },
  Java: {
    frameworks: ["Spring Boot", "Hibernate", "JUnit", "Maven"],
    applications: ["Enterprise APIs", "Microservices", "Android"],
    roles: ["Backend Developer", "Android Developer", "Enterprise Engineer"],
  },
  Go: {
    frameworks: ["Gin", "Echo", "gRPC"],
    applications: ["High-performance APIs", "Microservices", "CLI tools"],
    roles: ["Backend Developer", "DevOps Engineer", "Systems Engineer"],
  },
  Rust: {
    frameworks: ["Actix", "Tokio", "Axum"],
    applications: ["Systems programming", "WebAssembly", "High-performance services"],
    roles: ["Systems Engineer", "Backend Developer"],
  },
  "C++": {
    frameworks: ["Boost", "Qt", "OpenCV"],
    applications: ["Systems software", "Game engines", "Embedded", "Competitive programming"],
    roles: ["Systems Engineer", "Game Developer", "Embedded Engineer"],
  },
  "C#": {
    frameworks: [".NET", "ASP.NET", "Unity", "Entity Framework"],
    applications: ["Enterprise apps", "Game development", "Windows apps"],
    roles: ["Backend Developer", "Game Developer", ".NET Engineer"],
  },
  Kotlin: {
    frameworks: ["Android SDK", "Ktor", "Spring"],
    applications: ["Android apps", "Backend APIs"],
    roles: ["Android Developer", "Backend Developer"],
  },
  Swift: {
    frameworks: ["SwiftUI", "UIKit", "Combine"],
    applications: ["iOS apps", "macOS apps"],
    roles: ["iOS Developer", "Mobile Developer"],
  },
};

const MARKET_DEMAND: Record<string, string> = {
  JavaScript: "High", TypeScript: "High", Python: "High", React: "High",
  "Node.js": "High", SQL: "High", Git: "High", Docker: "High",
  AWS: "High", "System Design": "High", DSA: "High", "REST API": "High",
  Go: "High", Java: "High", Kubernetes: "High", "CI/CD": "High",
  Vue: "Medium", Angular: "Medium", Django: "Medium", "Flask": "Medium",
  "FastAPI": "Medium", MongoDB: "Medium", Redis: "Medium", GraphQL: "Medium",
  "C#": "Medium", ".NET": "Medium", Kotlin: "Medium", Swift: "Medium",
  PostgreSQL: "Medium", MySQL: "Medium", "Spring Boot": "Medium",
  Rust: "Medium", "C++": "Medium", Scala: "Low", Haskell: "Low",
  "Assembly": "Low", Perl: "Low", COBOL: "Low",
};

const SKILL_KEYWORDS = [
  "JavaScript","TypeScript","Python","Java","C++","C#","Go","Rust","Kotlin","Swift","Scala","Ruby","PHP","Perl","R",
  "React","Angular","Vue","Next.js","Nuxt","Svelte","Gatsby","Remix",
  "Node.js","Express","NestJS","Fastify","Django","Flask","FastAPI","Spring","Spring Boot","Laravel","Rails",
  "MongoDB","PostgreSQL","MySQL","SQLite","Redis","Cassandra","Elasticsearch","DynamoDB","Firestore","Supabase",
  "Docker","Kubernetes","Terraform","Ansible","Jenkins","GitHub Actions","CircleCI","GitLab CI",
  "AWS","GCP","Azure","Vercel","DigitalOcean","Heroku","Netlify","Cloudflare",
  "GraphQL","REST","gRPC","WebSockets","RabbitMQ","Kafka","NATS",
  "Git","Linux","Bash","Shell","PowerShell","Makefile",
  "HTML","CSS","Tailwind","Bootstrap","SASS","CSS Modules","Styled Components",
  "Machine Learning","Deep Learning","TensorFlow","PyTorch","Scikit-learn","Pandas","NumPy","Matplotlib",
  "System Design","Microservices","CI/CD","Agile","Scrum","TDD","BDD","OOP","Functional Programming",
  "React Native","Flutter","Ionic","Xamarin","Android","iOS",
  "SQL","NoSQL","ORM","Prisma","Sequelize","SQLAlchemy","Hibernate",
  "JWT","OAuth","OpenID","Auth0","Firebase","Blockchain","Web3","Solidity",
  "OpenAI","Langchain","RAG","Pinecone","Weaviate","Embeddings","LLMs","Groq","Claude",
];

const COMPANY_PROFILES: Record<string, any> = {
  Razorpay:   { stack: ["Node.js","Java","Go","React","PostgreSQL","Redis","Kafka"], domain: "Fintech", dsaWeight: 0.35 },
  Zepto:      { stack: ["Python","Go","React","PostgreSQL","Redis","Kubernetes"], domain: "Quick Commerce", dsaWeight: 0.40 },
  CRED:       { stack: ["Kotlin","Java","React Native","PostgreSQL","Kafka"], domain: "Fintech", dsaWeight: 0.40 },
  Meesho:     { stack: ["Java","Python","React","MongoDB","Kafka","AWS"], domain: "E-commerce", dsaWeight: 0.35 },
  PhonePe:    { stack: ["Java","Go","React","PostgreSQL","Redis","Kafka"], domain: "Fintech", dsaWeight: 0.45 },
  Swiggy:     { stack: ["Go","Java","React","PostgreSQL","DynamoDB","Redis"], domain: "Food Tech", dsaWeight: 0.45 },
  Zomato:     { stack: ["Go","Python","React","PostgreSQL","Redis","Kubernetes"], domain: "Food Tech", dsaWeight: 0.40 },
  Flipkart:   { stack: ["Java","Kotlin","React","Cassandra","Kafka","Spark"], domain: "E-commerce", dsaWeight: 0.45 },
};

export function extractResumeSignals(resumeText: string) {
  if (!resumeText || resumeText.trim().length < 10) {
    return {
      skills: [] as string[], experience: [] as string[], projects: [] as string[], rawText: "",
      name: null as string | null, hasContent: false,
    };
  }

  const text = resumeText;
  const lower = text.toLowerCase();

  const foundSkills = SKILL_KEYWORDS.filter((s) =>
    lower.includes(s.toLowerCase())
  );
  const uniqueSkills = [...new Set(foundSkills)];

  const expPatterns = [
    /(\w[\w\s]+?)\s*\|\s*(\w[\w\s,]+?)\s*\|\s*(\w[\w\s,-]+?\d{4})/g,
    /(?:Software|Frontend|Backend|Full.?Stack|Data|DevOps|Mobile)[\w\s]+?(?:at|@|,\s*)[\w\s]+?(?:20\d{2})/gi,
    /(?:intern|engineer|developer|analyst|lead|senior|junior)[\s\S]{0,100}?(?:20\d{2})/gi,
  ];
  const experience: string[] = [];
  for (const re of expPatterns) {
    const matches = text.match(re) || [];
    experience.push(...matches.slice(0, 5));
  }

  const projectPattern = /(?:project[:\s]+|built\s+|developed\s+|created\s+)([\w\s\-–]+?)(?:\n|•|–|-|:)/gi;
  const projects: string[] = [];
  let pm;
  while ((pm = projectPattern.exec(text)) !== null && projects.length < 8) {
    const p = pm[1]?.trim();
    if (p && p.length > 3 && p.length < 80) projects.push(p);
  }

  const firstLine = text.split("\n").find((l) => l.trim().length > 3 && l.trim().length < 60);
  const name = firstLine ? firstLine.trim() : null;

  return {
    skills: uniqueSkills,
    experience: experience.slice(0, 6),
    projects: projects.slice(0, 6),
    rawText: text.slice(0, 6000),
    name,
    hasContent: text.trim().length > 100,
  };
}

export function analyzeGitHubDeep(githubData: any) {
  if (!githubData?.dataAvailable) {
    return {
      available: false,
      techStack: [] as string[],
      bias: "Unknown",
      complexityTier: "Unknown",
      activityStatus: "Inactive",
      score: 0,
      signals: [] as string[],
      languages: [] as string[],
      repos: 0,
      stars: 0,
    };
  }

  const repos = githubData.publicRepos || 0;
  const stars = githubData.totalStars || 0;
  const active = githubData.recentlyActiveRepos || 0;
  const langs = githubData.topLanguages || [];
  const topRepos = githubData.topRepos || [];

  const frontendLangs = ["JavaScript","TypeScript","HTML","CSS","Vue","React"];
  const backendLangs = ["Python","Java","Go","Rust","C#","C++","PHP","Ruby"];
  const frontendCount = langs.filter((l: string) => frontendLangs.includes(l)).length;
  const backendCount = langs.filter((l: string) => backendLangs.includes(l)).length;

  let bias = "Full Stack";
  if (frontendCount > backendCount + 1) bias = "Frontend";
  else if (backendCount > frontendCount + 1) bias = "Backend";

  let complexityScore = 0;
  const complexitySignals: string[] = [];

  for (const repo of topRepos.slice(0, 3)) {
    const desc = (repo.description || "").toLowerCase();
    const name = (repo.name || "").toLowerCase();

    if (/(microservice|real-time|scaling|distributed|kubernetes|kafka|websocket|streaming)/i.test(desc + name)) {
      complexityScore += 3;
      complexitySignals.push(`${repo.name}: advanced architecture detected`);
    } else if (/(auth|api|full.?stack|backend|database|crud|deploy|docker)/i.test(desc + name)) {
      complexityScore += 2;
      complexitySignals.push(`${repo.name}: intermediate project`);
    } else if (desc.length > 0 || repo.stars > 0) {
      complexityScore += 1;
      complexitySignals.push(`${repo.name}: basic project`);
    }
  }

  let complexityTier = "Basic";
  if (complexityScore >= 6) complexityTier = "Advanced";
  else if (complexityScore >= 3) complexityTier = "Intermediate";

  let activityStatus = "Inactive";
  if (active >= 5) activityStatus = "Very Active";
  else if (active >= 3) activityStatus = "Active";
  else if (active >= 1) activityStatus = "Moderate";

  const repoScore = Math.min(15, repos * 1.2);
  const starScore = Math.min(8, stars * 1.5);
  const activitySc = Math.min(10, active * 2);
  const langSc = Math.min(4, langs.length * 0.8);
  const complexitySc = Math.min(3, complexityScore * 0.5);
  const score = Math.round(Math.min(40, repoScore + starScore + activitySc + langSc + complexitySc));

  const skillGraphEntries: any[] = [];
  for (const lang of (langs.slice(0, 4) as string[])) {
    const graphNode = SKILL_GRAPH[lang];
    if (graphNode) {
      skillGraphEntries.push({
        language: lang,
        relatedFrameworks: graphNode.frameworks.slice(0, 3),
        possibleRoles: graphNode.roles,
      });
    }
  }

  return {
    available: true,
    repos,
    stars,
    activeRepos: active,
    languages: langs as string[],
    topRepos: topRepos.slice(0, 3),
    techStack: [
      ...langs,
      ...langs.flatMap((l: string) => SKILL_GRAPH[l]?.frameworks?.slice(0, 5) || []),
    ].slice(0, 20),
    bias,
    complexityTier,
    activityStatus,
    complexitySignals,
    skillGraphEntries,
    score,
  };
}

export function analyzeLeetCodeDeep(leetcodeData: any) {
  if (!leetcodeData?.dataAvailable) {
    return {
      available: false,
      level: "No Data",
      score: 0,
      signals: [] as string[],
      total: 0,
      easy: 0,
      medium: 0,
      hard: 0,
    };
  }

  const total = leetcodeData.totalSolved || 0;
  const easy = leetcodeData.easyCount || 0;
  const medium = leetcodeData.mediumCount || 0;
  const hard = leetcodeData.hardCount || 0;

  let level;
  if (total >= 300 && hard >= 50) level = "Expert";
  else if (total >= 200 || hard >= 30) level = "Strong";
  else if (total >= 100 || medium >= 50) level = "Intermediate";
  else if (total >= 30) level = "Beginner";
  else level = "Very Low";

  const totalScore = Math.min(10, (total / 250) * 10);
  const medScore = Math.min(8, (medium / 100) * 8);
  const hardScore = Math.min(7, (hard / 50) * 7);
  const score = Math.round(Math.min(25, totalScore + medScore + hardScore));

  const signals = [];
  if (total >= 200) signals.push(`${total} total problems — strong DSA coverage`);
  if (hard >= 20) signals.push(`${hard} hard problems — demonstrates advanced problem solving`);
  if (medium >= 80) signals.push(`${medium} medium problems — solid algorithmic foundation`);
  if (total < 50) signals.push(`Only ${total} problems solved — insufficient for most interviews`);
  if (hard < 10) signals.push("Hard problem count low — needs improvement for FAANG interviews");

  return {
    available: true,
    total,
    easy,
    medium,
    hard,
    level,
    ranking: leetcodeData.ranking || "N/A",
    score,
    signals,
  };
}

export function analyzeLinkedIn(linkedinUrl: string, resumeText: string) {
  const hasLink = !!(linkedinUrl && linkedinUrl.trim());
  const text = resumeText || "";

  const linkedinKeywords = [
    "open to work","seeking opportunities","available","summary","about",
    "recommendation","endorsed","publications","awards","certifications",
    "volunteering","projects","courses","honors",
  ];
  const foundKeywords = linkedinKeywords.filter((k) => text.toLowerCase().includes(k));

  const score = hasLink ? Math.min(15, 5 + foundKeywords.length * 2) : 0;

  const missingKeywords = [
    "Cloud/AWS/GCP keywords",
    "Open-source contributions",
    "Technical articles/posts",
    "Featured projects with live URLs",
    "Quantified achievements",
    "certifications",
    "Recommendations from colleagues",
  ];

  return {
    available: hasLink,
    profileUrl: linkedinUrl || null,
    score,
    foundKeywords,
    missingKeywords: missingKeywords.slice(0, 5),
    limitation: "LinkedIn does not allow automated scraping. Analysis uses resume proxy signals only.",
  };
}

export function detectSkillDepth(resumeSignals: any, githubDeep: any, targetRole: string) {
  const resumeSkills = new Set(resumeSignals.skills.map((s: string) => s.toLowerCase()));
  const githubLangs = new Set((githubDeep.languages || []).map((l: string) => l.toLowerCase()));
  const githubStack = new Set((githubDeep.techStack || []).map((s: string) => s.toLowerCase()));

  const provenSkills: string[] = [];
  const developingSkills: string[] = [];

  for (const skill of (resumeSignals.skills as string[])) {
    const sl = skill.toLowerCase();
    // Validated if found in GitHub languages or stack
    if (githubLangs.has(sl) || githubStack.has(sl)) {
      provenSkills.push(skill);
    } else {
      developingSkills.push(skill);
    }
  }

  // Also include GitHub languages that might not be in the resume
  for (const lang of (githubDeep.languages || [])) {
    const ll = lang.toLowerCase();
    if (!resumeSkills.has(ll) && lang !== "Unknown") {
      provenSkills.push(lang);
    }
  }

  const roleRequirements: Record<string, string[]> = {
    "Software Engineer": ["DSA", "System Design", "SQL", "Git", "Docker"],
    "Frontend Developer": ["React", "TypeScript", "CSS", "Performance optimization", "Testing"],
    "Backend Developer": ["Node.js", "SQL", "Docker", "Redis", "System Design"],
    "Full Stack Developer": ["React", "Node.js", "SQL", "Docker", "System Design"],
    "Data Scientist": ["Python", "Pandas", "Machine Learning", "SQL", "Statistics"],
    "DevOps Engineer": ["Docker", "Kubernetes", "CI/CD", "AWS", "Linux", "Terraform"],
    "ML Engineer": ["Python", "TensorFlow", "PyTorch", "Statistics", "System Design"],
    "Mobile Developer": ["React Native", "Flutter", "iOS", "Android", "REST API"],
  };

  const required = roleRequirements[targetRole] || roleRequirements["Software Engineer"];
  const allKnownSkills = new Set([...provenSkills, ...developingSkills].map((s) => s.toLowerCase()));
  
  const opportunityAreas: string[] = [];
  for (const req of required) {
    if (!allKnownSkills.has(req.toLowerCase())) {
      opportunityAreas.push(req);
    }
  }

  return {
    provenSkills: [...new Set(provenSkills)].slice(0, 15),
    developingSkills: [...new Set(developingSkills)].slice(0, 12),
    opportunityAreas: opportunityAreas.slice(0, 10),
  };
}

export function validateClaimsVsProof(resumeSignals: any, githubDeep: any, leetcodeDeep: any) {
  const resumeSkills = resumeSignals.skills as string[];
  const githubLangs = new Set((githubDeep.languages || []).map((s: string) => s.toLowerCase()));
  const githubStack = new Set((githubDeep.techStack || []).map((s: string) => s.toLowerCase()));

  const verified: string[] = [];
  const unverified: string[] = [];

  for (const skill of resumeSkills) {
    const sl = skill.toLowerCase();
    if (githubLangs.has(sl) || githubStack.has(sl)) {
      verified.push(skill);
    } else {
      unverified.push(skill);
    }
  }

  const claimsDSA = resumeSkills.some((s) =>
    ["dsa", "data structures", "algorithms", "competitive"].some((k) => s.toLowerCase().includes(k))
  );
  const provedDSA = leetcodeDeep.available && leetcodeDeep.total > 50;

  const claimVsProofFlags = [];
  if (claimsDSA && !provedDSA) {
    claimVsProofFlags.push("Claims DSA knowledge but LeetCode evidence is weak or missing");
  }
  if (!githubDeep.available && resumeSkills.length > 5) {
    claimVsProofFlags.push("Multiple skills claimed in resume but no GitHub evidence to verify");
  }

  return {
    verified,
    unverified,
    verificationRate: resumeSkills.length > 0
      ? Math.round((verified.length / resumeSkills.length) * 100)
      : 0,
    claimVsProofFlags,
    proofGaps: unverified.slice(0, 6),
  };
}

export function detectSeniority(githubDeep: any, leetcodeDeep: any, resumeSignals: any, claimsValidation: any) {
  let seniorityScore = 0;

  if (githubDeep.complexityTier === "Advanced") seniorityScore += 35;
  else if (githubDeep.complexityTier === "Intermediate") seniorityScore += 20;
  
  if (leetcodeDeep.level === "Expert") seniorityScore += 30;
  else if (leetcodeDeep.level === "Strong") seniorityScore += 20;

  seniorityScore += Math.min(20, claimsValidation.verificationRate * 0.2);

  let level: string;
  if (seniorityScore >= 75) level = "Senior";
  else if (seniorityScore >= 45) level = "Mid-Level";
  else if (seniorityScore >= 20) level = "Junior";
  else level = "Entry-level";

  return { level, seniorityScore: Math.round(Math.min(100, seniorityScore)) };
}

export function detectConsistencySignal(githubDeep: any, leetcodeDeep: any) {
  const signals: string[] = [];
  let status = "Inactive";

  if (githubDeep.activityStatus === "Very Active" || githubDeep.activityStatus === "Active") {
    status = "Active";
    signals.push("Strong consistency in public coding activity");
  } else if (githubDeep.available) {
    signals.push("GitHub activity is intermittent or historical");
  }

  return { status, signals };
}

export function detectGaps(resumeSignals: any, githubDeep: any, leetcodeDeep: any, linkedinAnalysis: any, targetRole: string) {
  const technicalGaps: any[] = [];
  const proofGaps: any[] = [];

  const skills = new Set(resumeSignals.skills.map((s: string) => s.toLowerCase()));

  const roleRequirements: Record<string, string[]> = {
    "Software Engineer": ["DSA", "System Design", "SQL", "Git", "Docker"],
    "Frontend Developer": ["React", "TypeScript", "CSS", "Performance optimization"],
    "Backend Developer": ["Node.js", "SQL", "Docker", "Redis", "System Design"],
  };

  const required = roleRequirements[targetRole] || roleRequirements["Software Engineer"];
  for (const req of required) {
    if (!skills.has(req.toLowerCase())) {
      technicalGaps.push({ skill: req, action: `Master ${req} through a dedicated project` });
    }
  }

  if (leetcodeDeep.total < 100) {
    technicalGaps.push({ skill: "DSA", action: "Solve more Medium-level problems on LeetCode" });
  }

  if (githubDeep.complexityTier === "Basic") {
    proofGaps.push({ gap: "Low Project Complexity", action: "Build a high-complexity system project (Auth, DB, Scaling)" });
  }

  return {
    technical: technicalGaps.slice(0, 5),
    proof: proofGaps.slice(0, 5),
    totalGaps: technicalGaps.length + proofGaps.length,
  };
}

export function computeMarketAlignment(resumeSignals: any, githubDeep: any) {
  const allSkills = [
    ...(resumeSignals.skills as string[]),
    ...(githubDeep.languages as string[]),
  ];
  const uniqueSkills = [...new Set(allSkills)];

  const highDemand = uniqueSkills.filter((s) => MARKET_DEMAND[s] === "High");

  return {
    highDemandSkills: highDemand,
    score: Math.min(100, highDemand.length * 15),
  };
}

export function computeMasterScore(githubDeep: any, leetcodeDeep: any, linkedinAnalysis: any, resumeSignals: any) {
  // TECHNICAL (70%) = GitHub (40) + LeetCode (30)
  const ghRaw = githubDeep.score; // 0-40 in github analyzer
  const lcRaw = Math.min(30, (leetcodeDeep.score / 25) * 30); // scale 25 to 30

  // HR (30%) = Resume (15) + LinkedIn (15)
  let resumeScore = 0;
  if (resumeSignals.hasContent) {
    resumeScore += 5;
    resumeScore += Math.min(10, resumeSignals.skills.length * 0.5 + resumeSignals.projects.length * 1);
  }
  const liScore = linkedinAnalysis.score; // 0-15

  const technicalSubtotal = ghRaw + lcRaw;
  const hrSubtotal = resumeScore + liScore;

  // PENALTIES
  let penalty = 0;
  if (githubDeep.available && (githubDeep.activityStatus === "Inactive" || githubDeep.activityStatus === "Unknown")) {
    penalty += 10; // GitHub inactive
  }
  if (githubDeep.available && githubDeep.complexityTier === "Basic") {
    penalty += 10; // No real projects
  }
  // Skill inconsistency (claimed in resume but not proven in GitHub/LeetCode)
  const verifiedRate = resumeSignals.skills.length > 0 
    ? (resumeSignals.skills.filter((s: string) => githubDeep.techStack.includes(s)).length / resumeSignals.skills.length)
    : 1;
  if (verifiedRate < 0.3 && resumeSignals.skills.length > 5) {
    penalty += 5;
  }

  const finalScore = Math.max(0, Math.min(100, technicalSubtotal + hrSubtotal - penalty));

  return {
    total: Math.round(finalScore),
    technical: Math.round(technicalSubtotal),
    hr: Math.round(hrSubtotal),
    breakdown: {
      github: Math.round(ghRaw),
      leetcode: Math.round(lcRaw),
      resume: Math.round(resumeScore),
      linkedin: Math.round(liScore),
    },
    penalty,
  };
}

export function computeCompanyMatches(masterScore: any, skillDepth: any, leetcodeDeep: any, githubDeep: any, targetRole: string) {
  const allSkills = new Set([
    ...skillDepth.provenSkills.map((s: string) => s.toLowerCase()),
    ...skillDepth.developingSkills.map((s: string) => s.toLowerCase()),
  ]);

  const matches: any[] = [];
  for (const [company, profile] of Object.entries(COMPANY_PROFILES)) {
    const requiredStack = profile.stack as string[];
    const matched = requiredStack.filter((s) => allSkills.has(s.toLowerCase()));
    const stackMatch = Math.round((matched.length / requiredStack.length) * 100);

    const dsaScore = leetcodeDeep.available ? Math.min(100, (leetcodeDeep.total / 150) * 100) : 0;
    
    // Fit score logic
    const fitScore = Math.round(stackMatch * 0.4 + dsaScore * profile.dsaWeight * 100 + masterScore.total * 0.2);

    matches.push({
      company,
      domain: profile.domain,
      fitScore: Math.min(99, fitScore),
      matchPercent: Math.min(99, fitScore),
      stackMatch,
      dsaScore: Math.round(dsaScore),
      matchedSkills: matched,
      gap: requiredStack.filter((s) => !allSkills.has(s.toLowerCase())).slice(0, 3)
    });
  }

  return matches.sort((a, b) => b.fitScore - a.fitScore);
}

export function runIntelligenceEngine(params: {
  githubData: any;
  leetcodeData: any;
  resumeText: string;
  linkedinUrl: string;
  targetRole?: string;
}) {
  const { githubData, leetcodeData, resumeText, linkedinUrl, targetRole } = params;

  const resumeSignals    = extractResumeSignals(resumeText);
  const githubDeep       = analyzeGitHubDeep(githubData);
  const leetcodeDeep     = analyzeLeetCodeDeep(leetcodeData);
  const linkedinAnalysis = analyzeLinkedIn(linkedinUrl, resumeText);
  
  const skillDepth       = detectSkillDepth(resumeSignals, githubDeep, targetRole || "Software Engineer");
  const claimsValidation = validateClaimsVsProof(resumeSignals, githubDeep, leetcodeDeep);
  const seniority        = detectSeniority(githubDeep, leetcodeDeep, resumeSignals, claimsValidation);
  const masterScore      = computeMasterScore(githubDeep, leetcodeDeep, linkedinAnalysis, resumeSignals);
  const gaps             = detectGaps(resumeSignals, githubDeep, leetcodeDeep, linkedinAnalysis, targetRole || "Software Engineer");
  const companyMatches   = computeCompanyMatches(masterScore, skillDepth, leetcodeDeep, githubDeep, targetRole || "Software Engineer");

  const dataCount = [githubDeep.available, leetcodeDeep.available, resumeSignals.hasContent, linkedinAnalysis.available].filter(Boolean).length;

  return {
    skills: {
      provenSkills: skillDepth.provenSkills,
      developingSkills: skillDepth.developingSkills,
      opportunityAreas: skillDepth.opportunityAreas,
    },
    profileScore: masterScore,
    hiringSignal: { verdict: masterScore.total > 70 ? 'Yes' : 'Maybe', summary: 'Analysis complete' },
    roadmap: {}, // Fill if needed
    recommendedBuilds: [],
    companies: companyMatches,
    referrals: {},
    _meta: {
      targetRole: targetRole || "Software Engineer",
      dataCount,
      githubDeep,
      leetcodeDeep,
      seniority,
      hasResume: !!resumeSignals.hasContent,
      hasLinkedin: !!linkedinAnalysis.available,
      claimsValidation
    }
  };
}

