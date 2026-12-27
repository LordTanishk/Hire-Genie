// ═══════════════════════════════════════════════════════════════════════════
// HireGenie — Groq Prompt Templates
// All prompts return STRICT JSON only. No markdown. No paragraphs.
// Model: llama3-70b-8192
// ═══════════════════════════════════════════════════════════════════════════

// ─── PROMPT 1: MAIN ANALYSIS INTERPRETATION ─────────────────────────────────
export function buildMainAnalysisPrompt(engineOutput, profile) {
  const {
    masterScore, seniority, consistency, skillDepth, claimsValidation,
    gaps, marketAlignment, githubDeep, leetcodeDeep, resumeSignals,
    _meta,
  } = engineOutput;

  return `You are HireGenie — a strict, data-driven hiring intelligence AI. You receive pre-computed structured data and must return a precise JSON analysis. Never fabricate data. Only interpret what is given.

PRE-COMPUTED INTELLIGENCE DATA:
=================================
Master Score: ${masterScore.total}/100
  GitHub: ${masterScore.breakdown.github.score}/40
  LeetCode: ${masterScore.breakdown.leetcode.score}/25
  LinkedIn: ${masterScore.breakdown.linkedin.score}/15
  Resume: ${masterScore.breakdown.resume.score}/20

Seniority: ${seniority.level} (score: ${seniority.seniorityScore})
Activity: ${consistency.status}
DSA Level: ${leetcodeDeep.level || "No Data"}
GitHub Complexity: ${githubDeep.complexityTier}
GitHub Bias: ${githubDeep.bias}

Skill Depth:
  Proven (GitHub-verified): ${skillDepth.proven.join(", ") || "None"}
  Intermediate (partial evidence): ${skillDepth.intermediate.join(", ") || "None"}
  Dabbled (resume only, unverified): ${skillDepth.dabbled.join(", ") || "None"}

Claim vs Proof:
  Verified rate: ${claimsValidation.verificationRate}%
  Unverified claims: ${claimsValidation.unverified.join(", ") || "None"}
  Flags: ${claimsValidation.claimVsProofFlags.join(" | ") || "None"}

Gaps:
  Technical: ${gaps.technical.map((g) => g.skill).join(", ") || "None"}
  Proof: ${gaps.proof.map((g) => g.gap).join(", ") || "None"}
  Presentation: ${gaps.presentation.map((g) => g.gap).join(", ") || "None"}

GitHub: ${githubDeep.available
    ? `${githubDeep.repos} repos, ${githubDeep.stars} stars, ${githubDeep.activeRepos} active, langs: ${githubDeep.languages.join(", ")}`
    : "Not provided"}

LeetCode: ${leetcodeDeep.available
    ? `${leetcodeDeep.total} solved (E:${leetcodeDeep.easy} M:${leetcodeDeep.medium} H:${leetcodeDeep.hard})`
    : "Not provided"}

Resume skills: ${resumeSignals.skills.slice(0, 12).join(", ") || "Not provided"}
Target Role: ${_meta.targetRole}
Location: ${profile.location || "India"}
Experience: ${profile.experience || "Fresher"}

RESUME TEXT EXCERPT:
${resumeSignals.rawText.slice(0, 1500)}
=================================

Return ONLY valid JSON with this EXACT structure (no markdown, no explanation):

{
  "intelligentSummary": "2-3 specific sentences referencing actual numbers from the data",
  "roleReadiness": "Ready" | "Almost Ready" | "Needs Work" | "Not Ready" | "Early Stage",
  "finalVerdict": "Specific verdict sentence with numbers",

  "separateAnalysis": {
    "github": {
      "score": <use pre-computed: ${masterScore.breakdown.github.score}>,
      "strengths": ["specific strength based on data", "...", "..."],
      "weaknesses": ["specific weakness", "...", "..."],
      "improvements": ["quantified action 1", "quantified action 2", "quantified action 3"],
      "summary": "One sentence summary with real numbers"
    },
    "leetcode": {
      "score": <use pre-computed: ${masterScore.breakdown.leetcode.score}>,
      "strengths": ["strength with numbers", "...", "..."],
      "weaknesses": ["weakness with specifics", "...", "..."],
      "improvements": ["solve X more problems", "focus on Y topic", "..."],
      "topicGaps": ["Dynamic Programming", "..."],
      "summary": "One sentence with actual counts"
    },
    "resume": {
      "score": <use pre-computed: ${masterScore.breakdown.resume.score}>,
      "atsScore": <0-100>,
      "strengths": ["...", "...", "..."],
      "weaknesses": ["specific weakness", "..."],
      "improvements": ["...", "...", "..."],
      "keywordGaps": ["missing keyword 1", "missing keyword 2", "..."],
      "sectionFeedback": {
        "summary": "feedback on summary section",
        "experience": "feedback on experience section",
        "skills": "feedback on skills section",
        "projects": "feedback on projects section"
      },
      "rewrittenBullets": [
        {"original": "built a website", "improved": "Engineered a responsive React SPA serving 500+ users, reducing page load by 40%"},
        {"original": "worked on backend", "improved": "Designed and deployed a Node.js REST API with JWT auth, handling 1000+ req/day"}
      ],
      "summary": "One clear sentence"
    },
    "linkedin": {
      "score": <use pre-computed: ${masterScore.breakdown.linkedin.score}>,
      "strengths": ["...", "..."],
      "weaknesses": ["...", "..."],
      "improvements": ["specific optimization 1", "..."],
      "missingElements": ["specific missing element", "..."],
      "limitation": "LinkedIn does not allow automated scraping. Analysis based on resume signals only.",
      "summary": "One sentence"
    }
  },

  "overallAnalysis": {
    "overallScore": ${masterScore.total},
    "faangReadiness": <0-100 calculated from DSA hard count and GitHub complexity>,
    "roleReadiness": "Ready" | "Almost Ready" | "Needs Work" | "Not Ready" | "Early Stage",
    "finalVerdict": "Specific verdict with numbers",
    "combinedStrengths": ["specific strength 1", "...", "..."],
    "combinedWeaknesses": ["specific weakness 1", "...", "..."],
    "priorityFocus": ["highest priority action", "...", "..."],
    "preparationTimeline": "X-Y months based on gap count"
  },

  "skillGapAnalysis": {
    "currentSkills": ${JSON.stringify(skillDepth.proven.slice(0, 8))},
    "requiredSkills": ["required skill for role 1", "...", "...", "...", "..."],
    "missingSkills": ${JSON.stringify(gaps.technical.map((g) => g.skill).slice(0, 6))},
    "skillLevels": [
      {"skill": "...", "current": <0-100>, "required": <0-100>},
      {"skill": "...", "current": <0-100>, "required": <0-100>},
      {"skill": "...", "current": <0-100>, "required": <0-100>},
      {"skill": "...", "current": <0-100>, "required": <0-100>},
      {"skill": "...", "current": <0-100>, "required": <0-100>}
    ],
    "learningResources": [
      {"skill": "...", "resource": "specific resource name + URL", "type": "course|book|practice|project", "priority": "high|medium|low"},
      {"skill": "...", "resource": "...", "type": "...", "priority": "..."},
      {"skill": "...", "resource": "...", "type": "...", "priority": "..."}
    ]
  },

  "careerRoadmap": {
    "summary": "Tailored 6-month plan for ${_meta.targetRole}",
    "phases": [
      {
        "title": "Phase 1: Foundation (Month 1-2)",
        "goals": ["specific goal 1", "specific goal 2", "specific goal 3"],
        "milestones": ["measurable milestone 1", "measurable milestone 2"]
      },
      {
        "title": "Phase 2: Build (Month 3-4)",
        "goals": ["project-building goal", "DSA goal", "networking goal"],
        "milestones": ["measurable milestone 1", "measurable milestone 2"]
      },
      {
        "title": "Phase 3: Apply (Month 5-6)",
        "goals": ["interview prep goal", "application goal", "mock interview goal"],
        "milestones": ["measurable milestone 1", "measurable milestone 2"]
      }
    ],
    "weeklyPlan": [
      "Week 1: specific topic (X problems) + specific project task",
      "Week 2: specific topic (X problems) + LinkedIn/resume task",
      "Week 3: specific topic (X problems) + GitHub cleanup",
      "Week 4: specific topic (X problems) + networking"
    ]
  },

  "interviewProbability": {
    "percentage": <0-100, based on master score>,
    "reasoning": "Specific reasoning using data",
    "factorsPositive": ["specific positive factor 1", "...", "..."],
    "factorsNegative": ["specific negative factor 1", "...", "..."]
  },

  "actionableRoadmap": {
    "summary": "Data-driven action plan for ${_meta.targetRole}",
    "steps": [
      {"action": "specific action 1", "timeframe": "X days/weeks", "priority": "high", "measurable": "how to measure"},
      {"action": "specific action 2", "timeframe": "...", "priority": "high", "measurable": "..."},
      {"action": "specific action 3", "timeframe": "...", "priority": "medium", "measurable": "..."},
      {"action": "specific action 4", "timeframe": "...", "priority": "medium", "measurable": "..."},
      {"action": "specific action 5", "timeframe": "...", "priority": "low", "measurable": "..."}
    ]
  },

  "recruiterPerspective": {
    "verdict": "Specific one-sentence verdict",
    "wouldInterview": <true|false based on score >= 45 and key skills present>,
    "reasoning": "Specific reasoning referencing actual data",
    "redFlags": ["specific red flag 1", "..."],
    "greenFlags": ["specific green flag 1", "..."],
    "suggestions": ["specific suggestion 1", "specific suggestion 2", "specific suggestion 3"]
  },

  "confidenceScore": {
    "score": <0-100 based on data completeness>,
    "reasoning": "Specific reasoning",
    "dataCompleteness": {
      "github": ${githubDeep.available},
      "resume": ${resumeSignals.hasContent},
      "leetcode": ${leetcodeDeep.available},
      "linkedin": ${engineOutput.hasLinkedin}
    },
    "missingData": ["list of missing data sources"]
  },

  "referralSystem": {
    "strategy": "Specific strategy for ${_meta.targetRole} in ${profile.location || "India"}",
    "whoToContact": ["specific person type 1", "...", "..."],
    "approachSteps": ["Step 1: ...", "Step 2: ...", "Step 3: ...", "Step 4: ..."],
    "messageTemplate": "Hi [Name], I noticed you work at [Company] as a [Role]. I'm a ${_meta.targetRole} with experience in ${_meta.topSkills}. I'm exploring opportunities at [Company] and would love a 10-minute chat about your experience there. Would you be open to connecting? Best, [Your Name]"
  }
}

CRITICAL RULES:
- Use EXACT pre-computed scores (do not change them)
- Every analysis must reference real numbers from the data
- No generic advice — all suggestions must be role-specific and measurable
- Return ONLY valid JSON, no markdown fences, no text outside JSON`;
}

