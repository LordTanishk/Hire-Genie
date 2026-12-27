import { useState } from "react";
import { motion } from "framer-motion";

interface Week {
  week: number;
  topic: string;
  tasks: string[];
  resources: string[];
}

interface Phase {
  title: string;
  weeks: Week[];
}

interface Roadmap {
  phase1: Phase;
  phase2: Phase;
  phase3: Phase;
}

// ── Built-in fallback when Groq didn't generate data ────────────────────────
function buildFallbackRoadmap(data: any): Roadmap {
  const gaps = data.insights?.intelligence?.criticalGaps || [];
  const lcData = data.breakdown?.leetcode || {};
  const weakTopics: string[] = lcData.weakTopics || ["Arrays", "Dynamic Programming"];
  const gap1 = gaps[0]?.gap || "GitHub Visibility";
  const gap2 = gaps[1]?.gap || "DSA Fundamentals";

  return {
    phase1: {
      title: "Foundations & Quick Wins",
      weeks: [
        {
          week: 1,
          topic: `Fix ${gap1}`,
          tasks: [
            gaps[0]?.fix || "Push 3 original projects with READMEs to GitHub",
            "Add live demo links to every repository",
            "Solve 5 LeetCode easy problems per day",
          ],
          resources: ["GitHub Docs: README best practices", "LeetCode 75 Study Plan"],
        },
        {
          week: 2,
          topic: `DSA: ${weakTopics[0] || "Arrays"}`,
          tasks: [
            `Solve 15 ${weakTopics[0] || "Arrays"} problems on LeetCode`,
            "Build a mini-project using this data structure",
            "Review time/space complexity for each solution",
          ],
          resources: ["NeetCode.io roadmap", "Striver's A2Z DSA Sheet"],
        },
        {
          week: 3,
          topic: `DSA: ${weakTopics[1] || "Dynamic Programming"}`,
          tasks: [
            `Solve 10 ${weakTopics[1] || "DP"} medium problems`,
            "Identify memoization vs tabulation patterns",
            "Add 2 new repos with code from this week",
          ],
          resources: ["Dynamic Programming Patterns — LeetCode discussion", "AlgoMonster DP guide"],
        },
        {
          week: 4,
          topic: "Profile Polish",
          tasks: [
            "Update all GitHub repo descriptions with keywords",
            "Write README for top 3 projects with screenshots",
            "Complete LinkedIn profile with recent projects",
          ],
          resources: ["GitHub profile README template", "LinkedIn engineering profile guide"],
        },
      ],
    },
    phase2: {
      title: "Depth & System Design",
      weeks: [
        {
          week: 5,
          topic: `Address ${gap2}`,
          tasks: [
            gaps[1]?.fix || "Study and implement 2 system design patterns",
            "Build a scalable project showcasing learned concepts",
            "Solve 10 medium DSA problems",
          ],
          resources: ["System Design Primer — GitHub", "Grokking Modern System Design"],
        },
        {
          week: 6,
          topic: "Mock Interviews",
          tasks: [
            "Complete 3 mock technical interviews on Pramp/Interviewing.io",
            "Review company-specific DSA patterns for target companies",
            "Solve 5 hard LeetCode problems this week",
          ],
          resources: ["Pramp.com", "Interviewing.io", "Tech Interview Handbook"],
        },
        {
          week: 7,
          topic: "Open Source Contribution",
          tasks: [
            "Fork a popular repo and fix 1 issue",
            "Submit a PR and get it reviewed",
            "Add the contribution to your GitHub profile README",
          ],
          resources: ["Good First Issues", "Up For Grabs", "First Contributions"],
        },
        {
          week: 8,
          topic: "Company-Specific Prep",
          tasks: [
            "Research top 3 target companies' engineering blogs",
            "Solve their recent interview questions from Glassdoor/Leetcode discuss",
            "Build 1 feature inspired by your target company",
          ],
          resources: ["Glassdoor interviews", "LeetCode company tags", "Company engineering blogs"],
        },
      ],
    },
    phase3: {
      title: "Job Hunt Execution",
      weeks: [
        {
          week: 9,
          topic: "Application Strategy",
          tasks: [
            "Apply to 10 companies using referrals first",
            "Send personalized LinkedIn DMs to 5 engineers",
            "Tailor resume for each job description using keywords",
          ],
          resources: ["HireGenie Referral Tab", "LinkedIn job search", "Levels.fyi for salary data"],
        },
        {
          week: 10,
          topic: "Interview Preparation",
          tasks: [
            "Complete 5 full mock interview loops",
            "Practice behavioural answers using STAR format",
            "Review system design for your target role level",
          ],
          resources: ["STAR framework guide", "Company-specific interview prep", "Exponent.io"],
        },
        {
          week: 11,
          topic: "Negotiation & Offers",
          tasks: [
            "Research market salaries using Levels.fyi and Glassdoor",
            "Prepare negotiation script for offers",
            "Continue solving 3 LeetCode problems daily to maintain sharpness",
          ],
          resources: ["Levels.fyi", "Ten Rules for Negotiating a Job Offer", "Blind app"],
        },
        {
          week: 12,
          topic: "Final Push",
          tasks: [
            "Follow up with all pending applications",
            "Re-optimise LinkedIn for inbound recruiter interest",
            "Deploy final project with live demo — share on LinkedIn",
          ],
          resources: ["LinkedIn post template for project launches", "HireGenie Public Scorecard"],
        },
      ],
    },
  };
}

