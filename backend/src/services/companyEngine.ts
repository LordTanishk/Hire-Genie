import axios from "axios";

// ── Types ─────────────────────────────────────────────────────────────────────

export interface CompanyMatch {
  name: string;
  role: string;
  fitScore: number;
  whyFit: string;
  missingSkills: string[];
  hiringStatus: "Actively Hiring" | "Selective" | "Referral Only";
  applyLink: string;
}

// ── Fallback static dataset (30+ Indian + Global companies) ─────────────────
const COMPANY_DATASET = [
  { name: "Zomato", requiredSkills: ["React", "Node.js", "PostgreSQL", "Kafka", "Go"], dsaLevel: "Medium", hiringBar: "Mid+", hiringStatus: "Actively Hiring" as const, role: "Software Engineer", applyLink: "https://www.zomato.com/careers" },
  { name: "Razorpay", requiredSkills: ["Go", "Java", "React", "AWS", "Redis"], dsaLevel: "Hard", hiringBar: "Mid+", hiringStatus: "Actively Hiring" as const, role: "Backend Engineer", applyLink: "https://razorpay.com/jobs" },
  { name: "CRED", requiredSkills: ["React Native", "Kotlin", "Node.js", "Microservices"], dsaLevel: "Medium", hiringBar: "Senior", hiringStatus: "Selective" as const, role: "Mobile/Full-Stack Engineer", applyLink: "https://careers.cred.club" },
  { name: "Swiggy", requiredSkills: ["Java", "Go", "React", "Python", "Kafka"], dsaLevel: "Medium", hiringBar: "Mid+", hiringStatus: "Actively Hiring" as const, role: "Software Development Engineer", applyLink: "https://bytes.swiggy.com/careers" },
  { name: "PhonePe", requiredSkills: ["Java", "Spring Boot", "React", "MySQL", "Kubernetes"], dsaLevel: "Medium", hiringBar: "Mid+", hiringStatus: "Actively Hiring" as const, role: "Platform Engineer", applyLink: "https://www.phonepe.com/careers" },
  { name: "Meesho", requiredSkills: ["Python", "React", "Go", "PostgreSQL", "AWS"], dsaLevel: "Easy-Medium", hiringBar: "Junior+", hiringStatus: "Actively Hiring" as const, role: "Software Engineer", applyLink: "https://meesho.io/careers" },
  { name: "Zepto", requiredSkills: ["Node.js", "React", "MongoDB", "Redis", "Kafka"], dsaLevel: "Medium", hiringBar: "Mid", hiringStatus: "Actively Hiring" as const, role: "Full Stack Engineer", applyLink: "https://www.zepto.team/careers" },
  { name: "Groww", requiredSkills: ["React", "Spring Boot", "MySQL", "Kubernetes", "Python"], dsaLevel: "Medium", hiringBar: "Mid", hiringStatus: "Actively Hiring" as const, role: "Software Engineer", applyLink: "https://groww.in/company/careers" },
  { name: "Ola", requiredSkills: ["Java", "Go", "React Native", "Kafka", "PostgreSQL"], dsaLevel: "Medium", hiringBar: "Mid+", hiringStatus: "Selective" as const, role: "Backend Engineer", applyLink: "https://www.olacabs.com/careers" },
  { name: "Paytm", requiredSkills: ["Java", "PHP", "React", "MySQL", "Redis"], dsaLevel: "Medium", hiringBar: "Junior+", hiringStatus: "Actively Hiring" as const, role: "Software Engineer", applyLink: "https://paytm.com/about-us/careers" },
  { name: "BrowserStack", requiredSkills: ["Ruby", "Node.js", "React", "AWS", "Docker"], dsaLevel: "Medium", hiringBar: "Mid+", hiringStatus: "Actively Hiring" as const, role: "Software Engineer", applyLink: "https://www.browserstack.com/careers" },
  { name: "Freshworks", requiredSkills: ["Java", "Ruby", "React", "AWS", "Elasticsearch"], dsaLevel: "Medium", hiringBar: "Mid", hiringStatus: "Actively Hiring" as const, role: "Software Engineer", applyLink: "https://careers.freshworks.com" },
  { name: "Atlassian", requiredSkills: ["Java", "React", "Python", "AWS", "Kubernetes"], dsaLevel: "Hard", hiringBar: "Senior", hiringStatus: "Referral Only" as const, role: "Senior Software Engineer", applyLink: "https://www.atlassian.com/company/careers" },
  { name: "Flipkart", requiredSkills: ["Java", "Scala", "React", "Kafka", "Spark"], dsaLevel: "Hard", hiringBar: "Mid+", hiringStatus: "Actively Hiring" as const, role: "Software Development Engineer", applyLink: "https://www.flipkartcareers.com" },
  { name: "Airtel", requiredSkills: ["Node.js", "React", "Java", "MongoDB", "AWS"], dsaLevel: "Medium", hiringBar: "Mid", hiringStatus: "Actively Hiring" as const, role: "Full Stack Engineer", applyLink: "https://www.airtel.in/careers" },
  { name: "Lenskart", requiredSkills: ["Python", "React", "Node.js", "MySQL", "AWS"], dsaLevel: "Easy-Medium", hiringBar: "Junior+", hiringStatus: "Actively Hiring" as const, role: "Software Engineer", applyLink: "https://careers.lenskart.com" },
  { name: "ShareChat", requiredSkills: ["Python", "Go", "React Native", "Kafka", "Kubernetes"], dsaLevel: "Medium", hiringBar: "Mid+", hiringStatus: "Selective" as const, role: "Software Engineer", applyLink: "https://sharechat.com/careers" },
  { name: "Dunzo", requiredSkills: ["Python", "Node.js", "React", "PostgreSQL", "Redis"], dsaLevel: "Medium", hiringBar: "Mid", hiringStatus: "Selective" as const, role: "Backend Engineer", applyLink: "https://www.dunzo.com/careers" },
  { name: "Postman", requiredSkills: ["JavaScript", "Node.js", "React", "AWS", "Electron"], dsaLevel: "Medium", hiringBar: "Mid+", hiringStatus: "Actively Hiring" as const, role: "Software Engineer", applyLink: "https://www.postman.com/company/careers" },
  { name: "Chargebee", requiredSkills: ["Java", "Ruby", "React", "MySQL", "AWS"], dsaLevel: "Medium", hiringBar: "Mid", hiringStatus: "Actively Hiring" as const, role: "Software Engineer", applyLink: "https://www.chargebee.com/jobs" },
];

