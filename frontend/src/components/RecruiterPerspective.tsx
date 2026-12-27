import { 
  CheckCircle, 
  AlertTriangle, 
  Brain, 
  Target, 
  Zap, 
  Search, 
  ShieldCheck, 
  TrendingDown,
  LineChart
} from 'lucide-react';
import { SectionCard, Badge, ScoreRing } from './UI';

interface RecruiterPerspectiveProps {
  intelligence: any;
}

const RecruiterPerspective: React.FC<RecruiterPerspectiveProps> = ({ intelligence }) => {
  if (!intelligence) return null;

  const {
    masterScore,
    readiness,
    seniority,
    skillDepth,
    gaps,
    strengths,
    weaknesses,
    scoreBreakdown
  } = intelligence;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* ── Header Strategy ─────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card rounded-2xl p-6 border border-emerald-500/20 bg-emerald-500/5 col-span-1 lg:col-span-2">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[10px] uppercase font-bold text-emerald-500 tracking-widest mb-1">Intelligence Verdict</p>
              <h2 className="text-3xl font-black text-white tracking-tighter mb-2">{readiness}</h2>
              <div className="flex flex-wrap gap-2">
                <Badge variant="emerald" size="md">
                  <ShieldCheck className="w-3 h-3 mr-1" />
                  {seniority} Level
                </Badge>
                <Badge variant="blue" size="md">
                  {masterScore.total}% Match
                </Badge>
              </div>
            </div>
            <ScoreRing score={masterScore.total} size={90} strokeWidth={6} label="SCORE" />
          </div>
        </div>

        <SectionCard title="Score Breakdown" icon={<LineChart className="w-4 h-4" />} className="lg:col-span-1">
          <div className="space-y-3">
            {Object.entries(scoreBreakdown as Record<string, any>).map(([key, data]) => (
              <div key={key} className="space-y-1">
                <div className="flex justify-between text-[10px] uppercase font-bold">
                  <span className="text-gray-500">{key}</span>
                  <span className="text-white">{data.score}/{data.max}</span>
                </div>
                <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-emerald-500 rounded-full transition-all duration-1000 ease-out"
                    style={{ width: `${(data.score / data.max) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard title="Key Strengths" icon={<Zap className="w-4 h-4 text-amber-400" />} className="lg:col-span-1">
          <div className="space-y-2">
            {strengths.map((s: string, i: number) => (
              <div key={i} className="flex items-center gap-2 text-xs text-gray-300">
                <CheckCircle className="w-3 h-3 text-emerald-500" />
                {s}
              </div>
            ))}
          </div>
        </SectionCard>
      </div>

      {/* ── Main Perspective Content ───────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: Skill Realness */}
        <div className="lg:col-span-1 space-y-6">
          <SectionCard 
            title="Technical Depth" 
            subtitle="Verified via GitHub & Analysis"
            icon={<Brain className="w-5 h-5 text-purple-400" />}
          >
            <div className="space-y-5">
              <div>
                <p className="text-[10px] uppercase font-bold text-gray-500 mb-2 tracking-widest">Industry Proven</p>
                <div className="flex flex-wrap gap-2">
                  {skillDepth.proven.length > 0 ? (
                    skillDepth.proven.map((s: string, i: number) => (
                      <Badge key={i} variant="emerald">{s}</Badge>
                    ))
                  ) : (
                    <span className="text-xs text-gray-500 italic">No proven skills detected</span>
                  )}
                </div>
              </div>
              <div>
                <p className="text-[10px] uppercase font-bold text-gray-500 mb-2 tracking-widest">Intermediate / Dabbled</p>
                <div className="flex flex-wrap gap-2">
                  {skillDepth.intermediate.map((s: string, i: number) => (
                    <Badge key={i} variant="blue">{s}</Badge>
                  ))}
                </div>
              </div>
            </div>
          </SectionCard>

          <SectionCard 
            title="Intelligence Flags" 
            icon={<Search className="w-5 h-5 text-amber-400" />}
          >
            <div className="space-y-4">
              <div className="p-3 rounded-xl bg-emerald-500/5 border border-emerald-500/10">
                <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold mb-2">
                  <CheckCircle className="w-3 h-3" />
                  Green Flags
                </div>
                <div className="space-y-2">
                  {strengths.slice(0, 3).map((s: string, i: number) => (
                    <p key={i} className="text-[11px] text-gray-400 leading-relaxed">• {s}</p>
                  ))}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-orange-500/5 border border-orange-500/10">
                <div className="flex items-center gap-2 text-orange-400 text-xs font-bold mb-2">
                  <AlertTriangle className="w-3 h-3" />
                  Risk Areas
                </div>
                <div className="space-y-2">
                  {weaknesses.slice(0, 3).map((w: string, i: number) => (
                    <p key={i} className="text-[11px] text-gray-400 leading-relaxed">• {w}</p>
                  ))}
                </div>
              </div>
            </div>
          </SectionCard>
        </div>

        {/* Right Column: The Recruiting Edge */}
        <div className="lg:col-span-2 space-y-6">
          <SectionCard 
            title="The Critical Gaps" 
            subtitle="What's missing for this role"
            icon={<Target className="w-5 h-5 text-rose-500" />}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-3">
                <p className="text-[10px] uppercase font-bold text-gray-500 tracking-widest">Technical Gaps</p>
                <div className="space-y-2">
                  {gaps.technical.slice(0, 5).map((g: any, i: number) => (
                    <div key={i} className="flex items-start gap-2 p-2 rounded-lg bg-white/5 border border-white/5 group hover:border-rose-500/30 transition-all">
                      <TrendingDown className="w-3 h-3 text-rose-500 mt-1 shrink-0" />
                      <div>
                        <p className="text-xs font-bold text-white group-hover:text-rose-400 transition-colors">{g.skill}</p>
                        <p className="text-[10px] text-gray-500 mt-0.5 line-clamp-1">{g.action}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="space-y-3">
                <p className="text-[10px] uppercase font-bold text-gray-500 tracking-widest">Proof of Competence Gaps</p>
                <div className="space-y-2">
                  {gaps.proof.slice(0, 4).map((g: any, i: number) => (
                    <div key={i} className="flex items-start gap-2 p-2 rounded-lg bg-white/5 border border-white/5 group hover:border-amber-500/30 transition-all">
                      <ShieldCheck className="w-3 h-3 text-amber-500 mt-1 shrink-0 opacity-40" />
                      <div>
                        <p className="text-xs font-bold text-white group-hover:text-amber-400 transition-colors">{g.gap}</p>
                        <p className="text-[10px] text-gray-500 mt-0.5 line-clamp-1">{g.action}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </SectionCard>

          <div className="p-8 rounded-2xl glass-card border border-emerald-500/20 text-center relative overflow-hidden group">
            {/* Background Glow */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-emerald-500/10 blur-[100px] pointer-events-none" />
            
            <h3 className="text-2xl font-black text-white mb-2 relative z-10">Recruiter Verdict</h3>
            <p className="text-gray-400 text-sm max-w-md mx-auto mb-6 relative z-10">
              {masterScore.total > 70 
                ? "This candidate demonstrates significant technical depth and verified proof of work. Prioritize for technical interview." 
                : masterScore.total > 40
                ? "Solid foundation but lacks verified high-complexity projects. Recommend for initial screening call to assess potential."
                : "Candidate profile lacks sufficient proof of work or core technical requirements for the target role."}
            </p>
            <div className="inline-flex items-center gap-4 relative z-10">
              <button className="px-6 py-2 rounded-xl bg-emerald-500 text-black font-bold text-sm hover:scale-105 active:scale-95 transition-all shadow-[0_0_20px_rgba(16,185,129,0.3)]">
                Move to Interview
              </button>
              <button className="px-6 py-2 rounded-xl bg-white/5 border border-white/10 text-white font-bold text-sm hover:bg-white/10 transition-all">
                Add to Watchlist
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RecruiterPerspective;
