import { motion } from 'framer-motion';

interface CompanyMatch {
  name: string;
  role: string;
  fitScore: number;
  whyFit: string;
  missingSkills: string[];
  hiringStatus: "Actively Hiring" | "Selective" | "Referral Only";
  applyLink: string;
}

const HIRING_BADGE: Record<string, { bg: string; text: string }> = {
  "Actively Hiring": { bg: "rgba(16,185,129,0.12)", text: "#10b981" },
  "Selective":       { bg: "rgba(245,158,11,0.12)", text: "#f59e0b" },
  "Referral Only":   { bg: "rgba(99,102,241,0.12)", text: "#818cf8" },
};

const CompaniesTab = ({ data }: { data: any }) => {
  const companies: CompanyMatch[] = data.companies || [];

  if (companies.length === 0) {
    return (
      <div className="card p-12 text-center">
        <p className="text-3xl mb-4">🏢</p>
        <p className="section-title mb-2">No company matches yet</p>
        <p className="text-sm" style={{ color: "#64748B" }}>
          Company matching requires GitHub or LeetCode profile data.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header stat */}
      <div className="card p-5 flex items-center gap-4">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: "rgba(99,102,241,0.1)" }}>
          <span className="text-lg">🏢</span>
        </div>
        <div>
          <p className="text-white font-bold">{companies.length} Companies Matched</p>
          <p className="text-xs" style={{ color: "#64748B" }}>Ranked by fit score · Powered by Groq AI</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {companies.map((company, i) => {
          const hiring = HIRING_BADGE[company.hiringStatus] || HIRING_BADGE["Selective"];
          const fitColor =
            company.fitScore >= 80 ? "#10b981" :
            company.fitScore >= 60 ? "#f59e0b" : "#6366f1";

          return (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.07 }}
              className="card flex flex-col relative overflow-hidden"
              style={{ padding: "0" }}
            >
              {/* Fit Score Strip */}
              <div className="h-1 w-full" style={{ backgroundColor: fitColor }} />

              <div className="p-6 flex flex-col flex-1">
                {/* Header */}
                <div className="flex items-start justify-between mb-5">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl flex items-center justify-center font-black text-lg"
                      style={{ backgroundColor: "rgba(255,255,255,0.05)", color: "#F1F5F9", border: "1px solid rgba(255,255,255,0.07)" }}>
                      {company.name.charAt(0)}
                    </div>
                    <div>
                      <h4 className="text-base font-bold text-white leading-tight">{company.name}</h4>
                      <p className="text-xs" style={{ color: "#64748B" }}>{company.role}</p>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <span className="text-2xl font-black" style={{ color: fitColor }}>{company.fitScore}%</span>
                    <p className="text-xs" style={{ color: "#64748B" }}>fit</p>
                  </div>
                </div>

                {/* Fit Bar */}
                <div className="mb-5">
                  <div className="h-1.5 rounded-full" style={{ backgroundColor: "rgba(255,255,255,0.06)" }}>
                    <div className="h-full rounded-full transition-all duration-700"
                      style={{ width: `${company.fitScore}%`, backgroundColor: fitColor }} />
                  </div>
                </div>

                {/* Why Fit */}
                <div className="mb-5 flex-1">
                  <p className="label mb-2">WHY YOU FIT</p>
                  <p className="text-sm leading-relaxed" style={{ color: "#94a3b8" }}>{company.whyFit}</p>
                </div>

                {/* Missing Skills */}
                {company.missingSkills?.length > 0 && (
                  <div className="mb-5">
                    <p className="label mb-2" style={{ color: "#ef4444" }}>SKILL GAPS</p>
                    <div className="flex flex-wrap gap-1.5">
                      {company.missingSkills.map((skill) => (
                        <span key={skill} className="badge"
                          style={{ backgroundColor: "rgba(239,68,68,0.1)", color: "#ef4444" }}>
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Footer */}
                <div className="flex items-center justify-between pt-4" style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}>
                  <span className="text-xs font-bold px-3 py-1 rounded-full"
                    style={{ backgroundColor: hiring.bg, color: hiring.text }}>
                    {company.hiringStatus}
                  </span>
                  <a
                    href={company.applyLink}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors"
                    style={{ backgroundColor: "rgba(99,102,241,0.1)", color: "#818cf8" }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "rgba(99,102,241,0.2)")}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "rgba(99,102,241,0.1)")}
                  >
                    Apply →
                  </a>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};

export default CompaniesTab;
