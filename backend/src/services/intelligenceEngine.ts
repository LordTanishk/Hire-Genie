import axios from "axios";

// ── Types ─────────────────────────────────────────────────────────────────────

export interface IntelligenceReport {
  verdict: string;
  executiveSummary: string;
  seniority: "Junior" | "Mid" | "Senior" | "Architect";
  topStrengths: { trait: string; proof: string; impact: string }[];
  criticalGaps: { gap: string; severity: "critical" | "major" | "minor"; fix: string }[];
  hiringSignal: { score: number; verdict: string; reasons: string[] };
  peerComparison: { percentile: number; vsMarket: string };
  recommendations: string[];
  roadmapTheme: string;
}

// ── JSON Repair Utility ───────────────────────────────────────────────────────

function repairJSON(raw: string): any {
  // Strip markdown code blocks if present
  let cleaned = raw.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();

  // Find first { and last } to extract the JSON object
  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace !== -1) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }

  return JSON.parse(cleaned);
}

// ── Rule-based fallback when AI is unavailable ────────────────────────────────

function buildFallbackReport(candidateData: any, scoringData: any): IntelligenceReport {
  const total = scoringData.total || 0;
  const githubScore = scoringData.github || 0;
  const leetcodeScore = scoringData.leetcode || 0;
  const yoeMonths = candidateData.totalYoeMonths || 0;

  const seniority: IntelligenceReport["seniority"] =
    yoeMonths > 60 ? "Senior" : yoeMonths > 24 ? "Mid" : "Junior";

  const verdict =
    total >= 75 ? "Strong Candidate" :
    total >= 55 ? "Job Ready" :
    total >= 35 ? "Almost Ready" :
    "Needs Development";

  const strengths: IntelligenceReport["topStrengths"] = [];
  if (githubScore > 25) strengths.push({ trait: "Strong GitHub presence", proof: `GitHub score ${githubScore}/40`, impact: "Increases recruiter confidence in real code delivery" });
  if (leetcodeScore > 20) strengths.push({ trait: "Solid DSA foundation", proof: `LeetCode score ${leetcodeScore}/30`, impact: "Likely to clear technical screening at most companies" });
  if (yoeMonths > 12) strengths.push({ trait: "Practical experience", proof: `${Math.floor(yoeMonths / 12)} year(s) of work experience`, impact: "Can contribute to production systems from day one" });

  const gaps: IntelligenceReport["criticalGaps"] = [];
  if (githubScore < 15) gaps.push({ gap: "Weak GitHub signal", severity: "critical", fix: "Push 3+ original projects with READMEs and live demos" });
  if (leetcodeScore < 10) gaps.push({ gap: "Limited algorithmic practice", severity: "major", fix: "Solve 50+ medium LeetCode problems before interviews" });
  if (total < 40) gaps.push({ gap: "Below competitive threshold", severity: "critical", fix: "Focus on GitHub quality and LeetCode consistency for 4–6 weeks" });

  return {
    verdict,
    executiveSummary: `${seniority} engineer with a composite score of ${total}/100. ${verdict}. Primary growth levers are ${gaps[0]?.gap || "skill diversification"} and consistent platform activity.`,
    seniority,
    topStrengths: strengths.length ? strengths : [{ trait: "Resume submitted", proof: "Profile created", impact: "First step to career intelligence" }],
    criticalGaps: gaps.length ? gaps : [{ gap: "Increase activity", severity: "minor", fix: "Add more platform activity" }],
    hiringSignal: { score: total, verdict, reasons: [verdict === "Strong Candidate" ? "High composite score across all platforms" : "Score below competitive bar for top-tier companies"] },
    peerComparison: { percentile: Math.min(total, 95), vsMarket: total >= 70 ? "Above average" : total >= 50 ? "Average" : "Below average" },
    recommendations: [
      gaps[0]?.fix || "Maintain consistent GitHub activity",
      "Solve 5 LeetCode medium problems per week",
      "Update LinkedIn with recent achievements",
    ],
    roadmapTheme: gaps[0]?.gap || "Overall improvement",
  };
}

// ── Main Intelligence Engine ──────────────────────────────────────────────────

export async function generateIntelligence(
  candidateData: any,
  scoringData: any,
  verificationData: any
): Promise<IntelligenceReport> {
  const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
  const API_KEY = process.env.GROQ_API_KEY;

  if (!API_KEY) {
    console.warn("[Intelligence] No GROQ_API_KEY — using rule-based fallback");
    return buildFallbackReport(candidateData, scoringData);
  }

  const systemPrompt = `You are HireGenie's AI Career Intelligence Engine for Indian tech candidates.
Analyze the candidate data strictly from the given inputs only — NEVER hallucinate unknown facts.
Return ONLY a valid JSON object, no commentary, no markdown fences.

JSON Schema:
{
  "verdict": "Strong Candidate" | "Job Ready" | "Almost Ready" | "Needs Development",
  "executiveSummary": "2-3 sentence evidence-based summary",
  "seniority": "Junior" | "Mid" | "Senior" | "Architect",
  "topStrengths": [{"trait": "string", "proof": "specific evidence from data", "impact": "recruiter impact"}],
  "criticalGaps": [{"gap": "string", "severity": "critical"|"major"|"minor", "fix": "specific actionable fix"}],
  "hiringSignal": {"score": number, "verdict": "string", "reasons": ["string"]},
  "peerComparison": {"percentile": number, "vsMarket": "string"},
  "recommendations": ["string"],
  "roadmapTheme": "the single most important area to focus on"
}`;

  const userPrompt = `CANDIDATE DATA (use only this):
${JSON.stringify({ resume: candidateData, scores: scoringData, verification: verificationData }, null, 2)}`;

  try {
    const res = await axios.post(
      GROQ_API_URL,
      {
        model: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
        reasoning_effort: "low",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.1,
        response_format: { type: "json_object" },
        max_tokens: 2500,
      },
      {
        headers: { Authorization: `Bearer ${API_KEY}`, "Content-Type": "application/json" },
        timeout: 20000,
      }
    );

    const raw = res.data.choices[0].message.content;
    const parsed = repairJSON(raw);

    // Validate required fields exist
    if (!parsed.verdict || !parsed.executiveSummary) {
      throw new Error("AI returned incomplete report");
    }

    return parsed as IntelligenceReport;

  } catch (err: any) {
    console.error("[Intelligence] Groq failed — using rule-based fallback:", err.message);
    return buildFallbackReport(candidateData, scoringData);
  }
}
