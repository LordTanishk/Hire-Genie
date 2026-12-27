import express, { Request, Response } from "express";
import multer from "multer";
import * as XLSX from "xlsx";
import axios from "axios";

import { runIntelligenceEngine } from "../lib/intelligenceEngine";

const router = express.Router();

// ─── Multer config for Excel/CSV ──────────────────────────────────────────────
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const validTypes = [
      "text/csv",
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ];
    if (validTypes.includes(file.mimetype) || file.originalname.match(/\.(csv|xlsx|xls)$/i)) {
      cb(null, true);
    } else {
      cb(new Error("Only CSV/XLSX files are allowed"));
    }
  },
});

// ─── HELPER: Extract GitHub username ─────────────────────────────────────────
function extractGithubUsername(input: string | undefined): string | null {
  if (!input) return null;
  const str = String(input).trim();
  const match = str.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/([a-zA-Z0-9_-]+)/i);
  if (match) return match[1];
  if (/^[a-zA-Z0-9_-]+$/.test(str) && str.length > 1) return str;
  return null;
}

// ─── HELPER: Extract LeetCode username ───────────────────────────────────────
function extractLeetcodeUsername(input: string | undefined): string | null {
  if (!input) return null;
  const str = String(input).trim();
  const match = str.match(/(?:https?:\/\/)?(?:www\.)?leetcode\.com\/(?:u\/)?([a-zA-Z0-9_-]+)/i);
  if (match) return match[1];
  if (/^[a-zA-Z0-9_-]+$/.test(str) && str.length > 1) return str;
  return null;
}

// ─── FETCH: GitHub data ───────────────────────────────────────────────────────
async function fetchGitHubData(username: string) {
  try {
    const headers: Record<string, string> = { Accept: "application/vnd.github.v3+json" };
    if (process.env.GITHUB_TOKEN) {
      headers.Authorization = `token ${process.env.GITHUB_TOKEN}`;
    }
    const [userRes, reposRes] = await Promise.all([
      axios.get(`https://api.github.com/users/${username}`, { headers, timeout: 10000 }),
      axios.get(`https://api.github.com/users/${username}/repos?per_page=100&sort=updated`, {
        headers,
        timeout: 10000,
      }),
    ]);

    const user = userRes.data;
    const repos = reposRes.data;
    const langMap: Record<string, number> = {};
    let totalStars = 0;

    repos.forEach((repo: any) => {
      if (repo.language) langMap[repo.language] = (langMap[repo.language] || 0) + 1;
      totalStars += repo.stargazers_count || 0;
    });

    const topLanguages = Object.entries(langMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([lang]) => lang);

    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const recentlyActive = repos.filter((r: any) => new Date(r.pushed_at) > thirtyDaysAgo).length;

    const topRepos = repos
      .sort((a: any, b: any) => b.stargazers_count - a.stargazers_count)
      .slice(0, 5)
      .map((r: any) => ({
        name: r.name,
        description: r.description || "",
        language: r.language || "Unknown",
        stars: r.stargazers_count,
        forks: r.forks_count,
        url: r.html_url,
        updatedAt: r.pushed_at,
      }));

    return {
      username,
      publicRepos: user.public_repos,
      followers: user.followers,
      totalStars,
      topLanguages,
      recentlyActiveRepos: recentlyActive,
      topRepos,
      dataAvailable: true,
    };
  } catch (err: any) {
    return { username, publicRepos: 0, topLanguages: [], totalStars: 0, recentlyActiveRepos: 0, topRepos: [], dataAvailable: false, error: err.message };
  }
}

