import { motion } from 'framer-motion';
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";

const OverviewTab = ({ data }: { data: any }) => {
  // ── Correct data paths from backend response ──────────────────────────────
  const compositeScore = data.compositeScore ?? 0;
  const breakdown = data.breakdown || {};
  const intelligence = data.insights?.intelligence || {};
  const verification = data.insights?.verification || {};
  const hiringSignal = intelligence.hiringSignal || {};

  const githubScore   = breakdown.github?.componentScore   ?? 0;
  const leetcodeScore = breakdown.leetcode?.componentScore ?? 0;
  const linkedinScore = breakdown.linkedin?.componentScore ?? 0;
  const resumeScore   = breakdown.resume?.componentScore   ?? 0;

  const scoreData = [
    { name: "Score", value: compositeScore },
    { name: "Gap",   value: 100 - compositeScore },
  ];

  const PLATFORMS = [
    { label: "GitHub",   score: githubScore,   max: 40, color: "#818cf8" },
    { label: "LeetCode", score: leetcodeScore, max: 30, color: "#fbbf24" },
    { label: "LinkedIn", score: linkedinScore, max: 15, color: "#3b82f6" },
    { label: "Resume",   score: resumeScore,   max: 15, color: "#10b981" },
  ];

  // ── Data Sources status row ───────────────────────────────────────────────
  const dataSources = verification.dataSources || {};
  const SOURCE_LABELS: Record<string, string> = { github: "GitHub", leetcode: "LeetCode", resume: "Resume", linkedin: "LinkedIn" };
  const STATUS_COLORS: Record<string, string> = {
    verified:   "text-success",
    partial:    "text-warning",
    unverified: "text-danger",
  };
  const STATUS_DOT: Record<string, string> = {
    verified: "#10b981", partial: "#f59e0b", unverified: "#ef4444",
  };

  const verdictLabel =
    compositeScore >= 75 ? "Strong Candidate" :
    compositeScore >= 55 ? "Job Ready" :
    compositeScore >= 35 ? "Almost Ready" : "Needs Development";

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* ── Score Gauge ────────────────────────────────────────────────────── */}
      <div className="card flex flex-col items-center justify-center p-8">
        <h3 className="label mb-6">HIREGENIE SCORE</h3>
        <div className="relative w-full h-56">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={scoreData}
                innerRadius={68}
                outerRadius={96}
                startAngle={180}
                endAngle={0}
                dataKey="value"
                stroke="none"
              >
                <Cell fill="#6366f1" />
                <Cell fill="rgba(255,255,255,0.05)" />
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex flex-col items-center justify-center mt-8">
            <span className="text-6xl font-black text-white">{compositeScore}</span>
            <span className="text-sm font-medium" style={{ color: "#64748B" }}>/ 100</span>
          </div>
        </div>
        <div className="text-center mt-4">
          <span className="badge badge-brand">{verdictLabel}</span>
        </div>

        {/* Data Source Indicators */}
        <div className="mt-6 w-full grid grid-cols-2 gap-2">
          {Object.entries(dataSources).map(([key, src]: [string, any]) => (
            <div key={key} className="stat-cell flex items-center gap-2">
              <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: STATUS_DOT[src?.status] || "#64748B" }} />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white truncate">{SOURCE_LABELS[key] || key}</p>
                <p className={`text-xs font-bold uppercase ${STATUS_COLORS[src?.status] || "text-muted"}`}>{src?.status || "—"}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Platform Breakdown ─────────────────────────────────────────────── */}
      <div className="lg:col-span-2 card p-8">
        <h3 className="label mb-8">PLATFORM BREAKDOWN</h3>
        <div className="space-y-7">
          {PLATFORMS.map((p) => (
            <div key={p.label}>
              <div className="flex justify-between items-end mb-2">
                <span className="font-bold text-white">{p.label}</span>
                <span className="text-sm font-medium" style={{ color: "#64748B" }}>
                  <span className="text-white font-bold">{p.score}</span> / <span>{p.max}</span>
                </span>
              </div>
              <div className="progress-track">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${(p.score / p.max) * 100}%` }}
                  transition={{ duration: 1, ease: "easeOut" }}
                  className="progress-fill"
                  style={{ backgroundColor: p.color }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Executive Summary ──────────────────────────────────────────────── */}
      <div className="lg:col-span-2 card p-8">
        <h3 className="label mb-4">AI EXECUTIVE SUMMARY</h3>
        <p className="leading-relaxed" style={{ color: "#94a3b8", fontSize: "0.95rem" }}>
          {intelligence.executiveSummary
            ? `"${intelligence.executiveSummary}"`
            : "Analysis complete. Navigate tabs for detailed breakdown."}
        </p>
        {intelligence.recommendations?.length > 0 && (
          <div className="mt-6 space-y-2">
            {intelligence.recommendations.slice(0, 3).map((rec: string, i: number) => (
              <div key={i} className="flex gap-2 text-sm" style={{ color: "#94a3b8" }}>
                <span style={{ color: "#6366f1" }}>▹</span> {rec}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Hiring Signal ──────────────────────────────────────────────────── */}
      <div className="card p-8">
        <h3 className="label mb-6">HIRING SIGNAL</h3>
        <div className="flex items-center gap-4 mb-6">
          <div className="w-14 h-14 rounded-xl flex items-center justify-center text-2xl" style={{ backgroundColor: "rgba(99,102,241,0.1)" }}>
            {(hiringSignal.score || compositeScore) >= 75 ? "🔥" : "📈"}
          </div>
          <div>
            <p className="text-xl font-bold text-white">{hiringSignal.verdict || verdictLabel}</p>
            <p className="text-xs" style={{ color: "#64748B" }}>
              Confidence: {hiringSignal.score || compositeScore}%
            </p>
          </div>
        </div>
        <div className="divider mb-4" />
        <div className="space-y-3">
          {(hiringSignal.reasons || []).slice(0, 3).map((reason: string, i: number) => (
            <div key={i} className="flex gap-2 text-sm" style={{ color: "#94a3b8" }}>
              <span style={{ color: "#6366f1" }}>▹</span> {reason}
            </div>
          ))}
          {(!hiringSignal.reasons?.length) && (
            <p className="text-sm" style={{ color: "#64748B" }}>See Intelligence tab for detailed analysis.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default OverviewTab;
