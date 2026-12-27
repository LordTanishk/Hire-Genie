import fetch from 'node-fetch';

// ─────────────────────────────────────────────────────────────────────────────
//  TYPES
// ─────────────────────────────────────────────────────────────────────────────

export interface LinkedInBreakdown {
  headlineScore: number;
  experienceScore: number;
  skillsScore: number;
  completenessScore: number;
  networkScore: number;
}

export interface LinkedInResult {
  score: number;
  breakdown: LinkedInBreakdown;
  currentRole: string;
  totalConnections: number;
  recentPosts: number;
  weakAreas: string[];
}

// ─────────────────────────────────────────────────────────────────────────────
//  DEFAULT
// ─────────────────────────────────────────────────────────────────────────────

export function defaultLinkedInResult(): LinkedInResult {
  return {
    score: 0,
    breakdown: { headlineScore: 0, experienceScore: 0, skillsScore: 0, completenessScore: 0, networkScore: 0 },
    currentRole: '',
    totalConnections: 0,
    recentPosts: 0,
    weakAreas: ['LinkedIn not connected'],
  };
}

// ─────────────────────────────────────────────────────────────────────────────
//  TIER-1 COMPANY LIST (Indian market)
// ─────────────────────────────────────────────────────────────────────────────

const TIER1_COMPANIES = [
  'google', 'meta', 'microsoft', 'amazon', 'apple', 'flipkart', 'razorpay',
  'zepto', 'swiggy', 'groww', 'cred', 'phonepe', 'zomato', 'meesho',
  'paytm', 'ola', 'byju', 'freshworks', 'infosys', 'wipro', 'tcs', 'hcl',
];

// Role / tech keyword patterns
const ROLE_KEYWORDS = /\b(engineer|developer|architect|lead|manager|analyst|consultant|scientist|researcher)\b/i;
const TECH_KEYWORDS = /\b(react|node|python|java|go|rust|aws|gcp|azure|kubernetes|docker|system design)\b/i;

// ─────────────────────────────────────────────────────────────────────────────
//  HELPERS
// ─────────────────────────────────────────────────────────────────────────────

async function liGet(url: string, token: string): Promise<any> {
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      'X-Restli-Protocol-Version': '2.0.0',
    },
  });

  if (res.status === 401 || res.status === 403) {
    throw new Error(`LinkedIn API ${res.status}: token may be expired`);
  }
  if (!res.ok) throw new Error(`LinkedIn API ${res.status}: ${url}`);
  return res.json();
}

// ─────────────────────────────────────────────────────────────────────────────
//  MAIN ANALYSER
// ─────────────────────────────────────────────────────────────────────────────

