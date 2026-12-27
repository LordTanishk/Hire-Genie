import axios from "axios";

export interface JDAnalysis {
  matchScore: number;
  missingSkills: string[];
  tailoringTips: string[];
  keywordsToInclude: string[];
  rewrittenSummary: string;
}

export async function analyseJD(
  resumeData: any,
  jdText: string
): Promise<JDAnalysis> {
  const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
  const API_KEY = process.env.GROQ_API_KEY;

  const systemPrompt = `
    You are an Expert Technical Recruiter. Compare the candidate's resume data 
    with the provided Job Description (JD).
    Calculate a match score and provide ruthlessly effective tailoring tips.
    Return ONLY JSON.
    
    JSON Schema:
    {
      "matchScore": number (0-100),
      "missingSkills": ["string"],
      "tailoringTips": ["string"],
      "keywordsToInclude": ["string"],
      "rewrittenSummary": "string (A professional summary tailored for this JD)"
    }
  `;

  const userPrompt = `
    RESUME: ${JSON.stringify(resumeData.techStack)}
    JD: ${jdText}
  `;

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
      },
      {
        headers: { Authorization: `Bearer ${API_KEY}`, "Content-Type": "application/json" },
      }
    );

    return JSON.parse(res.data.choices[0].message.content);
  } catch (err) {
    console.error("JD Analysis failed:", err);
    return {
      matchScore: 0,
      missingSkills: [],
      tailoringTips: ["AI Analysis failed. Please try again."],
      keywordsToInclude: [],
      rewrittenSummary: "N/A",
    };
  }
}
