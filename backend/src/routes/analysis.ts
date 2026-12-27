import { Router, Request, Response } from "express";
import multer from "multer";
import { Analysis } from "../models/Analysis";
import { Resume } from "../models/Resume";
import { authMiddleware } from "../middleware/authMiddleware";
import type { AuthRequest } from "../middleware/authMiddleware";

// Service Imports
import { parseResume } from "../services/resumeParser";
import { analyseGitHub } from "../services/githubAnalyser";
import { analyseLeetCode } from "../services/leetcodeAnalyser";
import { analyseLinkedIn } from "../services/linkedinAnalyser";
import { verifyClaims } from "../services/verificationEngine";
import { calculateCompositeScore } from "../services/scoringEngine";
import { generateIntelligence } from "../services/intelligenceEngine";
import { generateRoadmap, type Roadmap } from "../services/roadmapEngine";
import { generateProjects } from "../services/projectEngine";
import { matchCompanies } from "../services/companyEngine";
import { generateReferrals } from "../services/referralEngine";

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024 } });

// ── Helpers ───────────────────────────────────────────────────────────────────

function settled<T>(result: PromiseSettledResult<T>, fallback: T): T {
  if (result.status === "fulfilled") return result.value;
  console.warn("[Pipeline] Service failed, using fallback:", (result as PromiseRejectedResult).reason?.message);
  return fallback;
}

function getUserId(req: Request): string | null {
  return (req as AuthRequest).user?.id || null;
}

