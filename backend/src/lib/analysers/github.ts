import fetch from 'node-fetch';

// ─────────────────────────────────────────────────────────────────────────────
//  TYPES
// ─────────────────────────────────────────────────────────────────────────────

export interface GitHubBreakdown {
  activityScore: number;
  projectQualityScore: number;
  codeDepthScore: number;
  commitQualityScore: number;
  collaborationScore: number;
}

export interface GitHubResult {
  score: number;
  breakdown: GitHubBreakdown;
  repos: { name: string; stars: number; language: string; topics: string[] }[];
  primaryLanguages: string[];
  commitFrequency: { last30: number; last90: number; last365: number };
  testCoverage: boolean;
  ciCdPresent: boolean;
  weakAreas: string[];
}

// ─────────────────────────────────────────────────────────────────────────────
//  DEFAULT / FALLBACK
// ─────────────────────────────────────────────────────────────────────────────

export function defaultGitHubResult(): GitHubResult {
  return {
    score: 0,
    breakdown: { activityScore: 0, projectQualityScore: 0, codeDepthScore: 0, commitQualityScore: 0, collaborationScore: 0 },
    repos: [],
    primaryLanguages: [],
    commitFrequency: { last30: 0, last90: 0, last365: 0 },
    testCoverage: false,
    ciCdPresent: false,
    weakAreas: ['GitHub not connected'],
  };
}

// ─────────────────────────────────────────────────────────────────────────────
//  HELPERS
// ─────────────────────────────────────────────────────────────────────────────

function ghHeaders(token?: string) {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'HireGenie/1.0',
  };
  if (token) headers['Authorization'] = `token ${token}`;
  return headers;
}

async function ghFetch<T>(url: string, token?: string): Promise<T> {
  const res = await fetch(url, { headers: ghHeaders(token) });
  if (!res.ok) {
    if (res.status === 403) {
      console.warn(`GitHub API Rate Limited on: ${url}`);
      return [] as any; // Return empty array or object as safe fallback
    }
    throw new Error(`GitHub API ${res.status}: ${url}`);
  }
  return res.json() as Promise<T>;
}

function daysAgo(n: number): string {
  return new Date(Date.now() - n * 86_400_000).toISOString();
}

// Meaningful commit message check
const NOISE_WORDS = /^(fix|wip|update|commit|add|minor|misc|test|asdf|temp|tmp|patch|oops|draft|changes?)\b/i;

// ─────────────────────────────────────────────────────────────────────────────
//  MAIN ANALYSER
// ─────────────────────────────────────────────────────────────────────────────

