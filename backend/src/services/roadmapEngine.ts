import axios from "axios";

export interface Roadmap {
  phase1: { title: string; weeks: { week: number; topic: string; tasks: string[]; resources: string[] }[] };
  phase2: { title: string; weeks: { week: number; topic: string; tasks: string[]; resources: string[] }[] };
  phase3: { title: string; weeks: { week: number; topic: string; tasks: string[]; resources: string[] }[] };
}

export async function generateRoadmap(
  candidateData: any,
  gaps: string[]
): Promise<Roadmap> {
  const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
  const API_KEY = process.env.GROQ_API_KEY;

  if (!API_KEY) {
    console.warn("[Roadmap] No GROQ_API_KEY — returning empty roadmap for frontend fallback");
    return { phase1: { title: "Foundations", weeks: [] }, phase2: { title: "Advanced Skills", weeks: [] }, phase3: { title: "Polish & Ship", weeks: [] } };
  }

  const yoeMonths = candidateData.totalYoeMonths || 0;
  const skills = [
    ...(candidateData.techStack?.languages || []),
    ...(candidateData.techStack?.frontend  || []),
    ...(candidateData.techStack?.backend   || []),
  ].slice(0, 8).join(", ");

  const systemPrompt = `You are a Senior Career Coach for Indian software engineers.
Generate a 12-week personalized roadmap (3 phases × 4 weeks each) to help this developer get hired.
Tailor it to their exact gaps and skill level — NO generic advice.
Return ONLY valid JSON with this exact schema:
{
  "phase1": { "title": "string", "weeks": [{ "week": 1, "topic": "string", "tasks": ["string","string","string"], "resources": ["string","string"] }] },
  "phase2": { "title": "string", "weeks": [{ "week": 5, "topic": "string", "tasks": ["string","string","string"], "resources": ["string","string"] }] },
  "phase3": { "title": "string", "weeks": [{ "week": 9, "topic": "string", "tasks": ["string","string","string"], "resources": ["string","string"] }] }
}
Each phase must have exactly 4 week objects. No markdown. No explanation.`;

  const userPrompt = `CANDIDATE PROFILE:
- Skills: ${skills || "Not specified"}
- Experience: ${yoeMonths} months (${yoeMonths >= 24 ? "Mid-level" : "Junior"})
- Critical Gaps to Fix: ${gaps.length > 0 ? gaps.join(", ") : "General skill building"}

Generate a 12-week roadmap that directly addresses these gaps in priority order.
Weeks 1-4 = quick wins & gap fixes.
Weeks 5-8 = depth and DSA.
Weeks 9-12 = job hunt execution.`;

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
        temperature: 0.2,
        response_format: { type: "json_object" },
        max_tokens: 3500,
      },
      {
        headers: { Authorization: `Bearer ${API_KEY}`, "Content-Type": "application/json" },
        timeout: 25000,
      }
    );

    const parsed = JSON.parse(res.data.choices[0].message.content);

    // Validate structure before returning
    if (!parsed.phase1?.weeks || !Array.isArray(parsed.phase1.weeks)) {
      throw new Error("Invalid roadmap structure from AI");
    }

    return parsed as Roadmap;

  } catch (err: any) {
    console.error("[Roadmap] Generation failed:", err.message);
    // Return empty — frontend FallbackRoadmap will handle it
    return {
      phase1: { title: "Foundations", weeks: [] },
      phase2: { title: "Advanced Skills", weeks: [] },
      phase3: { title: "Polish & Ship", weeks: [] },
    };
  }
}
