import axios from "axios";

export interface InterviewQuestion {
  question: string;
  type: "Technical" | "Behavioral" | "System Design";
  idealAnswer: string;
  interviewerIntent: string;
}

export async function generateInterviewQuestions(
  candidateData: any
): Promise<InterviewQuestion[]> {
  const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
  const API_KEY = process.env.GROQ_API_KEY;

  const systemPrompt = `
    You are a Staff Engineer at a Top Tech Company. 
    Generate 5 deep, high-signal interview questions for this candidate 
    based on their specific tech stack and experience level.
    Return ONLY JSON array.
    
    JSON Schema:
    {
      "questions": [{
        "question": "string",
        "type": "Technical" | "Behavioral" | "System Design",
        "idealAnswer": "string",
        "interviewerIntent": "string"
      }]
    }
  `;

  const userPrompt = `CANDIDATE PROFILE: ${JSON.stringify(candidateData.techStack)}`;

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
        temperature: 0.4,
        response_format: { type: "json_object" },
      },
      {
        headers: { Authorization: `Bearer ${API_KEY}`, "Content-Type": "application/json" },
      }
    );

    return JSON.parse(res.data.choices[0].message.content).questions;
  } catch (err) {
    console.error("Interview Question Generation failed:", err);
    return [];
  }
}
