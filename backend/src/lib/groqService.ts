import Groq from 'groq-sdk';
import { runIntelligenceEngine as runBaseEngine } from './intelligenceEngine';

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

export interface IntelligenceInput {
  githubData: any;
  leetcodeData: any;
  resumeText: string;
  linkedinUrl: string;
  targetRole?: string;
}

export async function runGroqIntelligence(input: IntelligenceInput) {
  // 1. Run the base logic engine (Numeric/Categorical)
  const engineResult = runBaseEngine(input);

  // 2. AI Intelligence Layer (Groq)
  // We'll perform one large or multiple parallel calls depending on complexity.
  // For production reliability, we'll use a single structured prompt for the primary insights.

  const prompt = `You are HireGenie's Career Intelligence AI. 
Analyze the following candidate data and provide deep, actionable insights.

CANDIDATE DATA:
- Role: ${engineResult._meta.targetRole}
- Score: ${engineResult.profileScore.total}/100 
- Technical Score: ${engineResult.profileScore.technical}/70
- HR Score: ${engineResult.profileScore.hr}/30
- Proven Skills: ${engineResult.skills.provenSkills.map((s:any)=>s.name).join(', ')}
- Developing Skills: ${engineResult.skills.developingSkills.map((s:any)=>s.name).join(', ')}
- Opportunity Areas: ${engineResult.skills.opportunityAreas.map((s:any)=>s.name).join(', ')}
- LeetCode Solved: ${engineResult._meta.leetcodeDeep.total} (${engineResult._meta.seniority.level} level)

TASK: Provide the following in STRICT JSON format:
1. skillInsights: Short explanations for why specific skills are proven or developing.
2. roadmap: A weekly 30/60/90 day topic-wise LeetCode and System Design roadmap tailored to their target role (${engineResult._meta.targetRole}).
3. recommendedBuilds: 2 unique project ideas to bridge ${engineResult.skills.opportunityAreas.slice(0, 2).join(' and ')}.
4. companies: Fit breakdown for FAANG, mid-tier, and underrated startups.
5. referrals: Personalized cold email and LinkedIn message templates.
6. hiringSignal: A recruiter evaluation verdict (Yes/Maybe/No) and summary.

JSON STRUCTURE:
{
  "skills": {
    "provenSkills": [{"name": string, "explanation": string}],
    "developingSkills": [{"name": string, "explanation": string}],
    "opportunityAreas": [{"name": string, "gapPercentage": number}]
  },
  "roadmap": {
    "timeline": "90 Days",
    "weeks": [{"week": number, "topic": string, "goal": string, "tasks": [string]}]
  },
  "recommendedBuilds": [
    {"title": string, "description": string, "techStack": [string], "estimatedTime": string, "recruiterValue": "High"|"Medium"}
  ],
  "companies": [
    {"name": string, "tier": "Dream"|"Target"|"Startup", "fitPercent": number, "matchBreakdown": string, "interviewProbability": string, "prepTime": string}
  ],
  "referrals": {
    "coldEmail": string,
    "linkedInMessage": string,
    "suggestedContacts": ["SDE1", "Recruiter", "Hiring Manager"]
  },
  "hiringSignal": {
    "verdict": string,
    "summary": string
  }
}`;

  try {
    const chatCompletion = await groq.chat.completions.create({
      messages: [
        { role: 'system', content: 'You are a senior technical recruiter and career coach. Return ONLY valid JSON.' },
        { role: 'user', content: prompt },
      ],
      model: 'llama3-70b-8192',
      response_format: { type: 'json_object' },
      temperature: 0.2,
    });

    const aiResponse = JSON.parse(chatCompletion.choices[0]?.message?.content || '{}');

    // 3. Merge and return final structured output
    return {
      skills: aiResponse.skills || engineResult.skills,
      profileScore: engineResult.profileScore,
      roadmap: aiResponse.roadmap || { timeline: '30-90 Days', weeks: [] },
      recommendedBuilds: aiResponse.recommendedBuilds || [],
      companies: aiResponse.companies || [],
      referrals: aiResponse.referrals || { coldEmail: '', linkedInMessage: '', suggestedContacts: [] },
      hiringSignal: aiResponse.hiringSignal || { verdict: 'Analyzing', summary: 'Processing...' }
    };
  } catch (error) {
    console.error('Groq Intelligence Error:', error);
    // Fallback to engine data if AI fails
    return {
      skills: {
        provenSkills: engineResult.skills.provenSkills.map(s => ({ name: s, explanation: 'Verified via project/github history' })),
        developingSkills: engineResult.skills.developingSkills.map(s => ({ name: s, explanation: 'Mentioned in resume' })),
        opportunityAreas: engineResult.skills.opportunityAreas.map(s => ({ name: s, gapPercentage: 100 }))
      },
      profileScore: engineResult.profileScore,
      roadmap: { timeline: 'Plan pending', weeks: [] },
      recommendedBuilds: [],
      companies: engineResult.companies.map((m: any) => ({
        name: m.company,
        tier: m.fitScore > 80 ? 'Dream' : 'Target',
        fitPercent: m.fitScore,
        matchBreakdown: `Matched: ${m.matchedSkills.join(', ')}`,
        interviewProbability: m.fitScore > 70 ? 'High' : 'Moderate',
        prepTime: '4-8 weeks'
      })),
      referrals: { coldEmail: '', linkedInMessage: '', suggestedContacts: ['Recruiters'] },
      hiringSignal: { verdict: 'Maybe', summary: 'Technical foundation present. Needs more public proof.' }
    };
  }
}
