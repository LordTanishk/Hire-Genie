import axios from "axios";
import { apiCache } from "../lib/cache";

// ── Types ─────────────────────────────────────────────────────────────────────

export interface GitHubSignal {
  signal: string;
  evidence: string;
}

export interface GitHubImprovement {
  action: string;
  impact: string;
}

export interface GitHubAnalysis {
  username: string;
  totalRepos: number;
  totalStars: number;
  languages: string[];
  topRepos: { name: string; stars: number; language: string; description: string; hasReadme: boolean }[];
  score: number; // 0–40
  signals: {
    positive: GitHubSignal[];
    negative: GitHubSignal[];
    improvements: GitHubImprovement[];
  };
}

const TIMEOUT_MS = 10000;

// ── Main Analyser ─────────────────────────────────────────────────────────────

export async function analyseGitHub(username: string): Promise<GitHubAnalysis> {
  const cacheKey = `github:${username}`;
  const cached = apiCache.get<GitHubAnalysis>(cacheKey);
  if (cached) return cached;

  try {
    const headers: Record<string, string> = { Accept: "application/vnd.github.v3+json" };
    const token = process.env.GITHUB_ACCESS_TOKEN;
    if (token) headers.Authorization = `token ${token}`;

    const [userRes, reposRes, eventsRes] = await Promise.allSettled([
      axios.get(`https://api.github.com/users/${username}`, { headers, timeout: TIMEOUT_MS }),
      axios.get(`https://api.github.com/users/${username}/repos?sort=updated&per_page=100`, { headers, timeout: TIMEOUT_MS }),
      axios.get(`https://api.github.com/users/${username}/events?per_page=30`, { headers, timeout: TIMEOUT_MS }),
    ]);

    if (userRes.status === "rejected" || reposRes.status === "rejected") {
      throw new Error("GitHub user/repos fetch failed");
    }

    const user = userRes.value.data;
    const repos: any[] = reposRes.value.data;
    const events: any[] = eventsRes.status === "fulfilled" ? eventsRes.value.data : [];

    // ── Score Computation ────────────────────────────────────────────────────
    let score = 0;
    const positive: GitHubSignal[] = [];
    const negative: GitHubSignal[] = [];
    const improvements: GitHubImprovement[] = [];

    const languagesSet = new Set<string>();
    let totalStars = 0;
    let reposWithDescription = 0;
    let reposWithReadme = 0;

    const now = Date.now();
    const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
    const ninetyDaysMs = 90 * 24 * 60 * 60 * 1000;

    // Detect bulk-created repos (commit authenticity signal)
    const creationDates = repos.map((r) => new Date(r.created_at).getTime());
    const weekMs = 7 * 24 * 60 * 60 * 1000;
    const sameWeekCount = creationDates.filter((d, i) =>
      creationDates.some((d2, j) => i !== j && Math.abs(d - d2) < weekMs)
    ).length;
    const bulkCreatedRatio = repos.length > 0 ? sameWeekCount / repos.length : 0;

    repos.forEach((repo) => {
      totalStars += repo.stargazers_count || 0;
      if (repo.language) languagesSet.add(repo.language);
      if (repo.description) reposWithDescription++;
      // Proxy for README: repos with descriptions typically have READMEs
      if (repo.description && repo.description.length > 20) reposWithReadme++;
    });

    const languages = Array.from(languagesSet);

    // 1. Language diversity (0–8 pts)
    const langScore = Math.min(languages.length * 2, 8);
    score += langScore;
    if (languages.length >= 3) {
      positive.push({ signal: "Multi-language developer", evidence: `Uses ${languages.slice(0, 5).join(", ")} across repositories` });
    } else if (languages.length === 0) {
      negative.push({ signal: "No public code detected", evidence: "All repositories appear empty or private" });
      improvements.push({ action: "Push at least 3 projects with code", impact: "+8 score points" });
    }

    // 2. Stars (0–10 pts) — proxy for project quality
    if (totalStars > 50) { score += 10; positive.push({ signal: "High-impact open source work", evidence: `${totalStars} stars across repositories` }); }
    else if (totalStars > 10) { score += 6; positive.push({ signal: "Recognised projects", evidence: `${totalStars} stars across repositories` }); }
    else if (totalStars > 0) { score += 2; }
    else {
      negative.push({ signal: "No star traction", evidence: "0 stars across all repositories" });
      improvements.push({ action: "Improve README quality and add live demo links", impact: "Increases recruiter trust and discoverability" });
    }

    // 3. Recency / activity (0–10 pts)
    const recentEvents = events.filter((e) => (now - new Date(e.created_at).getTime()) < thirtyDaysMs);
    const recentPushes = repos.filter((r) => (now - new Date(r.pushed_at).getTime()) < ninetyDaysMs).length;

    if (recentEvents.length >= 5) {
      score += 10;
      positive.push({ signal: "Actively contributing", evidence: `${recentEvents.length} GitHub events in the last 30 days` });
    } else if (recentPushes >= 3) {
      score += 6;
      positive.push({ signal: "Recent project activity", evidence: `${recentPushes} repos updated in the last 90 days` });
    } else {
      score += 2;
      negative.push({ signal: "Inactive GitHub profile", evidence: "No commits or pushes in the last 3 months" });
      improvements.push({ action: "Commit to personal projects consistently (even small changes)", impact: "Shows active development culture to recruiters" });
    }

    // 4. Project quality — description + README proxy (0–7 pts)
    const descRatio = repos.length > 0 ? reposWithDescription / repos.length : 0;
    if (descRatio > 0.7) {
      score += 7;
      positive.push({ signal: "Well-documented projects", evidence: `${Math.round(descRatio * 100)}% of repos have descriptions` });
    } else if (descRatio > 0.3) {
      score += 3;
      improvements.push({ action: "Add detailed READMEs to top projects", impact: "Improves first impression for recruiters in 2 minutes" });
    } else {
      negative.push({ signal: "Undocumented repositories", evidence: "Most repositories lack descriptions or README files" });
      improvements.push({ action: "Add descriptions and README to every project", impact: "+7 score and significantly higher recruiter click-through" });
    }

    // 5. Bulk creation penalty (commit authenticity)
    if (bulkCreatedRatio > 0.6 && repos.length > 5) {
      score = Math.max(0, score - 5);
      negative.push({ signal: "Suspicious bulk repo creation", evidence: `${sameWeekCount} repositories created in the same week — may indicate copied/cloned repos` });
      improvements.push({ action: "Delete dummy/copied repos, keep only original work", impact: "Restores authenticity signal for recruiters" });
    }

    // 6. Repo count baseline (0–5 pts)
    const repoScore = Math.min(Math.floor(repos.length / 4), 5);
    score += repoScore;

    // Build top repos list
    const topRepos = repos
      .sort((a, b) => b.stargazers_count - a.stargazers_count)
      .slice(0, 5)
      .map((r) => ({
        name: r.name,
        stars: r.stargazers_count,
        language: r.language || "Unknown",
        description: r.description || "",
        hasReadme: !!(r.description && r.description.length > 10),
      }));

    const result: GitHubAnalysis = {
      username,
      totalRepos: repos.length,
      totalStars,
      languages,
      topRepos,
      score: Math.min(Math.round(score), 40),
      signals: { positive, negative, improvements },
    };

    apiCache.set(cacheKey, result);
    return result;

  } catch (err: any) {
    console.error(`[GitHub] Analysis failed for ${username}:`, err.message);
    return {
      username,
      totalRepos: 0,
      totalStars: 0,
      languages: [],
      topRepos: [],
      score: 0,
      signals: {
        positive: [],
        negative: [{ signal: "GitHub profile unavailable", evidence: "Could not fetch profile data" }],
        improvements: [{ action: "Ensure GitHub profile is public and username is correct", impact: "Enables full GitHub analysis" }],
      },
    };
  }
}
