import fetch from 'node-fetch';

// ─────────────────────────────────────────────────────────────────────────────
//  TYPES
// ─────────────────────────────────────────────────────────────────────────────

export interface LeetCodeBreakdown {
  volumeScore: number;
  topicCoverageScore: number;
  recencyScore: number;
  consistencyScore: number;
  companyMatchScore: number;
}

export interface LeetCodeResult {
  score: number;
  breakdown: LeetCodeBreakdown;
  totalSolved: number;
  easySolved: number;
  mediumSolved: number;
  hardSolved: number;
  topicsCovered: string[];
  lastActiveDate: string | null;
  weakAreas: string[];
}

// ─────────────────────────────────────────────────────────────────────────────
//  DEFAULT
// ─────────────────────────────────────────────────────────────────────────────

export function defaultLeetCodeResult(): LeetCodeResult {
  return {
    score: 0,
    breakdown: { volumeScore: 0, topicCoverageScore: 0, recencyScore: 0, consistencyScore: 0, companyMatchScore: 50 },
    totalSolved: 0,
    easySolved: 0,
    mediumSolved: 0,
    hardSolved: 0,
    topicsCovered: [],
    lastActiveDate: null,
    weakAreas: ['LeetCode not connected'],
  };
}

// ─────────────────────────────────────────────────────────────────────────────
//  CONSTANTS
// ─────────────────────────────────────────────────────────────────────────────

const CORE_TOPICS = [
  'Array', 'String', 'Tree', 'Graph', 'Dynamic Programming',
  'Breadth-First Search', 'Depth-First Search', 'Binary Search',
  'Sliding Window', 'Linked List', 'Heap (Priority Queue)', 'Trie',
  'Backtracking', 'Greedy', 'Math', 'Two Pointers',
];

const LC_HEADERS = {
  'Content-Type': 'application/json',
  'Referer': 'https://leetcode.com',
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
};

// ─────────────────────────────────────────────────────────────────────────────
//  HELPERS
// ─────────────────────────────────────────────────────────────────────────────

function extractUsername(input: string): string {
  if (!input) return '';
  // Handle full URLs: leetcode.com/u/username or leetcode.com/username
  const match = input.match(/leetcode\.com\/(?:u\/)?([A-Za-z0-9_-]+)/);
  if (match) return match[1];
  // Plain username
  if (/^[A-Za-z0-9_-]+$/.test(input)) return input;
  return '';
}

async function lcQuery(query: string, variables: Record<string, unknown>, retryCount = 0): Promise<any> {
  const res = await fetch('https://leetcode.com/graphql', {
    method: 'POST',
    headers: LC_HEADERS,
    body: JSON.stringify({ query, variables }),
  });
  if (res.status === 429 && retryCount === 0) {
    console.warn('LeetCode 429 Rate Limit. Retrying in 2s...');
    await new Promise(r => setTimeout(r, 2000));
    return lcQuery(query, variables, 1);
  }
  if (!res.ok) throw new Error(`LeetCode API ${res.status}`);
  return (await res.json()) as any;
}

// ─────────────────────────────────────────────────────────────────────────────
//  MAIN ANALYSER
// ─────────────────────────────────────────────────────────────────────────────

