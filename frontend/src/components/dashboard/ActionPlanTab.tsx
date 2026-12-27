import { useState } from "react";

interface ProjectRecommendation {
  title: string;
  whyThisProject: string;
  techStack: string[];
  steps: string[];
  estimatedTime: string;
  impactOnScore: string;
  targetCompanies?: string[];
}

const ActionPlanTab = ({ data }: { data: any }) => {
  const projects: ProjectRecommendation[] = data.projects || [];
  const [selectedIdx, setSelectedIdx] = useState(0);

  if (projects.length === 0) {
    return (
      <div className="card p-12 text-center">
        <p className="text-3xl mb-4">🛠️</p>
        <p className="section-title mb-2">No project recommendations yet</p>
        <p className="text-sm" style={{ color: "#64748B" }}>
          Projects are generated based on your skill gaps and target companies.
        </p>
      </div>
    );
  }

  const selected = projects[selectedIdx];

  return (
    <div className="flex flex-col md:flex-row gap-6">
      {/* ── Project Selector ───────────────────────────────────────────────── */}
      <div className="md:w-72 space-y-2 flex-shrink-0">
        <p className="label mb-3">RECOMMENDED PROJECTS</p>
        {projects.map((proj, idx) => (
          <button
            key={idx}
            onClick={() => setSelectedIdx(idx)}
            className="w-full text-left p-4 rounded-xl transition-all"
            style={{
              backgroundColor: selectedIdx === idx ? "#6366f1" : "rgba(255,255,255,0.03)",
              border: `1px solid ${selectedIdx === idx ? "#6366f1" : "rgba(255,255,255,0.07)"}`,
            }}
            onMouseEnter={(e) => { if (selectedIdx !== idx) e.currentTarget.style.backgroundColor = "rgba(255,255,255,0.06)"; }}
            onMouseLeave={(e) => { if (selectedIdx !== idx) e.currentTarget.style.backgroundColor = "rgba(255,255,255,0.03)"; }}
          >
            <p className="text-sm font-bold mb-1 leading-snug"
               style={{ color: selectedIdx === idx ? "#fff" : "#F1F5F9" }}>
              {proj.title}
            </p>
            <div className="flex flex-wrap gap-1 mt-2">
              {proj.techStack.slice(0, 3).map((s) => (
                <span key={s} className="text-xs px-1.5 py-0.5 rounded font-medium"
                  style={{ backgroundColor: "rgba(0,0,0,0.25)", color: selectedIdx === idx ? "rgba(255,255,255,0.8)" : "#64748B" }}>
                  {s}
                </span>
              ))}
            </div>
            <p className="text-xs mt-2 font-medium"
               style={{ color: selectedIdx === idx ? "rgba(255,255,255,0.6)" : "#64748B" }}>
              ⏱ {proj.estimatedTime}
            </p>
          </button>
        ))}
      </div>

      {/* ── Project Detail ─────────────────────────────────────────────────── */}
      <div className="flex-1 space-y-5">
        {/* Why This Project */}
        <div className="card p-6">
          <div className="flex items-center gap-2 mb-3">
            <span className="w-1.5 h-5 rounded-full" style={{ backgroundColor: "#6366f1" }} />
            <h3 className="text-base font-bold text-white">Why This Project?</h3>
          </div>
          <p className="text-sm leading-relaxed" style={{ color: "#94a3b8" }}>{selected.whyThisProject}</p>
        </div>

        {/* Impact on Score */}
        <div className="card p-5 flex items-start gap-4" style={{ borderLeft: "3px solid #10b981" }}>
          <span className="text-xl flex-shrink-0">📈</span>
          <div>
            <p className="text-xs font-bold uppercase tracking-wide mb-1" style={{ color: "#10b981" }}>Impact on Score</p>
            <p className="text-sm font-semibold text-white">{selected.impactOnScore}</p>
          </div>
        </div>

        {/* Tech Stack */}
        <div className="card p-6">
          <p className="label mb-4">TECH STACK</p>
          <div className="flex flex-wrap gap-2">
            {selected.techStack.map((tech) => (
              <span key={tech} className="badge badge-brand">{tech}</span>
            ))}
          </div>
          {selected.targetCompanies && selected.targetCompanies.length > 0 && (
            <div className="mt-4">
              <p className="label mb-2">TARGET COMPANIES</p>
              <div className="flex flex-wrap gap-2">
                {selected.targetCompanies.map((c) => (
                  <span key={c} className="badge badge-muted">{c}</span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Step-by-Step Plan */}
        <div className="card p-6">
          <p className="label mb-5">STEP-BY-STEP EXECUTION PLAN</p>
          <div className="space-y-4">
            {selected.steps.map((step, i) => (
              <div key={i} className="flex gap-4">
                <div className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-black"
                  style={{ backgroundColor: "rgba(99,102,241,0.15)", color: "#818cf8", border: "1px solid rgba(99,102,241,0.2)" }}>
                  {i + 1}
                </div>
                <div className="flex-1 pt-0.5">
                  <p className="text-sm text-white font-medium">{step}</p>
                  {i < selected.steps.length - 1 && (
                    <div className="ml-0 mt-4" style={{ borderTop: "1px solid rgba(255,255,255,0.04)" }} />
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Time Estimate Footer */}
        <div className="card-sm flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span style={{ color: "#6366f1" }}>⏱</span>
            <span className="text-sm font-medium text-white">Estimated Time</span>
          </div>
          <span className="badge badge-brand">{selected.estimatedTime}</span>
        </div>
      </div>
    </div>
  );
};

export default ActionPlanTab;