// ─────────────────────────────────────────────────────────────────────────────
// ROUTE: POST /api/analysis/preview
// ─────────────────────────────────────────────────────────────────────────────
router.post("/preview", authMiddleware, upload.single("resume"), async (req: Request, res: Response): Promise<void> => {
  try {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: "Resume PDF is required" });
      return;
    }

    const resumeData = await parseResume(file.buffer);

    res.json({
      name: resumeData.name || "",
      email: resumeData.email || "",
      links: {
        github:   resumeData.links?.github   || { url: "", source: "not_found", confidence: 0 },
        leetcode: resumeData.links?.leetcode || { url: "", source: "not_found", confidence: 0 },
        linkedin: resumeData.links?.linkedin || { url: "", source: "not_found", confidence: 0 },
      },
      techStack: {
        languages: resumeData.techStack?.languages || [],
        frontend:  resumeData.techStack?.frontend  || [],
        backend:   resumeData.techStack?.backend   || [],
        databases: resumeData.techStack?.databases || [],
        devops:    resumeData.techStack?.devops    || [],
      },
      totalYoeMonths: resumeData.totalYoeMonths || 0,
      claimedExperience: resumeData.claimedExperience || [],
    });

  } catch (err: any) {
    console.error("[Preview] Parse failed:", err.message);
    res.status(500).json({ error: "Failed to parse resume", details: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// ROUTE: POST /api/analysis/run
// Full pipeline — ALWAYS uses Promise.allSettled, NEVER crashes.
// ─────────────────────────────────────────────────────────────────────────────
router.post("/run", authMiddleware, upload.single("resume"), async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = getUserId(req);
    if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

    const file = req.file;
    if (!file) { res.status(400).json({ error: "Resume PDF is required" }); return; }

    // ── STEP 1: Parse Resume (stop here if it fails) ─────────────────────────
    let resumeData: Awaited<ReturnType<typeof parseResume>>;
    try {
      resumeData = await parseResume(file.buffer);
    } catch (parseErr: any) {
      res.status(422).json({ error: "Could not parse resume PDF", details: parseErr.message });
      return;
    }

    // ── STEP 2: Extract Platform Handles ────────────────────────────────────
    const githubHandle = resumeData.links?.github?.url?.split("/").filter(Boolean).pop() || "";
    const lcHandle     = resumeData.links?.leetcode?.url?.split("/").filter(Boolean).pop() || "";
    const liUrl        = resumeData.links?.linkedin?.url || "";

    // ── STEP 3: Run All External Analysers (Promise.allSettled — never crashes)
    const GITHUB_FALLBACK = {
      username: githubHandle, totalRepos: 0, totalStars: 0, languages: [], topRepos: [], score: 0,
      signals: { positive: [], negative: [{ signal: "GitHub unavailable", evidence: "Could not fetch profile" }], improvements: [] },
    };
    const LEETCODE_FALLBACK = {
      username: lcHandle, totalSolved: 0, easySolved: 0, mediumSolved: 0, hardSolved: 0,
      ranking: 0, score: 0, weakTopics: ["Arrays", "Dynamic Programming"], strongTopics: [], personalizedQuestions: [],
    };
    const LINKEDIN_FALLBACK = { url: liUrl, score: 0, profileCompleteness: 0 };

    const [githubResult, leetcodeResult, linkedinResult] = await Promise.allSettled([
      githubHandle ? analyseGitHub(githubHandle)        : Promise.resolve(GITHUB_FALLBACK),
      lcHandle     ? analyseLeetCode(lcHandle)           : Promise.resolve(LEETCODE_FALLBACK),
      liUrl        ? analyseLinkedIn(liUrl, resumeData) : Promise.resolve(LINKEDIN_FALLBACK),
    ]);

    const github   = settled(githubResult,   GITHUB_FALLBACK);
    const leetcode = settled(leetcodeResult, LEETCODE_FALLBACK);
    const linkedin = settled(linkedinResult, LINKEDIN_FALLBACK);

    // ── STEP 4: Verification ─────────────────────────────────────────────────
    const verification = await verifyClaims(resumeData, github, leetcode, linkedin).catch(() => ({
      dataSources: {
        github:   { status: "unverified" as const, confidence: 0, detail: "" },
        leetcode: { status: "unverified" as const, confidence: 0, detail: "" },
        resume:   { status: "unverified" as const, confidence: 0, detail: "" },
        linkedin: { status: "unverified" as const, confidence: 0, detail: "" },
      },
      conflicts: [], verifications: [], proofPoints: 0,
    }));

    // ── STEP 5: Scoring (pure rule-based, no AI) ─────────────────────────────
    const scores = calculateCompositeScore(github, leetcode, linkedin, resumeData);
    scores.total = Math.max(scores.total, 20); // minimum score guarantee

    // ── STEP 6: AI Engines ────────────────────────────────────────────────────
    const ROADMAP_FALLBACK: Roadmap = {
      phase1: { title: "Foundations", weeks: [] },
      phase2: { title: "Advanced Skills", weeks: [] },
      phase3: { title: "Polish & Ship", weeks: [] },
    };
    const AI_FALLBACK = {
      verdict: "Analysed", executiveSummary: "Profile evaluated. See breakdown for details.",
      seniority: "Junior" as const, topStrengths: [], criticalGaps: [],
      hiringSignal: { score: scores.total, verdict: "Evaluated", reasons: [] },
      peerComparison: { percentile: 50, vsMarket: "Average" },
      recommendations: ["Improve GitHub activity", "Solve LeetCode daily"],
      roadmapTheme: "General improvement",
    };

    // Run intelligence FIRST so its gaps can be passed to roadmap
    const intelligence = await generateIntelligence(resumeData, scores, verification)
      .catch(() => AI_FALLBACK);

    // Merge intelligence gaps + LeetCode weak topics for a richer roadmap prompt
    const intelligenceGapNames: string[] = intelligence.criticalGaps?.map((g: any) => g.gap) || [];
    const lcWeakTopics: string[] = (leetcode.weakTopics || []).slice(0, 3);
    const roadmapGaps = [...intelligenceGapNames, ...lcWeakTopics].slice(0, 6);

    const roadmap = await generateRoadmap(resumeData, roadmapGaps)
      .catch(() => ROADMAP_FALLBACK);

    // ── STEP 7: Personalization Engines ──────────────────────────────────────
    const criticalGapNames: string[] = intelligenceGapNames;

    const [companiesResult, projectsResult] = await Promise.allSettled([
      matchCompanies(resumeData, github, leetcode),
      generateProjects(resumeData, criticalGapNames, [], leetcode),
    ]);
    const companies = settled(companiesResult, []);
    const projects  = settled(projectsResult, []);

    const referrals = await generateReferrals(resumeData, scores, companies).catch(() => []);

    // ── STEP 8: Persist ───────────────────────────────────────────────────────
    const resumeDoc = await Resume.create({
      userId,
      fileUrl: "pending_upload",
      rawText: resumeData.rawText || "",
      parsedData: resumeData as any,
    });

    const analysisDoc = await Analysis.create({
      userId,
      resumeId: resumeDoc._id,
      status: "complete",
      compositeScore: scores.total,
      technicalScore: github.score || 0,
      hrScore: linkedin.score || 0,
      scoreBreakdown: scores.breakdown as any,
      skills: resumeData.techStack as any,
      roadmap: roadmap as any,
      recommendedBuilds: projects as any,
      companies: companies as any,
      referrals: referrals as any,
      hiringSignal: intelligence.hiringSignal as any,
      resumeData: resumeData as any,
    });

    // ── STEP 9: Structured Response ───────────────────────────────────────────
    res.status(201).json({
      analysis: {
        id: analysisDoc._id,
        compositeScore: scores.total,
        breakdown: {
          github:   { componentScore: scores.github,   ...github },
          leetcode: { componentScore: scores.leetcode, ...leetcode },
          linkedin: { componentScore: scores.linkedin, ...linkedin },
          resume:   { componentScore: scores.resume },
        },
        improvement: { scoreDelta: 0, newSkills: [], removedSkills: [] },
        progress: { trend: "first_analysis" },
        insights: { intelligence, verification },
        roadmap,
        projects,
        companies,
        referrals,
        resumeData: {
          name:             resumeData.name,
          email:            resumeData.email,
          links:            resumeData.links,
          techStack:        resumeData.techStack,
          totalYoeMonths:   resumeData.totalYoeMonths,
          claimedExperience: resumeData.claimedExperience,
        },
      },
    });

  } catch (err: any) {
    console.error("[Analysis] Pipeline error:", err.message, err.stack?.slice(0, 500));
    res.status(500).json({ error: "Analysis pipeline failed", details: err.message });
  }
});

// ── GET /api/analysis/history ─────────────────────────────────────────────────
router.get("/history", authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = getUserId(req);
    if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }
    const analyses = await Analysis.find({ userId })
      .sort({ createdAt: -1 }).limit(5)
      .select("compositeScore createdAt status");
    res.json({ history: analyses });
  } catch {
    res.status(500).json({ error: "Failed to fetch history" });
  }
});

export default router;