export async function analyseLeetCode(usernameOrUrl: string | undefined): Promise<LeetCodeResult> {
  if (!usernameOrUrl) return defaultLeetCodeResult();

  const username = extractUsername(usernameOrUrl);
  if (!username) return defaultLeetCodeResult();

  try {
    // ── Query 1: submission stats + ranking ──────────────────────────────
    const profileData = await lcQuery(
      `query userPublicProfile($username: String!) {
        matchedUser(username: $username) {
          submitStats {
            acSubmissionNum { difficulty count }
          }
          profile { ranking }
        }
      }`,
      { username }
    );

    const submitStats: { difficulty: string; count: number }[] =
      profileData?.data?.matchedUser?.submitStats?.acSubmissionNum || [];

    const easySolved   = submitStats.find(s => s.difficulty === 'Easy')?.count   || 0;
    const mediumSolved = submitStats.find(s => s.difficulty === 'Medium')?.count || 0;
    const hardSolved   = submitStats.find(s => s.difficulty === 'Hard')?.count   || 0;
    const totalSolved  = easySolved + mediumSolved + hardSolved;

    // ── Query 2: calendar (streak, active days) ───────────────────────────
    const year = new Date().getFullYear();
    let streak = 0;
    let totalActiveDays = 0;
    let submissionCalendar: Record<string, number> = {};

    try {
      const calData = await lcQuery(
        `query userProfileCalendar($username: String!, $year: Int) {
          matchedUser(username: $username) {
            userCalendar(year: $year) {
              submissionCalendar
              streak
              totalActiveDays
            }
          }
        }`,
        { username, year }
      );
      const cal = calData?.data?.matchedUser?.userCalendar;
      streak            = cal?.streak          || 0;
      totalActiveDays   = cal?.totalActiveDays || 0;
      submissionCalendar = JSON.parse(cal?.submissionCalendar || '{}');
    } catch { /* calendar optional */ }

    // Derive last active date and last-30-day submissions
    const calEntries = Object.entries(submissionCalendar)
      .map(([ts, count]) => ({ ts: Number(ts) * 1000, count: count as number }))
      .sort((a, b) => b.ts - a.ts);

    const lastActiveDate = calEntries.length > 0
      ? new Date(calEntries[0].ts).toISOString().split('T')[0]
      : null;

    const now = Date.now();
    const submissionsLast30 = calEntries.filter(e => e.ts > now - 30 * 86_400_000).length;

    // Weekly consistency — last 52 weeks
    const weeksWithSubmissions = (() => {
      const set = new Set<number>();
      calEntries.forEach(({ ts }) => {
        const weekNum = Math.floor(ts / (7 * 86_400_000));
        set.add(weekNum);
      });
      const recentWeeks = Math.floor(now / (7 * 86_400_000));
      let count = 0;
      for (let w = recentWeeks - 52; w <= recentWeeks; w++) {
        if (set.has(w)) count++;
      }
      return count;
    })();

    // ── Query 3: topic breakdown ──────────────────────────────────────────
    let topicsCovered: string[] = [];
    try {
      const topicData = await lcQuery(
        `query userProblemsSolved($username: String!) {
          matchedUser(username: $username) {
            tagProblemCounts {
              advanced { tagName problemsSolved }
            }
          }
        }`,
        { username }
      );
      const advanced: { tagName: string; problemsSolved: number }[] =
        topicData?.data?.matchedUser?.tagProblemCounts?.advanced || [];

      topicsCovered = advanced
        .filter(t => t.problemsSolved >= 5)
        .map(t => t.tagName);
    } catch { /* topics optional */ }

    // ─────────────────────────────────────────────────────────────────────
    //  SCORING
    // ─────────────────────────────────────────────────────────────────────

    // Volume (25 pts)
    const easyPts  = Math.min(easySolved   / 100, 1) * 5;
    const medPts   = Math.min(mediumSolved / 200, 1) * 12;
    const hardPts  = Math.min(hardSolved   / 50,  1) * 8;
    // Penalise if easy > medium*3 (grinding easy only)
    const penaltyEasy = easySolved > mediumSolved * 3 ? -3 : 0;
    const volumeScore = Math.max(0, Math.round(easyPts + medPts + hardPts + penaltyEasy));

    // Topic coverage (25 pts)
    const coreMatches = CORE_TOPICS.filter(topic =>
      topicsCovered.some(t => t.toLowerCase().includes(topic.toLowerCase()))
    ).length;
    const topicCoverageScore = Math.round((coreMatches / CORE_TOPICS.length) * 25);

    // Recency (20 pts)
    const lastActiveDaysAgo = lastActiveDate
      ? Math.floor((now - new Date(lastActiveDate).getTime()) / 86_400_000)
      : 999;
    const recentActivityScore = Math.min(submissionsLast30 / 15, 1) * 10;
    const streakScore         = Math.min(streak / 30, 1) * 6;
    const stalePenalty        = lastActiveDaysAgo > 90 ? -4 : 0;
    const recencyScore        = Math.max(0, Math.round(recentActivityScore + streakScore + stalePenalty));

    // Consistency (15 pts)
    const consistencyScore = Math.round((weeksWithSubmissions / 52) * 15);

    // Company match (15 pts) — placeholder, personalised by AI
    const companyMatchScore = 50;

    const rawTotal     = volumeScore + topicCoverageScore + recencyScore + consistencyScore;
    const maxPossible  = 25 + 25 + 20 + 15; // 85
    const score = Math.round((rawTotal / maxPossible) * 100);

    // ── Weak areas ────────────────────────────────────────────────────────
    const weakAreas: string[] = [];
    if (mediumSolved < 50)      weakAreas.push(`Only ${mediumSolved} medium problems solved (target: 200+)`);
    if (hardSolved < 10)        weakAreas.push(`Only ${hardSolved} hard problems solved (target: 50+)`);
    if (coreMatches < 8)        weakAreas.push(`Weak topic coverage: only ${coreMatches}/16 core algorithm areas`);
    if (recencyScore < 8)       weakAreas.push('Inactive on LeetCode recently — consistency matters');
    if (streak < 7)             weakAreas.push(`Current streak: ${streak} days — build daily habit`);
    if (totalSolved < 100)      weakAreas.push(`Total solved (${totalSolved}) is low for competitive roles`);

    return {
      score,
      breakdown: { volumeScore, topicCoverageScore, recencyScore, consistencyScore, companyMatchScore },
      totalSolved,
      easySolved,
      mediumSolved,
      hardSolved,
      topicsCovered,
      lastActiveDate,
      weakAreas,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { ...defaultLeetCodeResult(), weakAreas: [`LeetCode analysis failed: ${msg}`] };
  }
}
