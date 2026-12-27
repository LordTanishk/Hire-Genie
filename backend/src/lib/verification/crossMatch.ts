// ─────────────────────────────────────────────────────────────────────────────
//  Cross-verification: resume claims vs GitHub/LinkedIn evidence
// ─────────────────────────────────────────────────────────────────────────────

export interface ConflictFlag {
  claim: string;
  evidence: string;
  severity: 'low' | 'medium' | 'high';
}

// Simple Levenshtein distance
function levenshtein(a: string, b: string): number {
  const m = a.length, n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = a[i - 1] === b[j - 1]
        ? dp[i - 1][j - 1]
        : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[m][n];
}

function fuzzyMatch(a: string, b: string): boolean {
  if (!a || !b) return false;
  const dist = levenshtein(a.toLowerCase().trim(), b.toLowerCase().trim());
  return dist <= 3;
}

function looseMatch(a: string, b: string): boolean {
  if (!a || !b) return false;
  const aLower = a.toLowerCase();
  const bLower = b.toLowerCase();
  return aLower.includes(bLower) || bLower.includes(aLower) || fuzzyMatch(a, b);
}

// ─────────────────────────────────────────────────────────────────────────────
//  EXPORT
// ─────────────────────────────────────────────────────────────────────────────

export async function runCrossVerification(
  resume: any,
  github: any,
  linkedin: any
): Promise<ConflictFlag[]> {
  const flags: ConflictFlag[] = [];

  // ── 1. NAME_MATCH ─────────────────────────────────────────────────────────
  const resumeName: string = resume?.name || '';
  const githubRepoOwner: string = github?.repos?.[0]?.name || '';  // not owner, but check username from URL
  const linkedinName: string = linkedin?.currentRole?.split(' at ')?.[0] || '';

  if (resumeName && linkedinName && !fuzzyMatch(resumeName, linkedinName)) {
    flags.push({
      claim: `Resume name: "${resumeName}"`,
      evidence: `LinkedIn profile shows: "${linkedinName}"`,
      severity: 'medium',
    });
  }

  // ── 2. TEMPORAL_ALIGNMENT ─────────────────────────────────────────────────
  const claimedExperiences: any[] = resume?.claimedExperience || [];
  const last365Commits: number = github?.commitFrequency?.last365 || 0;

  for (const exp of claimedExperiences) {
    const durationMonths: number = exp.durationMonths || 0;
    const isCurrent = exp.endDate === 'present' || !exp.endDate;

    if (durationMonths > 3 && isCurrent && last365Commits < 10) {
      flags.push({
        claim: `Currently employed at ${exp.company || 'a company'} (claimed)`,
        evidence: `Only ${last365Commits} GitHub commits in last 365 days — low activity during claimed active employment`,
        severity: 'low',
      });
    }
  }

  // ── 3. TECH_CLAIM ─────────────────────────────────────────────────────────
  const resumeTechStack: string[] = resume?.techStack || [];
  const githubLanguages: string[] = (github?.primaryLanguages || []).map((l: string) => l.toLowerCase());
  const leetcodeTopics: string[] = (github?.topicsCovered || []).map((t: string) => t.toLowerCase());

  for (const tech of resumeTechStack) {
    const techLower = tech.toLowerCase();
    const inGitHub  = githubLanguages.some(l => l.includes(techLower) || techLower.includes(l));
    const inLeetCode = leetcodeTopics.some(t => t.includes(techLower) || techLower.includes(t));

    if (!inGitHub && !inLeetCode) {
      flags.push({
        claim: `Claimed skill: "${tech}"`,
        evidence: `No evidence of "${tech}" found in GitHub repositories or LeetCode topics`,
        severity: 'low',
      });
    }
  }

  // ── 4. PROJECT_CLAIM ──────────────────────────────────────────────────────
  const claimedProjects: string[] = resume?.claimedProjects || [];
  const githubRepoNames: string[] = (github?.repos || []).map((r: any) => (r.name || '').toLowerCase());

  for (const project of claimedProjects) {
    const projectLower = project.toLowerCase().replace(/[^a-z0-9]/g, '');
    const found = githubRepoNames.some(name => {
      const clean = name.replace(/[^a-z0-9]/g, '');
      return looseMatch(clean, projectLower);
    });

    if (!found) {
      flags.push({
        claim: `Project claimed in resume: "${project}"`,
        evidence: `No matching repository found on GitHub (checked ${githubRepoNames.length} repos)`,
        severity: 'low',
      });
    }
  }

  return flags;
}
