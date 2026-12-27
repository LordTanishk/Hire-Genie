// ── Types ─────────────────────────────────────────────────────────────────────

export interface DataSourceStatus {
  status: "verified" | "partial" | "unverified";
  confidence: number; // 0–100
  detail: string;
  lastActive?: string;
}

export interface VerificationResult {
  dataSources: {
    github: DataSourceStatus;
    leetcode: DataSourceStatus;
    resume: DataSourceStatus;
    linkedin: DataSourceStatus;
  };
  conflicts: {
    type: "skill_mismatch" | "experience_gap" | "platform_discrepancy";
    severity: "high" | "medium" | "low";
    message: string;
  }[];
  verifications: {
    label: string;
    status: "verified" | "unverified" | "partial";
    source: string;
  }[];
  proofPoints: number; // 0–100
}

export async function verifyClaims(
  resumeData: any,
  githubData: any,
  leetcodeData: any,
  linkedinData: any
): Promise<VerificationResult> {
  const conflicts: VerificationResult["conflicts"] = [];
  const verifications: VerificationResult["verifications"] = [];
  let proofPoints = 0;

  // ── 1. GitHub Source Analysis ─────────────────────────────────────────────
  let githubSource: DataSourceStatus;
  if (githubData.totalRepos > 0) {
    const confidence = Math.min(50 + githubData.totalStars + githubData.languages.length * 5, 100);
    githubSource = {
      status: githubData.score > 15 ? "verified" : "partial",
      confidence,
      detail: `${githubData.totalRepos} repos, ${githubData.totalStars} stars, ${githubData.languages.length} languages`,
      lastActive: githubData.topRepos?.[0]?.name ? "Recent" : "Unknown",
    };
    proofPoints += githubData.score > 20 ? 25 : 10;
  } else {
    githubSource = {
      status: "unverified",
      confidence: 0,
      detail: "No GitHub data available or profile is private",
    };
  }

  // ── 2. LeetCode Source Analysis ───────────────────────────────────────────
  let leetcodeSource: DataSourceStatus;
  if (leetcodeData.totalSolved > 100) {
    leetcodeSource = {
      status: "verified",
      confidence: Math.min(40 + leetcodeData.mediumSolved * 0.5 + leetcodeData.hardSolved * 1, 100),
      detail: `${leetcodeData.totalSolved} solved (E:${leetcodeData.easySolved} M:${leetcodeData.mediumSolved} H:${leetcodeData.hardSolved})`,
    };
    proofPoints += 20;
    verifications.push({ label: "Algorithmic Problem Solving", status: "verified", source: `LeetCode (${leetcodeData.totalSolved} solved)` });
  } else if (leetcodeData.totalSolved > 0) {
    leetcodeSource = {
      status: "partial",
      confidence: Math.min(10 + leetcodeData.totalSolved * 0.3, 50),
      detail: `${leetcodeData.totalSolved} problems solved — limited evidence`,
    };
    proofPoints += 5;
    verifications.push({ label: "Algorithmic Problem Solving", status: "partial", source: `LeetCode (${leetcodeData.totalSolved} solved)` });
  } else {
    leetcodeSource = {
      status: "unverified",
      confidence: 0,
      detail: "No LeetCode activity found",
    };
    verifications.push({ label: "Algorithmic Problem Solving", status: "unverified", source: "LeetCode" });
  }

  // ── 3. Resume Source Analysis ─────────────────────────────────────────────
  const hasBasicInfo = !!(resumeData.name && resumeData.email);
  const hasExperience = resumeData.claimedExperience?.length > 0;
  const hasTechStack = resumeData.techStack?.languages?.length > 0;

  const resumeConfidence = (hasBasicInfo ? 30 : 0) + (hasExperience ? 30 : 0) + (hasTechStack ? 40 : 0);
  const resumeSource: DataSourceStatus = {
    status: resumeConfidence > 60 ? "verified" : resumeConfidence > 30 ? "partial" : "unverified",
    confidence: resumeConfidence,
    detail: `Name: ${hasBasicInfo ? "✓" : "✗"}, Experience: ${hasExperience ? "✓" : "✗"}, Tech Stack: ${hasTechStack ? "✓" : "✗"}`,
  };
  if (hasBasicInfo) proofPoints += 10;
  if (hasExperience) proofPoints += 10;

  // ── 4. LinkedIn Source Analysis ───────────────────────────────────────────
  const hasLinkedIn = !!(linkedinData?.url || resumeData?.links?.linkedin?.url);
  const linkedinSource: DataSourceStatus = hasLinkedIn
    ? {
        status: "partial",
        confidence: 40,
        detail: "LinkedIn link detected — profile content not scraped (privacy-safe)",
      }
    : {
        status: "unverified",
        confidence: 0,
        detail: "No LinkedIn URL found in resume",
      };
  if (hasLinkedIn) proofPoints += 10;

  // ── 5. Cross-Verification: Resume Skills vs GitHub ────────────────────────
  const resumeSkills = [
    ...(resumeData.techStack?.languages || []),
    ...(resumeData.techStack?.frontend || []),
    ...(resumeData.techStack?.backend || []),
  ];
  const githubLanguages = (githubData.languages || []).map((l: string) => l.toLowerCase());

  resumeSkills.forEach((skill: string) => {
    if (githubLanguages.includes(skill.toLowerCase())) {
      verifications.push({ label: skill, status: "verified", source: "GitHub Language Stats" });
      proofPoints += 3;
    } else if (["React", "Python", "TypeScript", "Node.js", "Java"].includes(skill)) {
      conflicts.push({
        type: "skill_mismatch",
        severity: "medium",
        message: `Claimed ${skill} proficiency but no GitHub evidence found. Add a project using ${skill}.`,
      });
    }
  });

  return {
    dataSources: {
      github: githubSource,
      leetcode: leetcodeSource,
      resume: resumeSource,
      linkedin: linkedinSource,
    },
    conflicts,
    verifications,
    proofPoints: Math.min(proofPoints, 100),
  };
}