const RoadmapTab = ({ data }: { data: any }) => {
  const rawRoadmap: Roadmap | null = data.roadmap || null;
  const [activePhase, setActivePhase] = useState<"phase1" | "phase2" | "phase3">("phase1");

  // Use AI roadmap if it has content, otherwise use fallback
  const hasAiRoadmap =
    rawRoadmap &&
    (rawRoadmap.phase1?.weeks?.length > 0 ||
      rawRoadmap.phase2?.weeks?.length > 0 ||
      rawRoadmap.phase3?.weeks?.length > 0);

  const roadmap: Roadmap = hasAiRoadmap ? rawRoadmap! : buildFallbackRoadmap(data);
  const isAiGenerated = hasAiRoadmap;

  const phases: { id: "phase1" | "phase2" | "phase3"; label: string; weeks: string }[] = [
    { id: "phase1", label: roadmap.phase1.title, weeks: "Weeks 1–4" },
    { id: "phase2", label: roadmap.phase2.title, weeks: "Weeks 5–8" },
    { id: "phase3", label: roadmap.phase3.title, weeks: "Weeks 9–12" },
  ];

  const currentPhase = roadmap[activePhase];

  return (
    <div className="space-y-5">
      {/* AI vs Fallback indicator */}
      {!isAiGenerated && (
        <div className="card-sm flex items-center gap-3" style={{ borderLeft: "3px solid #f59e0b" }}>
          <span>⚠</span>
          <p className="text-sm" style={{ color: "#94a3b8" }}>
            AI roadmap generation is personalizing based on your gaps. Showing data-backed template roadmap.
          </p>
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-5">
        {/* ── Phase Navigation ────────────────────────────────────────────── */}
        <div className="lg:w-64 space-y-2 flex-shrink-0">
          <p className="label mb-3">12-WEEK ROADMAP</p>
          {phases.map((p) => (
            <button
              key={p.id}
              onClick={() => setActivePhase(p.id)}
              className="w-full text-left p-4 rounded-xl transition-all"
              style={{
                backgroundColor: activePhase === p.id ? "#6366f1" : "rgba(255,255,255,0.03)",
                border: `1px solid ${activePhase === p.id ? "#6366f1" : "rgba(255,255,255,0.07)"}`,
              }}
              onMouseEnter={(e) => { if (activePhase !== p.id) e.currentTarget.style.backgroundColor = "rgba(255,255,255,0.06)"; }}
              onMouseLeave={(e) => { if (activePhase !== p.id) e.currentTarget.style.backgroundColor = "rgba(255,255,255,0.03)"; }}
            >
              <p className="text-xs font-bold uppercase tracking-widest mb-1"
                style={{ color: activePhase === p.id ? "rgba(255,255,255,0.6)" : "#64748B" }}>
                {p.weeks}
              </p>
              <p className="text-sm font-bold"
                style={{ color: activePhase === p.id ? "#fff" : "#F1F5F9" }}>
                {p.label}
              </p>
            </button>
          ))}
        </div>

        {/* ── Week Cards ──────────────────────────────────────────────────── */}
        <div className="flex-1 space-y-4">
          {currentPhase.weeks.map((week, idx) => (
            <motion.div
              key={`${activePhase}-${week.week}`}
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.06 }}
              className="card p-6"
            >
              <div className="flex items-center gap-3 mb-5">
                <div className="w-9 h-9 rounded-lg flex items-center justify-center text-xs font-black flex-shrink-0"
                  style={{ backgroundColor: "rgba(99,102,241,0.15)", color: "#818cf8", border: "1px solid rgba(99,102,241,0.2)" }}>
                  W{week.week}
                </div>
                <h4 className="text-base font-bold text-white">{week.topic}</h4>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Tasks */}
                <div>
                  <p className="label mb-3">TASKS</p>
                  <ul className="space-y-3">
                    {week.tasks.map((task, i) => (
                      <li key={i} className="flex gap-3 text-sm" style={{ color: "#94a3b8" }}>
                        <span className="w-1.5 h-1.5 rounded-full flex-shrink-0 mt-2" style={{ backgroundColor: "#6366f1" }} />
                        {task}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Resources */}
                <div className="rounded-lg p-4" style={{ backgroundColor: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.05)" }}>
                  <p className="label mb-3">RESOURCES</p>
                  <div className="space-y-2">
                    {week.resources.map((res, i) => (
                      <div key={i} className="flex items-start gap-2 text-sm" style={{ color: "#818cf8" }}>
                        <span className="flex-shrink-0 mt-0.5">↗</span>
                        <span>{res}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default RoadmapTab;
