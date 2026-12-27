import { useState } from "react";

interface ReferralPack {
  company: string;
  role: string;
  linkedinSearchUrl: string;
  coldEmail: string;
  linkedInMessage: string;
}

const ReferralTab = ({ data }: { data: any }) => {
  const referrals: ReferralPack[] = data.referrals || [];
  const compositeScore = data.compositeScore ?? 0;

  const [selectedIdx, setSelectedIdx] = useState(0);
  const [copied, setCopied] = useState<string | null>(null);

  const copy = (text: string, key: string) => {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  };

  if (referrals.length === 0) {
    return (
      <div className="card p-12 text-center">
        <p className="text-3xl mb-4">🔗</p>
        <p className="section-title mb-2">No referral data yet</p>
        <p className="text-sm" style={{ color: "#64748B" }}>
          Referrals are generated after company matching completes.
        </p>
      </div>
    );
  }

  const selected = referrals[selectedIdx];

  return (
    <div className="flex flex-col lg:flex-row gap-6">
      {/* ── Company Selector ──────────────────────────────────────────────── */}
      <div className="lg:w-64 space-y-2 flex-shrink-0">
        <p className="label mb-3">SELECT COMPANY</p>
        {referrals.map((r, i) => (
          <button
            key={i}
            onClick={() => setSelectedIdx(i)}
            className="w-full text-left p-4 rounded-xl transition-all"
            style={{
              backgroundColor: selectedIdx === i ? "#6366f1" : "rgba(255,255,255,0.03)",
              border: `1px solid ${selectedIdx === i ? "#6366f1" : "rgba(255,255,255,0.07)"}`,
              color: selectedIdx === i ? "#ffffff" : "#94a3b8",
            }}
            onMouseEnter={(e) => { if (selectedIdx !== i) e.currentTarget.style.backgroundColor = "rgba(255,255,255,0.06)"; }}
            onMouseLeave={(e) => { if (selectedIdx !== i) e.currentTarget.style.backgroundColor = "rgba(255,255,255,0.03)"; }}
          >
            <p className="font-bold text-sm">{r.company}</p>
            <p className="text-xs mt-0.5 opacity-70 truncate">{r.role}</p>
          </button>
        ))}

        {/* Strategy Card */}
        <div className="card-sm mt-6">
          <p className="label mb-3">NETWORKING TIPS</p>
          <div className="space-y-3">
            {[
              { step: "1", tip: "Target mutual connections first — warm intros convert 10× better." },
              { step: "2", tip: "Mention a specific product or engineering blog post you admire." },
              { step: "3", tip: `Lead with your score: ${compositeScore}/100 signals verified quality.` },
            ].map(({ step, tip }) => (
              <div key={step} className="flex gap-3">
                <div className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold"
                  style={{ backgroundColor: "rgba(99,102,241,0.12)", color: "#818cf8" }}>
                  {step}
                </div>
                <p className="text-xs leading-relaxed" style={{ color: "#64748B" }}>{tip}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Message Templates ──────────────────────────────────────────────── */}
      <div className="flex-1 space-y-5">
        {/* LinkedIn Search Link */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className="text-lg">🔍</span>
              <div>
                <p className="text-sm font-bold text-white">Find Recruiters at {selected.company}</p>
                <p className="text-xs" style={{ color: "#64748B" }}>LinkedIn people search — filtered to {selected.company} engineers &amp; recruiters</p>
              </div>
            </div>
            <a
              href={selected.linkedinSearchUrl}
              target="_blank"
              rel="noreferrer"
              className="text-xs font-bold px-4 py-2 rounded-lg transition-colors flex items-center gap-1.5"
              style={{ backgroundColor: "rgba(99,102,241,0.12)", color: "#818cf8" }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "rgba(99,102,241,0.2)")}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "rgba(99,102,241,0.12)")}
            >
              Open LinkedIn ↗
            </a>
          </div>
        </div>

        {/* Cold Email */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span className="text-lg">📧</span>
              <div>
                <p className="text-sm font-bold text-white">Cold Email Template</p>
                <p className="text-xs" style={{ color: "#64748B" }}>High-intent, personalized for {selected.company}</p>
              </div>
            </div>
            <button
              onClick={() => copy(selected.coldEmail, "email")}
              className="text-xs font-bold px-4 py-2 rounded-lg transition-all"
              style={{
                backgroundColor: copied === "email" ? "rgba(16,185,129,0.12)" : "rgba(99,102,241,0.12)",
                color: copied === "email" ? "#10b981" : "#818cf8",
              }}
            >
              {copied === "email" ? "✓ Copied!" : "Copy"}
            </button>
          </div>
          <div className="rounded-lg overflow-hidden" style={{ backgroundColor: "rgba(0,0,0,0.3)", border: "1px solid rgba(255,255,255,0.05)" }}>
            <pre className="text-xs leading-relaxed p-5 whitespace-pre-wrap font-mono overflow-x-auto" style={{ color: "#94a3b8" }}>
              {selected.coldEmail}
            </pre>
          </div>
        </div>

        {/* LinkedIn DM */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span className="text-lg">💬</span>
              <div>
                <p className="text-sm font-bold text-white">LinkedIn DM Template</p>
                <p className="text-xs" style={{ color: "#64748B" }}>{"< 300 chars · Works on mobile"}</p>
              </div>
            </div>
            <button
              onClick={() => copy(selected.linkedInMessage, "linkedin")}
              className="text-xs font-bold px-4 py-2 rounded-lg transition-all"
              style={{
                backgroundColor: copied === "linkedin" ? "rgba(16,185,129,0.12)" : "rgba(99,102,241,0.12)",
                color: copied === "linkedin" ? "#10b981" : "#818cf8",
              }}
            >
              {copied === "linkedin" ? "✓ Copied!" : "Copy"}
            </button>
          </div>
          <div className="rounded-lg p-5" style={{ backgroundColor: "rgba(0,0,0,0.3)", border: "1px solid rgba(255,255,255,0.05)" }}>
            <p className="text-sm leading-relaxed font-mono" style={{ color: "#94a3b8" }}>
              {selected.linkedInMessage}
            </p>
            <p className="text-xs mt-3 text-right" style={{ color: copied === "linkedin" ? "#10b981" : "#334155" }}>
              {selected.linkedInMessage?.length || 0} / 300 chars
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReferralTab;
