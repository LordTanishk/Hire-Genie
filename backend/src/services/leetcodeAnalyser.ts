import axios from "axios";
import { apiCache } from "../lib/cache";

export interface PersonalizedQuestion {
  topic: string;
  difficulty: "Easy" | "Medium" | "Hard";
  problems: string[];
}

export interface LeetCodeAnalysis {
  username: string;
  totalSolved: number;
  easySolved: number;
  mediumSolved: number;
  hardSolved: number;
  ranking: number;
  score: number; // 0–30
  weakTopics: string[];
  strongTopics: string[];
  personalizedQuestions: PersonalizedQuestion[];
}

const TIMEOUT_MS = 10000;

// ── Topic problem banks (curated for personalization) ─────────────────────────
const TOPIC_PROBLEMS: Record<string, { easy: string[]; medium: string[]; hard: string[] }> = {
  "Arrays": {
    easy: ["Two Sum", "Best Time to Buy and Sell Stock", "Contains Duplicate"],
    medium: ["Product of Array Except Self", "Maximum Subarray", "3Sum"],
    hard: ["Median of Two Sorted Arrays", "First Missing Positive"],
  },
  "Dynamic Programming": {
    easy: ["Climbing Stairs", "House Robber"],
    medium: ["Coin Change", "Longest Increasing Subsequence", "0/1 Knapsack"],
    hard: ["Edit Distance", "Burst Balloons", "Regular Expression Matching"],
  },
  "Graphs": {
    easy: ["Find the Town Judge"],
    medium: ["Number of Islands", "Course Schedule", "Pacific Atlantic Water Flow"],
    hard: ["Word Ladder II", "Alien Dictionary"],
  },
  "Trees": {
    easy: ["Maximum Depth of Binary Tree", "Symmetric Tree"],
    medium: ["Binary Tree Level Order Traversal", "Validate Binary Search Tree", "Lowest Common Ancestor"],
    hard: ["Serialize and Deserialize Binary Tree", "Binary Tree Maximum Path Sum"],
  },
  "Strings": {
    easy: ["Valid Anagram", "Valid Palindrome"],
    medium: ["Longest Substring Without Repeating Characters", "Group Anagrams", "Longest Palindromic Substring"],
    hard: ["Minimum Window Substring", "Wildcard Matching"],
  },
  "Linked Lists": {
    easy: ["Reverse Linked List", "Merge Two Sorted Lists"],
    medium: ["Add Two Numbers", "Remove Nth Node From End of List"],
    hard: ["Merge K Sorted Lists", "Reverse Nodes in K-Group"],
  },
  "Backtracking": {
    easy: [],
    medium: ["Permutations", "Subsets", "Combination Sum"],
    hard: ["N-Queens", "Sudoku Solver"],
  },
  "Binary Search": {
    easy: ["Binary Search", "First Bad Version"],
    medium: ["Search in Rotated Sorted Array", "Find Minimum in Rotated Sorted Array"],
    hard: ["Find in Mountain Array"],
  },
  "Heap/Priority Queue": {
    easy: [],
    medium: ["Kth Largest Element in an Array", "Top K Frequent Elements"],
    hard: ["Find Median from Data Stream"],
  },
  "Sliding Window": {
    easy: ["Maximum Average Subarray I"],
    medium: ["Longest Substring with At Most Two Distinct Characters", "Minimum Size Subarray Sum"],
    hard: ["Sliding Window Maximum"],
  },
};

// ── Main Analyser ─────────────────────────────────────────────────────────────

