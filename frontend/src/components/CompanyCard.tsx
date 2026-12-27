import { useState } from 'react';

interface CompanyMatch {
  company: string;
  tier: string;
  fitPercent: number;
  role: string;
  urgency: string;
  salaryRange: { min: number; max: number; currency: string };
  whyGoodFit: string[];
  gapsToFill: string[];
}

interface Props { match: CompanyMatch; index: number }

const URGENCY_META: Record<string, { label: string; cls: string }> = {
  'apply-now':    { label: '🟢 Apply Now',     cls: 'bg-emerald-900/30 text-emerald-400 border-emerald-700' },
  'in-1-month':   { label: '🟡 In 1 Month',    cls: 'bg-yellow-900/30 text-yellow-400  border-yellow-700'  },
  'in-3-months':  { label: '⚪ In 3 Months',   cls: 'bg-gray-800      text-gray-400   border-gray-700'     },
};

const FIT_COLOR = (pct: number) =>
  pct >= 80 ? '#6366f1' : pct >= 60 ? '#3b82f6' : pct >= 40 ? '#f59e0b' : '#ef4444';

function lakh(n: number) {
  return n >= 100 ? `₹${(n / 100).toFixed(0)}Cr` : `₹${n}L`;
}

export default function CompanyCard({ match, index }: Props) {
  const [expanded, setExpanded] = useState(false);
  const urgency = URGENCY_META[match.urgency] || URGENCY_META['in-3-months'];
  const fitColor = FIT_COLOR(match.fitPercent);

  return (
    <div
      className="card hover:border-gray-700 transition-all duration-300 cursor-pointer animate-slide-up"
      style={{ animationDelay: `${index * 50}ms` }}
      onClick={() => setExpanded(e => !e)}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <h3 className="font-bold text-white text-lg leading-tight truncate">{match.company}</h3>
          <div className="flex flex-wrap items-center gap-2 mt-1">
            <span className="badge bg-gray-800 text-gray-300 border border-gray-700">{match.role}</span>
            <span className={`badge border ${urgency.cls}`}>{urgency.label}</span>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1 shrink-0">
          <span className="text-2xl font-black" style={{ color: fitColor }}>{match.fitPercent}%</span>
          <span className="text-xs text-gray-500">fit</span>
        </div>
      </div>

      {/* Fit bar */}
      <div className="mt-3 h-1.5 bg-gray-800 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${match.fitPercent}%`, background: fitColor, boxShadow: `0 0 8px ${fitColor}60` }}
        />
      </div>

      {/* Salary */}
      <div className="mt-3 flex items-center justify-between text-sm">
        <span className="text-gray-500 text-xs uppercase tracking-wider font-medium">Salary Range</span>
        <span className="font-semibold text-white">
          {lakh(match.salaryRange.min)} – {lakh(match.salaryRange.max)} / yr
        </span>
      </div>

      {/* Expanded */}
      {expanded && (
        <div className="mt-4 space-y-4 animate-fade-in border-t border-gray-800 pt-4">
          {match.whyGoodFit?.length > 0 && (
            <div>
              <p className="label text-xs mb-2">Why you're a fit</p>
              <ul className="space-y-1">
                {match.whyGoodFit.map((r, i) => (
                  <li key={i} className="text-sm text-gray-300 flex gap-2"><span className="text-emerald-400">✓</span>{r}</li>
                ))}
              </ul>
            </div>
          )}
          {match.gapsToFill?.length > 0 && (
            <div>
              <p className="label text-xs mb-2">Gaps to fill</p>
              <ul className="space-y-1">
                {match.gapsToFill.map((g, i) => (
                  <li key={i} className="text-sm text-amber-400 flex gap-2"><span>→</span>{g}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <p className="mt-3 text-xs text-gray-600 text-right">{expanded ? '↑ Collapse' : '↓ Expand'}</p>
    </div>
  );
}