// ─── FETCH: LeetCode data ─────────────────────────────────────────────────────
async function fetchLeetCodeData(username: string) {
  try {
    const query = `
      query getUserProfile($username: String!) {
        matchedUser(username: $username) {
          username
          profile { ranking reputation }
          submitStatsGlobal { acSubmissionNum { difficulty count } }
        }
      }
    `;
    const res = await axios.post(
      "https://leetcode.com/graphql",
      { query, variables: { username } },
      { headers: { "Content-Type": "application/json" }, timeout: 10000 }
    );

    const user = res.data?.data?.matchedUser;
    if (!user) return { username, dataAvailable: false };

    const stats: Record<string, number> = {};
    (user.submitStatsGlobal?.acSubmissionNum || []).forEach((item: any) => {
      stats[item.difficulty] = item.count;
    });

    return {
      username: user.username,
      totalSolved: stats["All"] || 0,
      easyCount: stats["Easy"] || 0,
      mediumCount: stats["Medium"] || 0,
      hardCount: stats["Hard"] || 0,
      ranking: user.profile?.ranking || "N/A",
      dataAvailable: true,
    };
  } catch (err: any) {
    return { username, dataAvailable: false, error: err.message };
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// ROUTE: POST /api/recruiter/bulk-analyze
// Upload CSV/XLSX → parse → run engine on each → rank → return
// ═══════════════════════════════════════════════════════════════════════════════
router.post("/bulk-analyze", upload.single("file"), async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded. Please upload a CSV or XLSX file." });
    }

    // Parse Excel/CSV
    const workbook = XLSX.read(req.file.buffer, { type: "buffer" });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const rawData: any[] = XLSX.utils.sheet_to_json(sheet, { defval: "" });

    if (!rawData || rawData.length === 0) {
      return res.status(400).json({ error: "File is empty or contains no valid data." });
    }

    // Limit to 40 rows
    const limitedData = rawData.slice(0, 40);

    // Deduplicate by name
    const seen = new Set();
    const uniqueRows = limitedData.filter((row) => {
      const keys = Object.keys(row);
      const nameKey = keys.find((k) => k.toLowerCase().includes("name")) || keys[0];
      const name = String(row[nameKey] || "").trim();
      if (!name || seen.has(name.toLowerCase())) return false;
      seen.add(name.toLowerCase());
      return true;
    });

    console.log(`[Recruiter] Processing ${uniqueRows.length} candidates from XLSX`);

    // Process in batches of 5
    const results: any[] = [];
    const BATCH_SIZE = 5;

    for (let i = 0; i < uniqueRows.length; i += BATCH_SIZE) {
      const batch = uniqueRows.slice(i, i + BATCH_SIZE);
      console.log(`[Recruiter] Batch ${Math.floor(i / BATCH_SIZE) + 1}: processing ${batch.length} candidates`);

      const batchData = await Promise.all(batch.map((row) => processBatchCandidate(row)));
      results.push(...batchData.filter(Boolean));
    }

    // Sort and rank
    results.sort((a, b) => b.score - a.score);
    results.forEach((r, i) => { r.rank = i + 1; });

    return res.json({ total: results.length, results });
  } catch (err: any) {
    console.error("[Recruiter] Bulk analyze error:", err.message);
    return res.status(500).json({ error: "Failed to process file: " + err.message });
  }
});