export async function analyseLinkedIn(
  token: string | undefined,
  _linkedinUrl: string | undefined
): Promise<LinkedInResult> {
  if (!token) return defaultLinkedInResult();

  try {
    // ── 1. Basic profile ──────────────────────────────────────────────────
    let profile: any = {};
    try {
      profile = await liGet(
        'https://api.linkedin.com/v2/me?projection=(id,firstName,lastName,headline,profilePicture,numConnections,summary)',
        token
      );
    } catch (e) {
      console.warn('LinkedIn Profile fetch failed or rate limited');
    }

    const headline: string = profile.headline || '';
    const connections: number = profile.numConnections || 0;
    const hasPhoto = !!profile.profilePicture;
    const summary: string = profile.summary || '';
    const firstName = profile.firstName?.localized?.en_US || '';
    const lastName  = profile.lastName?.localized?.en_US  || '';
    const displayName = `${firstName} ${lastName}`.trim();

    // ── 2. Positions ──────────────────────────────────────────────────────
    let positions: any[] = [];
    try {
      const posData = await liGet(
        'https://api.linkedin.com/v2/positions?q=members&projection=(elements*(title,companyName,startMonthYear,endMonthYear,description))',
        token
      );
      positions = posData.elements || [];
    } catch { /* optional */ }

    // ── 3. Skills ─────────────────────────────────────────────────────────
    let skills: any[] = [];
    try {
      const skillData = await liGet(
        'https://api.linkedin.com/v2/skills?q=profileId&projection=(elements*(name,proficiency))',
        token
      );
      skills = skillData.elements || [];
    } catch { /* optional */ }

    // ─────────────────────────────────────────────────────────────────────
    //  SCORING
    // ─────────────────────────────────────────────────────────────────────

    // ── Headline (20 pts) ─────────────────────────────────────────────────
    let headlineScore = 0;
    if (headline.length >= 60 && headline.length <= 120) headlineScore += 10;
    else if (headline.length > 0)                        headlineScore += 5;
    if (ROLE_KEYWORDS.test(headline)) headlineScore += 5;
    if (TECH_KEYWORDS.test(headline)) headlineScore += 5;
    // Penalty for "X at Y" only format
    if (/^\w[\w\s]+ at \w[\w\s]+$/.test(headline.trim())) headlineScore = Math.max(0, headlineScore - 8);
    headlineScore = Math.min(headlineScore, 20);

    // ── Experience (25 pts) ───────────────────────────────────────────────
    let experienceScore = 0;
    const positionCount = positions.length;
    experienceScore += Math.min(positionCount * 5, 10);

    const QUANTIFIED = /\d+[\s%x]|₹|lakh|crore|million|\dx|\d+ms|\d+ users/i;
    let quantifiedCount = 0;
    let companyPrestigePts = 10; // default non-tier1

    for (const pos of positions) {
      const desc: string = pos.description || '';
      if (desc.length < 100) experienceScore -= 1; // weak description
      if (QUANTIFIED.test(desc)) quantifiedCount++;

      const company = (pos.companyName || '').toLowerCase();
      if (TIER1_COMPANIES.some(t => company.includes(t))) {
        companyPrestigePts = 20;
      }
    }

    experienceScore += Math.min(quantifiedCount * 3, 9);
    experienceScore += companyPrestigePts * 0.3; // scaled
    experienceScore = Math.min(Math.round(experienceScore), 25);

    // ── Skills (20 pts) ───────────────────────────────────────────────────
    const skillCount = skills.length;
    const skillsScore = Math.min(Math.round((skillCount / 30) * 20), 20);

    // ── Completeness (15 pts) ─────────────────────────────────────────────
    let completenessScore = 0;
    if (hasPhoto)           completenessScore += 5;
    if (summary.length > 300) completenessScore += 5;
    else if (summary.length > 0) completenessScore += 2;
    if (positions.length > 0) completenessScore += 3; // has experience
    if (displayName.length > 0) completenessScore += 2;
    completenessScore = Math.min(completenessScore, 15);

    // ── Network (20 pts) ──────────────────────────────────────────────────
    let networkScore = 0;
    if (connections >= 500)      networkScore = 20;
    else if (connections >= 100) networkScore = 10;
    else                         networkScore = 0;

    const rawTotal    = headlineScore + experienceScore + skillsScore + completenessScore + networkScore;
    const maxPossible = 20 + 25 + 20 + 15 + 20; // 100
    const score = Math.round((rawTotal / maxPossible) * 100);

    // ── Weak areas ────────────────────────────────────────────────────────
    const weakAreas: string[] = [];
    if (headlineScore < 10)      weakAreas.push('Headline lacks role/tech keywords or is too short');
    if (experienceScore < 12)    weakAreas.push('Experience section lacks quantified achievements');
    if (skillsScore < 10)        weakAreas.push(`Only ${skillCount} skills listed — add more (target 30+)`);
    if (!hasPhoto)               weakAreas.push('No profile photo — profiles with photos get 3x more views');
    if (summary.length < 300)    weakAreas.push('About/summary section is missing or too brief');
    if (connections < 100)       weakAreas.push(`Only ${connections} connections — aim for 500+ for recruiter visibility`);

    const currentRole = positions[0]
      ? `${positions[0].title || ''} at ${positions[0].companyName || ''}`.trim()
      : headline;

    return {
      score,
      breakdown: { headlineScore, experienceScore, skillsScore, completenessScore, networkScore },
      currentRole,
      totalConnections: connections,
      recentPosts: 0,
      weakAreas,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const result = defaultLinkedInResult();
    result.weakAreas = [`LinkedIn analysis failed: ${msg}`];
    return result;
  }
}