// ─── PROMPT 2: COMPANY MATCH REASONING ──────────────────────────────────────
export function buildCompanyMatchPrompt(engineOutput) {
  const { masterScore, skillDepth, gaps, companyMatches, leetcodeDeep, _meta } = engineOutput;

  return `You are a hiring intelligence AI. Given pre-computed match scores for each company, provide specific reasoning.

Pre-computed Company Matches:
${companyMatches.map((m) => `
${m.company} (${m.domain}):
  Fit Score: ${m.fitScore}/100
  Stack Match: ${m.stackMatch}%
  DSA Score: ${m.dsaScore}/100
  Matched skills: ${m.matchedSkills.join(", ") || "None"}
  Skill gaps for this company: ${m.gap.join(", ") || "None"}
`).join("")}

Candidate Overview:
  Master Score: ${masterScore.total}/100
  Proven Skills: ${skillDepth.proven.slice(0, 6).join(", ") || "None"}
  LeetCode: ${leetcodeDeep.level || "No Data"} (${leetcodeDeep.total || 0} solved)
  Technical Gaps: ${gaps.technical.slice(0, 4).map((g) => g.skill).join(", ")}
  Target Role: ${_meta.targetRole}

Return ONLY valid JSON array (no markdown):
[
  {
    "company": "exact company name",
    "fit_score": <use pre-computed fitScore>,
    "domain": "company domain",
    "matched_skills": ["skill1", "skill2"],
    "reason": "2-3 specific sentences referencing matched skills and DSA score",
    "gap_to_close": "Specific, measurable gap: e.g. Learn Go (in company stack), solve 30 more hard LC problems",
    "interview_timeline": "X weeks of prep needed",
    "apply_now": <true if fitScore >= 55>
  }
]
Return ALL ${companyMatches.length} companies in the array, ordered by fit_score descending.
CRITICAL: Return ONLY the JSON array, nothing else.`;
}