export async function analyseGitHub(
  token: string | undefined,
  githubUrl: string | undefined
): Promise<GitHubResult> {
  if (!githubUrl) return defaultGitHubResult();

  try {
    // Extract username from URL
    const username = githubUrl.replace(/https?:\/\/github\.com\//i, '').split('/')[0].trim();
    if (!username) return defaultGitHubResult();

    // ── 1. Fetch repos (up to 3 pages × 100) ─────────────────────────────
    let allRepos: any[] = [];
    for (let page = 1; page <= 3; page++) {
      const page_repos = await ghFetch<any[]>(
        `https://api.github.com/user/repos?per_page=100&sort=updated&page=${page}`,
        token
      );
      allRepos = allRepos.concat(page_repos);
      if (page_repos.length < 100) break;
    }

    // Top 10 repos by stars*2 + forks
    const topRepos = allRepos
      .sort((a, b) => (b.stargazers_count * 2 + b.forks_count) - (a.stargazers_count * 2 + a.forks_count))
      .slice(0, 10);

    // ── 2. Commits per top repo (last 365 days) ───────────────────────────
    const since365 = daysAgo(365);
    const commitCounts: Record<string, number[]> = {};

    await Promise.allSettled(
      topRepos.map(async (repo) => {
        const owner = repo.owner?.login || username;
        const commits = await ghFetch<any[]>(
          `https://api.github.com/repos/${owner}/${repo.name}/commits?since=${since365}&per_page=100`,
          token
        );
        commitCounts[repo.name] = commits.map((c: any) => new Date(c.commit?.author?.date).getTime());
      })
    );

    // ── 3. Languages for top 5 ────────────────────────────────────────────
    const langMap: Record<string, number> = {};
    await Promise.allSettled(
      topRepos.slice(0, 5).map(async (repo) => {
        const owner = repo.owner?.login || username;
        const langs = await ghFetch<Record<string, number>>(
          `https://api.github.com/repos/${owner}/${repo.name}/languages`,
          token
        );
        Object.entries(langs).forEach(([lang, bytes]) => {
          langMap[lang] = (langMap[lang] || 0) + (bytes as number);
        });
      })
    );
    const primaryLanguages = Object.entries(langMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([lang]) => lang);

    // ── 4. GraphQL: contributions ─────────────────────────────────────────
    let totalCommitContributions = 0;
    let totalPRContributions = 0;
    let contributionCalendar: any = null;

    try {
      const gqlRes = await fetch('https://api.github.com/graphql', {
        method: 'POST',
        headers: { ...ghHeaders(token), 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: `query {
            user(login: "${username}") {
              contributionsCollection {
                totalCommitContributions
                totalPullRequestContributions
                contributionCalendar {
                  totalContributions
                  weeks { contributionDays { contributionCount date } }
                }
              }
              pinnedItems(first: 6, types: REPOSITORY) {
                nodes { ... on Repository { name description stargazerCount } }
              }
            }
          }`,
        }),
      });
      const gql = (await gqlRes.json()) as any;
      const cc = gql?.data?.user?.contributionsCollection;
      if (cc) {
        totalCommitContributions = cc.totalCommitContributions || 0;
        totalPRContributions     = cc.totalPullRequestContributions || 0;
        contributionCalendar     = cc.contributionCalendar;
      }
    } catch { /* GraphQL optional */ }

    // ── Derive commit frequency ───────────────────────────────────────────
    const allTimestamps = Object.values(commitCounts).flat();
    const now = Date.now();
    const last30  = allTimestamps.filter(t => t > now - 30  * 86_400_000).length;
    const last90  = allTimestamps.filter(t => t > now - 90  * 86_400_000).length;
    const last365 = allTimestamps.filter(t => t > now - 365 * 86_400_000).length;

    // ── Current streak from calendar ─────────────────────────────────────
    let currentStreak = 0;
    let daysActiveLast365 = 0;
    if (contributionCalendar) {
      const days = contributionCalendar.weeks
        .flatMap((w: any) => w.contributionDays)
        .sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime());

      for (const day of days) {
        if (day.contributionCount > 0) {
          currentStreak++;
          daysActiveLast365++;
        } else if (currentStreak > 0) {
          break;
        }
      }
      daysActiveLast365 = days.filter((d: any) => d.contributionCount > 0).length;
    }

    // ── 5. Check for test/CI files ────────────────────────────────────────
    let testCoverage = false;
    let ciCdPresent = false;
    for (const repo of topRepos.slice(0, 5)) {
      try {
        const owner = repo.owner?.login || username;
        const tree = await ghFetch<any>(
          `https://api.github.com/repos/${owner}/${repo.name}/git/trees/HEAD?recursive=1`,
          token
        );
        const paths: string[] = (tree.tree || []).map((f: any) => f.path as string);
        if (paths.some(p => /\.(spec|test)\.[jt]sx?$/.test(p) || /\/tests?\//.test(p))) {
          testCoverage = true;
        }
        if (paths.some(p => /\.github\/workflows|\.travis\.yml|\.circleci/.test(p))) {
          ciCdPresent = true;
        }
      } catch { /* optional */ }
      if (testCoverage && ciCdPresent) break;
    }

    // ── 6. Commit message quality ─────────────────────────────────────────
    let meaningfulCount = 0;
    let totalCommitMessages = 0;
    await Promise.allSettled(
      topRepos.slice(0, 3).map(async (repo) => {
        const owner = repo.owner?.login || username;
        const commits = await ghFetch<any[]>(
          `https://api.github.com/repos/${owner}/${repo.name}/commits?per_page=30`,
          token
        );
        for (const c of commits) {
          const msg: string = c.commit?.message?.split('\n')[0] || '';
          totalCommitMessages++;
          if (msg.length > 10 && !NOISE_WORDS.test(msg)) meaningfulCount++;
        }
      })
    );

    // ─────────────────────────────────────────────────────────────────────
    //  SCORING
    // ─────────────────────────────────────────────────────────────────────

    // Activity (20 pts)
    const commitScore = Math.min(last90 / 100, 1) * 15;
    const streakScore = Math.min(currentStreak / 30, 1) * 3;
    const activeDayScore = Math.min(daysActiveLast365 / 200, 1) * 2;
    const activityScore = Math.round(commitScore + streakScore + activeDayScore);

    // Project quality (25 pts)
    const totalStars = allRepos.reduce((s, r) => s + (r.stargazers_count || 0), 0);
    const totalExternalForks = allRepos.reduce((s, r) => s + (r.forks_count || 0), 0);
    const starsScore     = Math.min(totalStars / 50, 1) * 10;
    const forksScore     = Math.min(totalExternalForks / 20, 1) * 5;
    const readmeScore    = topRepos.filter(r => r.description && r.description.length > 30).length >= 3 ? 5 : 2;
    const topicsScore    = topRepos.some(r => r.topics?.length > 0) ? 3 : 0;
    const licenseScore   = topRepos.some(r => r.license) ? 2 : 0;
    const projectQualityScore = Math.min(Math.round(starsScore + forksScore + readmeScore + topicsScore + licenseScore), 25);

    // Code depth (25 pts)
    const langDiversity  = Math.min(primaryLanguages.length, 5);
    const langScore      = langDiversity >= 3 ? 10 : langDiversity * 2;
    const testScore      = testCoverage ? 8 : 0;
    const ciScore        = ciCdPresent ? 7 : 0;
    const codeDepthScore = Math.min(Math.round(langScore + testScore + ciScore), 25);

    // Commit quality (20 pts)
    const commitQualityRatio = totalCommitMessages > 0 ? meaningfulCount / totalCommitMessages : 0;
    const commitQualityScore = Math.round(commitQualityRatio * 20);

    // Collaboration (10 pts)
    const prScore = Math.min(totalPRContributions / 10, 1) * 10;
    const collaborationScore = Math.round(prScore);

    const rawTotal = activityScore + projectQualityScore + codeDepthScore + commitQualityScore + collaborationScore;
    const maxPossible = 20 + 25 + 25 + 20 + 10; // 100
    const score = Math.round((rawTotal / maxPossible) * 100);

    // ── Weak areas ────────────────────────────────────────────────────────
    const weakAreas: string[] = [];
    if (activityScore < 10)        weakAreas.push('Low commit activity in last 90 days');
    if (projectQualityScore < 10)  weakAreas.push('Projects lack stars, forks or descriptions');
    if (!testCoverage)             weakAreas.push('No test files found in any repository');
    if (!ciCdPresent)              weakAreas.push('No CI/CD pipelines configured');
    if (commitQualityScore < 10)   weakAreas.push('Commit messages are low-quality or generic');
    if (collaborationScore < 5)    weakAreas.push('No pull requests to external repos found');
    if (primaryLanguages.length < 2) weakAreas.push('Tech stack breadth is limited');

    // ── Repo summary ──────────────────────────────────────────────────────
    const repos = topRepos.slice(0, 10).map(r => ({
      name:     r.name,
      stars:    r.stargazers_count || 0,
      language: r.language || 'Unknown',
      topics:   r.topics || [],
    }));

    return {
      score,
      breakdown: { activityScore, projectQualityScore, codeDepthScore, commitQualityScore, collaborationScore },
      repos,
      primaryLanguages,
      commitFrequency: { last30, last90, last365 },
      testCoverage,
      ciCdPresent,
      weakAreas,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { ...defaultGitHubResult(), weakAreas: [`GitHub analysis failed: ${msg}`] };
  }
}