// ── Dynamic Company Matching with Groq ────────────────────────────────────────

export async function matchCompanies(candidateData: any, githubData?: any, leetcodeData?: any): Promise<CompanyMatch[]> {
  const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
  const API_KEY = process.env.GROQ_API_KEY;

  const userSkills = [
    ...(candidateData.techStack?.languages || []),
    ...(candidateData.techStack?.frontend || []),
    ...(candidateData.techStack?.backend || []),
  ].map((s: string) => s.toLowerCase());

  const leetcodeLevel = leetcodeData?.hardSolved > 20 ? "Hard" : leetcodeData?.mediumSolved > 50 ? "Medium" : "Easy-Medium";
  const githubScore = githubData?.score || 0;

  // Try AI-powered matching first
  if (API_KEY) {
    try {
      const prompt = `You are a senior engineering recruiter at top Indian tech companies. Based on the candidate profile below, select and rank the TOP 8 best-fit companies from the provided company list.

CANDIDATE PROFILE:
- Skills: ${userSkills.join(", ") || "Not specified"}
- LeetCode Level: ${leetcodeLevel} (${leetcodeData?.totalSolved || 0} problems solved)
- GitHub Score: ${githubScore}/40 (${githubData?.languages?.join(", ") || "No data"})
- Experience: ${candidateData.totalYoeMonths || 0} months
- Education: ${candidateData.education?.[0]?.institution || "Not specified"}

COMPANY LIST: ${COMPANY_DATASET.map(c => c.name).join(", ")}

For each selected company, respond with JSON array. Return ONLY the JSON array, no explanation:
[{
  "name": "company name (must be from list)",
  "role": "specific role title",
  "fitScore": number (0-100),
  "whyFit": "2-sentence explanation referencing specific candidate data",
  "missingSkills": ["skill1", "skill2"],
  "hiringStatus": "Actively Hiring" | "Selective" | "Referral Only",
  "applyLink": "careers site URL"
}]`;

      const res = await axios.post(
        GROQ_API_URL,
        {
          model: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
          reasoning_effort: "low",
          messages: [{ role: "user", content: prompt }],
          temperature: 0.3,
          response_format: { type: "json_object" },
        },
        {
          headers: { Authorization: `Bearer ${API_KEY}`, "Content-Type": "application/json" },
          timeout: 15000,
        }
      );

      const raw = res.data.choices[0].message.content;
      let parsed = JSON.parse(raw);

      // Handle both array and {companies: [...]} format
      const companies: CompanyMatch[] = Array.isArray(parsed) ? parsed : (parsed.companies || parsed.results || Object.values(parsed)[0]);

      if (Array.isArray(companies) && companies.length > 0) {
        // Merge apply links from dataset for any that AI didn't provide
        return companies.slice(0, 8).map((c: any) => {
          const dataset = COMPANY_DATASET.find(d => d.name.toLowerCase() === c.name?.toLowerCase());
          return {
            name: c.name,
            role: c.role || dataset?.role || "Software Engineer",
            fitScore: Math.max(Math.min(c.fitScore, 100), 20),
            whyFit: c.whyFit || "Strong technical profile match.",
            missingSkills: c.missingSkills || [],
            hiringStatus: c.hiringStatus || dataset?.hiringStatus || "Actively Hiring",
            applyLink: c.applyLink || dataset?.applyLink || `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(c.name)}+software+engineer`,
          };
        });
      }
    } catch (err: any) {
      console.error("[Company] Groq matching failed, falling back to rule-based:", err.message);
    }
  }

  // ── Fallback: Rule-based matching ────────────────────────────────────────
  return COMPANY_DATASET.map((company) => {
    let fitScore = 40; // baseline
    const missingSkills: string[] = [];

    company.requiredSkills.forEach((skill) => {
      if (userSkills.includes(skill.toLowerCase())) {
        fitScore += 8;
      } else {
        missingSkills.push(skill);
      }
    });

    if (candidateData.totalYoeMonths > 24) fitScore += 5;
    if (leetcodeLevel === "Hard") fitScore += 8;
    else if (leetcodeLevel === "Medium") fitScore += 4;
    if (githubScore > 25) fitScore += 5;

    const matchCount = company.requiredSkills.length - missingSkills.length;
    const whyFit = matchCount > 2
      ? `Profile matches ${matchCount}/${company.requiredSkills.length} required skills. ${company.dsaLevel === "Hard" && leetcodeLevel === "Hard" ? "Strong DSA level aligns with their bar." : ""}`
      : "Foundational skills present — targeting this role will require skill gap closure.";

    return {
      name: company.name,
      role: company.role,
      fitScore: Math.min(fitScore, 100),
      whyFit,
      missingSkills: missingSkills.slice(0, 3),
      hiringStatus: company.hiringStatus,
      applyLink: company.applyLink,
    };
  })
    .sort((a, b) => b.fitScore - a.fitScore)
    .slice(0, 8);
}