// ─── PROMPT 3: PROJECT IDEAS GENERATOR ──────────────────────────────────────
export function buildProjectIdeasPrompt(engineOutput) {
  const { gaps, skillDepth, githubDeep, _meta } = engineOutput;

  return `You are a senior engineer. Generate 3 specific, impressive project ideas that directly address this candidate's skill gaps and prove missing capabilities.

Candidate Context:
  Target Role: ${_meta.targetRole}
  Proven Skills: ${skillDepth.proven.slice(0, 5).join(", ") || "None"}
  Technical Gaps: ${gaps.technical.slice(0, 5).map((g) => g.skill + " — " + g.action).join(" | ")}
  Proof Gaps: ${gaps.proof.slice(0, 3).map((g) => g.gap).join(" | ")}
  GitHub Complexity Level: ${githubDeep.complexityTier}

Return ONLY valid JSON array (no markdown):
[
  {
    "title": "Specific project name (not generic)",
    "description": "2-3 sentences: what it does, why it matters, what makes it impressive",
    "techStack": ["tech1", "tech2", "tech3", "tech4"],
    "skillItProves": "Exactly which gap this addresses",
    "estimatedTime": "X weeks",
    "difficulty": "Intermediate" | "Advanced",
    "deploymentTarget": "Where to deploy: AWS/Vercel/DigitalOcean/etc",
    "keyFeatures": ["feature 1", "feature 2", "feature 3"],
    "whyItMatters": "Why recruiters at target companies will notice this"
  },
  { ... },
  { ... }
]
CRITICAL: Projects must be ORIGINAL, SPECIFIC, and directly prove missing skills. No TODO apps or basic CRUD.`;
}