export async function analyseLeetCode(username: string): Promise<LeetCodeAnalysis> {
  const cacheKey = `leetcode:${username}`;
  const cached = apiCache.get<LeetCodeAnalysis>(cacheKey);
  if (cached) return cached;

  const profileQuery = `
    query userProfile($username: String!) {
      matchedUser(username: $username) {
        submitStats {
          acSubmissionNum {
            difficulty
            count
          }
        }
        profile {
          ranking
        }
        tagProblemCounts {
          advanced { tagName problemsSolved }
          intermediate { tagName problemsSolved }
          fundamental { tagName problemsSolved }
        }
      }
    }
  `;

  try {
    const res = await axios.post(
      "https://leetcode.com/graphql",
      { query: profileQuery, variables: { username } },
      {
        headers: { "Content-Type": "application/json", Referer: "https://leetcode.com" },
        timeout: TIMEOUT_MS,
      }
    );

    const data = res.data?.data;
    if (!data?.matchedUser) throw new Error("LeetCode user not found");

    const stats = data.matchedUser.submitStats.acSubmissionNum;
    const profile = data.matchedUser.profile;
    const tagCounts = data.matchedUser.tagProblemCounts;

    const solved = {
      all: stats.find((s: any) => s.difficulty === "All")?.count || 0,
      easy: stats.find((s: any) => s.difficulty === "Easy")?.count || 0,
      medium: stats.find((s: any) => s.difficulty === "Medium")?.count || 0,
      hard: stats.find((s: any) => s.difficulty === "Hard")?.count || 0,
    };

    // ── Scoring (0–30) ────────────────────────────────────────────────────────
    let score = 0;
    score += Math.min(solved.easy / 20, 5);       // up to 5 pts
    score += Math.min(solved.medium / 10, 15);     // up to 15 pts
    score += Math.min(solved.hard / 5, 10);        // up to 10 pts

    // ── Topic Classification ──────────────────────────────────────────────────
    const allTags = [
      ...(tagCounts?.advanced || []),
      ...(tagCounts?.intermediate || []),
      ...(tagCounts?.fundamental || []),
    ];

    const TOPIC_MAPPING: Record<string, string> = {
      "array": "Arrays", "dynamic-programming": "Dynamic Programming",
      "graph": "Graphs", "tree": "Trees", "string": "Strings",
      "linked-list": "Linked Lists", "backtracking": "Backtracking",
      "binary-search": "Binary Search", "heap-priority-queue": "Heap/Priority Queue",
      "sliding-window": "Sliding Window",
    };

    const topicScores: Record<string, number> = {};
    allTags.forEach((tag: any) => {
      const mapped = TOPIC_MAPPING[tag.tagName];
      if (mapped) topicScores[mapped] = (topicScores[mapped] || 0) + tag.problemsSolved;
    });

    // Determine strong (>= 10 solved) and weak (< 5 solved) topics
    const allKnownTopics = Object.keys(TOPIC_PROBLEMS);
    const strongTopics = allKnownTopics.filter((t) => (topicScores[t] || 0) >= 10);
    const weakTopics = allKnownTopics.filter((t) => (topicScores[t] || 0) < 5);

    // ── Personalized Problem Bank ─────────────────────────────────────────────
    const personalizedQuestions: PersonalizedQuestion[] = [];

    // Prioritize weak topics
    weakTopics.slice(0, 5).forEach((topic) => {
      const bank = TOPIC_PROBLEMS[topic];
      if (!bank) return;

      // Difficulty adapts to overall level
      let difficulty: "Easy" | "Medium" | "Hard" = "Easy";
      if (solved.medium > 50) difficulty = "Medium";
      if (solved.hard > 20) difficulty = "Hard";

      personalizedQuestions.push({
        topic,
        difficulty,
        problems: bank[difficulty.toLowerCase() as "easy" | "medium" | "hard"].slice(0, 3),
      });
    });

    // If strong topics, suggest 1 hard challenge per strong topic
    strongTopics.slice(0, 2).forEach((topic) => {
      const bank = TOPIC_PROBLEMS[topic];
      if (!bank) return;
      personalizedQuestions.push({
        topic,
        difficulty: "Hard",
        problems: bank.hard.slice(0, 2),
      });
    });

    const result: LeetCodeAnalysis = {
      username,
      totalSolved: solved.all,
      easySolved: solved.easy,
      mediumSolved: solved.medium,
      hardSolved: solved.hard,
      ranking: profile?.ranking || 0,
      score: Math.min(Math.round(score), 30),
      weakTopics,
      strongTopics,
      personalizedQuestions,
    };

    apiCache.set(cacheKey, result);
    return result;

  } catch (err: any) {
    console.error(`[LeetCode] Analysis failed for ${username}:`, err.message);

    // Fallback: return zeroes but still give generic starter recommendations
    return {
      username,
      totalSolved: 0,
      easySolved: 0,
      mediumSolved: 0,
      hardSolved: 0,
      ranking: 0,
      score: 0,
      weakTopics: ["Arrays", "Dynamic Programming", "Graphs"],
      strongTopics: [],
      personalizedQuestions: [
        { topic: "Arrays", difficulty: "Easy", problems: TOPIC_PROBLEMS.Arrays.easy },
        { topic: "Dynamic Programming", difficulty: "Medium", problems: TOPIC_PROBLEMS["Dynamic Programming"].medium.slice(0, 2) },
      ],
    };
  }
}