// ─── Process a single candidate row ──────────────────────────────────────────
async function processBatchCandidate(row: any) {
  try {
    const keys = Object.keys(row);

    // Flexible column detection
    const nameKey = keys.find((k) => k.toLowerCase().includes("name")) || keys[0];
    const githubKey = keys.find((k) => k.toLowerCase().includes("github"));
    const leetcodeKey = keys.find((k) => k.toLowerCase().includes("leetcode") || k.toLowerCase().includes("leet"));
    const linkedinKey = keys.find((k) => k.toLowerCase().includes("linkedin") || k.toLowerCase().includes("summary"));
    const resumeKey = keys.find((k) => k.toLowerCase().includes("resume") || k.toLowerCase().includes("bio") || k.toLowerCase().includes("description"));

    const name = String(row[nameKey] || "").trim();
    if (!name) return null;

    const githubUrl = githubKey ? String(row[githubKey] || "").trim() : "";
    const leetcodeUrl = leetcodeKey ? String(row[leetcodeKey] || "").trim() : "";
    const linkedinSummary = linkedinKey ? String(row[linkedinKey] || "").trim() : "";
    const resumeText = resumeKey ? String(row[resumeKey] || "").trim() : linkedinSummary;

    // Extract usernames
    const githubUsername = extractGithubUsername(githubUrl);
    const leetcodeUsername = extractLeetcodeUsername(leetcodeUrl);

    // Fetch data
    let githubData: any = null;
    let leetcodeData: any = null;

    if (githubUsername) githubData = await fetchGitHubData(githubUsername);
    if (leetcodeUsername) leetcodeData = await fetchLeetCodeData(leetcodeUsername);

    // Run the intelligence engine
    const engineOutput = runIntelligenceEngine({
      githubData,
      leetcodeData,
      resumeText,
      linkedinUrl: linkedinSummary,
      targetRole: "Software Engineer",
    });

    const { profileScore, skills, hiringSignal, _meta } = engineOutput;
    const { githubDeep, leetcodeDeep, seniority, hasResume, hasLinkedin } = _meta;

    // Readiness label
    let readiness;
    if (profileScore.total >= 75) readiness = "Strong Candidate";
    else if (profileScore.total >= 55) readiness = "Job Ready";
    else if (profileScore.total >= 35) readiness = "Almost Ready";
    else readiness = "Needs Work";

    return {
      name,
      rank: 0,
      score: profileScore.total,
      readiness,
      seniority: seniority.level,
      dsaLevel: leetcodeDeep.level,
      projectStrength: githubDeep.complexityTier,
      activityStatus: githubDeep.activityStatus,

      // Score breakdown
      scoreBreakdown: profileScore.breakdown,

      // Skill depth
      provenSkills: skills.provenSkills.slice(0, 5).map((s: any) => s.name),
      intermediateSkills: skills.developingSkills.slice(0, 4).map((s: any) => s.name),

      // Key gaps
      topGaps: skills.opportunityAreas.slice(0, 3).map((g: any) => g.name),
      proofGaps: [], // No longer used in new model

      // Strengths & weaknesses
      strengths: [
        ...skills.provenSkills.slice(0, 2).map((s: any) => `Proven: ${s.name}`),
        githubDeep.available ? `GitHub: ${githubDeep.repos} repos (${githubDeep.complexityTier})` : null,
        leetcodeDeep.available ? `LeetCode: ${leetcodeDeep.total} solved (${leetcodeDeep.level})` : null,
      ].filter(Boolean).slice(0, 4),
      weaknesses: [
        ...skills.opportunityAreas.slice(0, 2).map((g: any) => g.name + " gap"),
        _meta.claimsValidation.verificationRate < 50 ? "Low claim verification rate" : null,
      ].filter(Boolean).slice(0, 4),

      // Raw data
      githubData,
      leetcodeData,
      githubSummary: githubDeep.available
        ? `${githubDeep.repos} repos · ${githubDeep.stars || 0} stars · ${(githubDeep.languages || []).slice(0,3).join(", ")}`
        : "No GitHub",
      leetcodeSummary: leetcodeDeep.available
        ? `${leetcodeDeep.total} solved (E:${leetcodeDeep.easy} M:${leetcodeDeep.medium} H:${leetcodeDeep.hard})`
        : "No LeetCode",

      // Input data
      github: githubUrl || "Not provided",
      leetcode: leetcodeUrl || "Not provided",
      linkedinSummary: linkedinSummary || "Not provided",

      scope: [
        githubDeep.available ? "github" : null,
        hasResume ? "resume" : null,
        leetcodeDeep.available ? "leetcode" : null,
        hasLinkedin ? "linkedin" : null,
      ].filter(Boolean),
    };
  } catch (err: any) {
    console.error(`[Recruiter] Error processing candidate:`, err.message);
    return null;
  }
}

export default router;