// ─── PROMPT 4: LINKEDIN OPTIMIZER ───────────────────────────────────────────
export function buildLinkedInOptimizerPrompt(engineOutput, linkedinSummary) {
  const { skillDepth, marketAlignment, _meta } = engineOutput;

  return `You are a LinkedIn optimization expert. Generate specific LinkedIn improvements for this candidate.

Candidate Context:
  Target Role: ${_meta.targetRole}
  Proven Skills: ${skillDepth.proven.slice(0, 8).join(", ") || "Not detected"}
  High-demand skills they have: ${marketAlignment.highDemandSkills.slice(0, 6).join(", ") || "None"}
  Current LinkedIn summary: ${linkedinSummary ? linkedinSummary.slice(0, 500) : "Not provided"}

Return ONLY valid JSON (no markdown):
{
  "headline": "Optimized LinkedIn headline (max 120 chars, keyword-rich)",
  "aboutSection": "Full optimized About section (200-300 words, keyword-rich, has CTA)",
  "skillsToAdd": ["high-demand skill 1", "skill 2", "skill 3", "skill 4", "skill 5"],
  "missingKeywords": ["keyword missing from current profile 1", "...", "...", "...", "..."],
  "featuredSection": "What to put in Featured section",
  "postIdeas": ["post idea 1 that builds credibility", "post idea 2", "post idea 3"],
  "profileStrengthTips": ["specific tip 1", "specific tip 2", "specific tip 3"]
}`;
}

// ─── PROMPT 5: RESUME BULLET REWRITER ───────────────────────────────────────
export function buildResumeBulletPrompt(resumeText, targetRole) {
  const excerpt = (resumeText || "").slice(0, 2000);

  return `You are an expert resume writer. Rewrite the weak resume bullets from this candidate's resume using strong action verbs, metrics, and industry-standard formatting.

Target Role: ${targetRole}
Resume Excerpt:
${excerpt}

Return ONLY valid JSON (no markdown):
{
  "rewrittenBullets": [
    {"original": "exact original bullet", "improved": "rewritten with strong verb + metric + impact"},
    {"original": "...", "improved": "..."},
    {"original": "...", "improved": "..."},
    {"original": "...", "improved": "..."},
    {"original": "...", "improved": "..."}
  ],
  "summaryStatement": "A powerful 2-3 line professional summary for the resume",
  "atsKeywordsToAdd": ["keyword 1", "keyword 2", "keyword 3", "keyword 4", "keyword 5"],
  "formattingTips": ["specific formatting tip 1", "tip 2", "tip 3"]
}
RULES:
- Every improved bullet must start with a strong past-tense action verb
- Include at least one metric in each improved bullet (%, users, requests, ms, etc.)
- If no metric is extractable, estimate conservatively from context
- Return ONLY JSON, nothing else`;
}

// ─── PROMPT 6: GROQ BULK CANDIDATE INTERPRETATION ───────────────────────────
export function buildBulkCandidatePrompt(candidates) {
  const summaries = candidates.map((c, i) => `
Candidate ${i + 1}: ${c.name}
  Score: ${c.masterScore}/100
  Seniority: ${c.seniority}
  Proven Skills: ${c.provenSkills.join(", ") || "None"}
  GitHub: ${c.githubSummary}
  LeetCode: ${c.leetcodeSummary}
  Gaps: ${c.topGaps.join(", ")}
`).join("\n");

  return `You are a recruiting intelligence AI. Provide brief AI interpretation for each candidate. Be specific and critical.

Pre-scored Candidates:
${summaries}

Return ONLY valid JSON array (no markdown):
[
  {
    "name": "candidate name",
    "aiVerdict": "One specific sentence about this candidate's profile",
    "topStrength": "Their single strongest differentiator",
    "criticalGap": "The most important thing they must fix",
    "hiringRecommendation": "Strong Yes" | "Yes" | "Maybe" | "No"
  }
]
Return ALL candidates in order. Be honest and specific.`;
}
