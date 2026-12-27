import { Radar, RadarChart, PolarGrid, PolarAngleAxis, ResponsiveContainer } from "recharts";

const SkillGapTab = ({ data }: { data: any }) => {
  // ── Correct data paths ────────────────────────────────────────────────────
  const techStack  = data.resumeData?.techStack || data.breakdown?.resume?.techStack || {};
  const languages  = techStack.languages  || [];
  const frontend   = techStack.frontend   || [];
  const backend    = techStack.backend    || [];
  const databases  = techStack.databases  || [];
  const devops     = techStack.devops     || [];

  const intelligence = data.insights?.intelligence || {};
  const gaps         = intelligence.criticalGaps   || [];

  // LeetCode data for DSA coverage
  const lcData       = data.breakdown?.leetcode    || {};
  const weakTopics   = lcData.weakTopics            || [];
  const strongTopics = lcData.strongTopics          || [];
  const totalSolved  = lcData.totalSolved            || 0;
  const easy         = lcData.easySolved             || 0;
  const medium       = lcData.mediumSolved           || 0;
  const hard         = lcData.hardSolved             || 0;

  const radarData = [
    { subject: "Frontend",  A: Math.min(frontend.length  * 20, 100), fullMark: 100 },
    { subject: "Backend",   A: Math.min(backend.length   * 20, 100), fullMark: 100 },
    { subject: "DevOps",    A: Math.min(devops.length    * 25, 100), fullMark: 100 },
    { subject: "Databases", A: Math.min(databases.length * 25, 100), fullMark: 100 },
    { subject: "Languages", A: Math.min(languages.length * 20, 100), fullMark: 100 },
    { subject: "DSA",       A: Math.min(hard * 5 + medium * 2 + easy, 100), fullMark: 100 },
  ];

  const SEVERITY_STYLE = {
    critical: { border: "#ef4444", bg: "rgba(239,68,68,0.05)", badge: "#ef4444" },
    major:    { border: "#f59e0b", bg: "rgba(245,158,11,0.05)", badge: "#f59e0b" },
    minor:    { border: "#6366f1", bg: "rgba(99,102,241,0.05)", badge: "#6366f1" },
  } as Record<string, { border: string; bg: string; badge: string }>;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* ── Skill Radar ────────────────────────────────────────────────── */}
        <div className="card p-8">
          <h3 className="label mb-6">SKILL GRAPH</h3>
          <div style={{ height: "280px" }}>
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="75%" data={radarData}>
                <PolarGrid stroke="rgba(255,255,255,0.07)" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: "#64748B", fontSize: 11, fontWeight: 600 }} />
                <Radar name="Proficiency" dataKey="A" stroke="#6366f1" fill="#6366f1" fillOpacity={0.25} strokeWidth={2} />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          {/* Skill Tags */}
          <div className="mt-4 space-y-3">
            {languages.length > 0 && (
              <div>
                <p className="label mb-2">LANGUAGES</p>
                <div className="flex flex-wrap gap-2">
                  {languages.map((l: string) => <span key={l} className="badge badge-brand">{l}</span>)}
                </div>
              </div>
            )}
            {frontend.length > 0 && (
              <div>
                <p className="label mb-2">FRONTEND</p>
                <div className="flex flex-wrap gap-2">
                  {frontend.map((f: string) => <span key={f} className="badge badge-muted">{f}</span>)}
                </div>
              </div>
            )}
            {backend.length > 0 && (
              <div>
                <p className="label mb-2">BACKEND</p>
                <div className="flex flex-wrap gap-2">
                  {backend.map((b: string) => <span key={b} className="badge badge-muted">{b}</span>)}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── Critical Gaps from AI ──────────────────────────────────────── */}
        <div className="card p-8">
          <h3 className="label mb-6">CRITICAL SKILL GAPS</h3>
          {gaps.length === 0 ? (
            <div className="text-center py-12">
              <span className="text-4xl mb-3 block">✅</span>
              <p className="text-sm" style={{ color: "#64748B" }}>No high-severity skill gaps detected.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {gaps.map((gap: any, i: number) => {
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
                      <span className="font-bold" style={{ color: sev.badge }}>Fix → </span>{gap.fix}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ── LeetCode Topic Coverage ───────────────────────────────────────── */}
      <div className="card p-8">
        <div className="flex items-center justify-between mb-6">
          <h3 className="label">DSA TOPIC COVERAGE</h3>
          <span className="badge badge-muted">{totalSolved} solved · E:{easy} M:{medium} H:{hard}</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {weakTopics.length > 0 && (
            <div>
              <p className="label mb-3" style={{ color: "#ef4444" }}>WEAK TOPICS (need practice)</p>
              <div className="space-y-2">
                {weakTopics.map((t: string) => (
                  <div key={t} className="flex items-center gap-3 p-3 rounded-lg"
                    style={{ backgroundColor: "rgba(239,68,68,0.05)", border: "1px solid rgba(239,68,68,0.12)" }}>
                    <span style={{ color: "#ef4444" }}>⚠</span>
                    <span className="text-sm text-white">{t}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          {strongTopics.length > 0 && (
            <div>
              <p className="label mb-3" style={{ color: "#10b981" }}>STRONG TOPICS (leverage these)</p>
              <div className="space-y-2">
                {strongTopics.map((t: string) => (
                  <div key={t} className="flex items-center gap-3 p-3 rounded-lg"
                    style={{ backgroundColor: "rgba(16,185,129,0.05)", border: "1px solid rgba(16,185,129,0.12)" }}>
                    <span style={{ color: "#10b981" }}>✓</span>
                    <span className="text-sm text-white">{t}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          {weakTopics.length === 0 && strongTopics.length === 0 && (
            <p className="text-sm col-span-2" style={{ color: "#64748B" }}>
              LeetCode profile unavailable — add your handle for DSA analysis.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default SkillGapTab;
