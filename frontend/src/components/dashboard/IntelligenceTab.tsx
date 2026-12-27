const IntelligenceTab = ({ data }: { data: any }) => {
  // ── Correct data paths ────────────────────────────────────────────────────
  const intelligence   = data.insights?.intelligence   || {};
  const verification   = data.insights?.verification   || {};
  const strengths      = intelligence.topStrengths      || [];
  const gaps           = intelligence.criticalGaps      || [];
  const verifications  = verification.verifications     || [];
  const percentile     = intelligence.peerComparison?.percentile ?? 50;
  const vsMarket       = intelligence.peerComparison?.vsMarket   || "Average market performance";
  const seniority      = intelligence.seniority                  || "—";
  const recommendations = intelligence.recommendations            || [];

  const STATUS_COLOR = {
    verified:   { bg: "rgba(16,185,129,0.1)", text: "#10b981", dot: "#10b981" },
    partial:    { bg: "rgba(245,158,11,0.1)", text: "#f59e0b", dot: "#f59e0b" },
    unverified: { bg: "rgba(239,68,68,0.1)",  text: "#ef4444",  dot: "#ef4444"  },
  } as Record<string, { bg: string; text: string; dot: string }>;

  const SEVERITY_STYLE = {
    critical: { border: "#ef4444", bg: "rgba(239,68,68,0.05)", badge: "#ef4444" },
    major:    { border: "#f59e0b", bg: "rgba(245,158,11,0.05)", badge: "#f59e0b" },
    minor:    { border: "#6366f1", bg: "rgba(99,102,241,0.05)", badge: "#6366f1" },
  } as Record<string, { border: string; bg: string; badge: string }>;

  return (
    <div className="space-y-6">
      {/* ── Peer Comparison Banner ─────────────────────────────────────────── */}
      <div className="card p-6" style={{ borderLeft: "4px solid #6366f1" }}>
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <p className="label mb-1">PEER PERCENTILE</p>
            <h2 className="text-3xl font-black text-white mb-1">Top {100 - percentile}% Profile</h2>
            <p style={{ color: "#94a3b8" }}>{vsMarket}</p>
          </div>
          <div className="card-sm text-center px-8">
            <p className="label mb-1">SENIORITY LEVEL</p>
            <p className="text-xl font-black text-white">{seniority}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* ── Core Strengths ─────────────────────────────────────────────── */}
        <div className="card p-8 space-y-6">
          <h3 className="label">CORE STRENGTHS & PROOF</h3>
          {strengths.length === 0 && (
            <p className="text-sm" style={{ color: "#64748B" }}>No strengths data. Complete more platforms.</p>
          )}
          <div className="space-y-8">
            {strengths.map((s: any, i: number) => (
              <div key={i} className="pl-5" style={{ borderLeft: "2px solid rgba(99,102,241,0.3)" }}>
                <h4 className="text-base font-bold text-white mb-1">{s.trait}</h4>
                <p className="text-xs mb-3" style={{ color: "#64748B" }}>
                  <span className="font-bold uppercase tracking-wide" style={{ color: "#818cf8" }}>Proof: </span>
                  {s.proof}
                </p>
                <div className="p-3 rounded-lg" style={{ backgroundColor: "rgba(99,102,241,0.06)", border: "1px solid rgba(99,102,241,0.12)" }}>
                  <p className="text-sm" style={{ color: "#818cf8" }}>
                    <span className="font-bold">Hiring impact: </span>{s.impact}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ── Right Column: Verification + Gaps ────────────────────────── */}
        <div className="space-y-6">
          {/* Verification Record */}
          <div className="card p-6">
            <h3 className="label mb-5">DATA VERIFICATION</h3>
            {verifications.length === 0 ? (
              <p className="text-sm" style={{ color: "#64748B" }}>No verifications available.</p>
            ) : (
              <div className="space-y-3">
                {verifications.map((v: any, i: number) => {
                  const style = STATUS_COLOR[v.status] || STATUS_COLOR.unverified;
                  return (
                    <div key={i} className="flex items-center justify-between p-3 rounded-lg"
                      style={{ backgroundColor: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.05)" }}>
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold"
                          style={{ backgroundColor: style.bg, color: style.text }}>
                          {v.status === "verified" ? "✓" : v.status === "partial" ? "~" : "✗"}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-white">{v.label}</p>
                          <p className="text-xs" style={{ color: "#64748B" }}>{v.source}</p>
                        </div>
                      </div>
                      <span className="text-xs font-bold uppercase px-2 py-1 rounded"
                        style={{ backgroundColor: style.bg, color: style.text }}>
                        {v.status}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Critical Gaps */}
          <div className="card p-6">
            <h3 className="label mb-5">CRITICAL SKILL GAPS</h3>
            {gaps.length === 0 ? (
              <div className="text-center py-6">
                <span className="text-3xl mb-2 block">✅</span>
                <p className="text-sm" style={{ color: "#64748B" }}>No critical gaps detected.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {gaps.slice(0, 3).map((gap: any, i: number) => {
                  const sev = SEVERITY_STYLE[gap.severity] || SEVERITY_STYLE.minor;
                  return (
                    <div key={i} className="p-4 rounded-lg" style={{ borderLeft: `3px solid ${sev.border}`, backgroundColor: sev.bg }}>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <h4 className="text-sm font-bold text-white">{gap.gap}</h4>
                        <span className="text-xs font-black uppercase px-2 py-0.5 rounded flex-shrink-0"
                          style={{ backgroundColor: `${sev.badge}22`, color: sev.badge }}>
                          {gap.severity}
                        </span>
                      </div>
                      <p className="text-xs" style={{ color: "#94a3b8" }}>
                        <span className="font-bold" style={{ color: sev.border }}>Fix: </span>{gap.fix}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Recommendations ────────────────────────────────────────────────── */}
      {recommendations.length > 0 && (
        <div className="card p-6">
          <h3 className="label mb-4">ENGINE RECOMMENDATIONS</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {recommendations.map((rec: string, i: number) => (
              <div key={i} className="flex gap-3 p-3 rounded-lg" style={{ backgroundColor: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.05)" }}>
                <span className="text-sm font-bold flex-shrink-0" style={{ color: "#6366f1" }}>{i + 1}.</span>
                <p className="text-sm" style={{ color: "#94a3b8" }}>{rec}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default IntelligenceTab;
