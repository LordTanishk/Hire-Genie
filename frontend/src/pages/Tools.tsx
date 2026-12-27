import { API_URL } from '../api/config';
import { useState, useRef, useEffect } from 'react';
import api from '../api/axiosInstance';

// ── Tool definitions ───────────────────────────────────────────────────────────

const TOOLS = [
  {
    id: 'jd-rewriter',
    icon: '📝',
    title: 'JD Rewriter',
    description: 'Rewrite your resume bullets to match any job description.',
    fields: [
      { key: 'resumeText',     label: 'Your Resume Text',    type: 'textarea', placeholder: 'Paste your resume content here…' },
      { key: 'jobDescription', label: 'Job Description',     type: 'textarea', placeholder: 'Paste the JD here…' },
    ],
  },
  {
    id: 'cold-email',
    icon: '📧',
    title: 'Cold Email Generator',
    description: 'Write a high-conversion cold email to any recruiter.',
    fields: [
      { key: 'candidateName',  label: 'Your Name',           type: 'text',     placeholder: 'Soumya Sharma' },
      { key: 'targetCompany',  label: 'Target Company',      type: 'text',     placeholder: 'Razorpay' },
      { key: 'targetRole',     label: 'Target Role',         type: 'text',     placeholder: 'SDE-2 Backend' },
      { key: 'score',          label: 'Your HireGenie Score', type: 'number',  placeholder: '78' },
      { key: 'topStrengths',   label: 'Top 2 Strengths (comma-separated)', type: 'text', placeholder: 'Solid Node.js projects, 200+ LeetCode' },
    ],
  },
  {
    id: 'projects',
    icon: '🚀',
    title: 'Weekend Project Ideas',
    description: 'Get 3 project ideas tailored to your weak areas and target company.',
    fields: [
      { key: 'targetCompany',  label: 'Target Company',      type: 'text',     placeholder: 'Zepto' },
      { key: 'techStack',      label: 'Your Tech Stack (comma-separated)', type: 'text', placeholder: 'React, Node.js, MongoDB' },
      { key: 'weakAreas',      label: 'Weak Areas (comma-separated)',      type: 'text', placeholder: 'System design, CI/CD' },
    ],
  },
  {
    id: 'mock-interview',
    icon: '🎤',
    title: 'Mock Interview',
    description: 'Live streaming technical interview with an AI SDE-3.',
    fields: [
      { key: 'company',        label: 'Target Company',      type: 'text',     placeholder: 'Google' },
      { key: 'role',           label: 'Role',                type: 'text',     placeholder: 'SDE-2' },
      { key: 'weakTopics',     label: 'Weak Topics (comma-separated)',     type: 'text', placeholder: 'Graphs, Dynamic Programming' },
    ],
  },
  {
    id: 'offer-negotiate',
    icon: '💰',
    title: 'Offer Negotiation',
    description: 'Parse your offer letter and get a counter-email to increase it 15-20%.',
    fields: [
      { key: 'offerText',      label: 'Paste Offer Letter',  type: 'textarea', placeholder: 'Paste the full offer letter text…' },
      { key: 'company',        label: 'Company',             type: 'text',     placeholder: 'Swiggy' },
      { key: 'role',           label: 'Role',                type: 'text',     placeholder: 'SDE-2' },
      { key: 'score',          label: 'Your HireGenie Score', type: 'number',  placeholder: '82' },
    ],
  },
  {
    id: 'skill-gap',
    icon: '📊',
    title: 'Skill Gap Report',
    description: 'Get a brutally honest gap report for a specific company.',
    fields: [
      { key: 'analysisId',     label: 'Analysis ID',         type: 'text',     placeholder: 'From your dashboard URL or API' },
      { key: 'targetCompany',  label: 'Target Company',      type: 'text',     placeholder: 'PhonePe' },
    ],
  },
] as const;

// ── Renderers ─────────────────────────────────────────────────────────────────

function renderOutput(id: string, result: any): React.ReactNode {
  if (!result) return null;

  if (id === 'cold-email') {
    return (
      <div className="space-y-3">
        <div>
          <p className="label text-xs mb-1">Subject</p>
          <p className="text-white font-semibold">{result.subject}</p>
        </div>
        <div>
          <p className="label text-xs mb-1">Body</p>
          <p className="text-gray-300 text-sm whitespace-pre-wrap">{result.body}</p>
        </div>
      </div>
    );
  }

  if (id === 'offer-negotiate') {
    const { parsedOffer, counterEmail, suggestedAsk } = result;
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="card p-3"><p className="label text-xs">Base Salary</p><p className="text-white font-bold">₹{parsedOffer?.baseSalary}L</p></div>
          <div className="card p-3"><p className="label text-xs">Variable</p><p className="text-white font-bold">₹{parsedOffer?.variablePay}L</p></div>
          <div className="card p-3"><p className="label text-xs">Suggested Ask</p><p className="text-emerald-400 font-bold">₹{suggestedAsk?.base}L</p></div>
          <div className="card p-3"><p className="label text-xs">ESOP</p><p className="text-white font-bold">{parsedOffer?.esopShares?.toLocaleString()}</p></div>
        </div>
        <div>
          <p className="label text-xs mb-1">Rationale</p>
          <p className="text-brand-400 text-sm">{suggestedAsk?.rationale}</p>
        </div>
        <div>
          <p className="label text-xs mb-1">Counter Email Subject</p>
          <p className="text-white font-semibold text-sm">{counterEmail?.subject}</p>
        </div>
        <div>
          <p className="label text-xs mb-1">Counter Email Body</p>
          <p className="text-gray-300 text-sm whitespace-pre-wrap">{counterEmail?.body}</p>
        </div>
      </div>
    );
  }

  if (id === 'jd-rewriter') {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <p className="label text-xs">Match Score</p>
          <span className="text-2xl font-black text-brand-400">{result.matchScore}%</span>
        </div>
        {result.keywordGaps?.length > 0 && (
          <div>
            <p className="label text-xs mb-2">Keyword Gaps</p>
            <div className="flex flex-wrap gap-2">
              {result.keywordGaps.map((k: string) => (
                <span key={k} className="badge bg-red-900/30 text-red-400 border border-red-800 text-xs">{k}</span>
              ))}
            </div>
          </div>
        )}
        {result.rewrittenSections?.map((s: any) => (
          <div key={s.sectionName} className="space-y-2">
            <p className="label text-xs">{s.sectionName}</p>
            <ul className="space-y-1.5">
              {s.bullets?.map((b: string, i: number) => (
                <li key={i} className="text-sm text-gray-300 flex gap-2"><span className="text-brand-400">•</span>{b}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    );
  }

  if (id === 'projects') {
    const projects = Array.isArray(result) ? result : [];
    return (
      <div className="space-y-4">
        {projects.map((p: any, i: number) => (
          <div key={i} className="card-glass space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-white">{p.title}</h4>
              <span className="text-xs text-gray-400">{p.estimatedDays}d</span>
            </div>
            <p className="text-gray-400 text-sm">{p.oneLiner}</p>
            <div className="flex flex-wrap gap-1">
              {p.techStack?.map((t: string) => <span key={t} className="badge bg-gray-800 border border-gray-700 text-xs">{t}</span>)}
            </div>
            <ul className="mt-2 space-y-1">
              {p.keyFeatures?.map((f: string, j: number) => (
                <li key={j} className="text-xs text-gray-400 flex gap-2"><span>•</span>{f}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    );
  }

  if (id === 'skill-gap') {
    const gaps = Array.isArray(result) ? result : [];
    return (
      <div className="space-y-4">
        {gaps.map((g: any, i: number) => (
          <div key={i} className="card-glass space-y-2">
            <div className="flex items-center gap-3">
              <span className={`badge border text-xs ${
                g.severity === 'critical' ? 'bg-red-900/30 text-red-400 border-red-700' :
                g.severity === 'major'   ? 'bg-yellow-900/30 text-yellow-400 border-yellow-700' :
                'bg-gray-800 text-gray-400 border-gray-700'
              }`}>{g.severity}</span>
              <h4 className="font-semibold text-white text-sm">{g.whatsMissing}</h4>
            </div>
            <p className="text-gray-400 text-xs">{g.whyItMattersForThisCompany}</p>
            <p className="text-brand-400 text-xs">→ {g.exactlyHowToFill}</p>
            <p className="text-gray-500 text-xs">⏱ {g.timeEstimateWeeks} weeks</p>
          </div>
        ))}
      </div>
    );
  }

  return <pre className="text-xs text-gray-400 overflow-auto max-h-96">{JSON.stringify(result, null, 2)}</pre>;
}

// ── Tool Panel ─────────────────────────────────────────────────────────────────

function ToolPanel({ tool }: { tool: typeof TOOLS[number] }) {
  const [values,   setValues]   = useState<Record<string, string>>({});
  const [loading,  setLoading]  = useState(false);
  const [result,   setResult]   = useState<any>(null);
  const [error,    setError]    = useState<string | null>(null);
  const [stream,   setStream]   = useState('');
  const streamRef = useRef<EventSource | null>(null);

  const isMock = tool.id === 'mock-interview';

  const run = async () => {
    setError(null); setResult(null); setStream('');
    setLoading(true);

    try {
      if (isMock) {
        if (streamRef.current) { streamRef.current.close(); }
        const token = localStorage.getItem('token') || '';
        const params = new URLSearchParams({
          company:    values.company    || '',
          role:       values.role       || '',
          weakTopics: values.weakTopics || '',
          token,
        });
        const es = new EventSource(
          `${API_URL}/api/tools/mock-interview?${params}`
        );
        streamRef.current = es;

        es.onmessage = (e) => {
          if (e.data === '[DONE]') { es.close(); setLoading(false); return; }
          try {
            const p = JSON.parse(e.data);
            if (p.delta) setStream(prev => prev + p.delta);
            if (p.error) { setError(p.error); es.close(); setLoading(false); }
          } catch { /* skip */ }
        };
        es.onerror = () => { es.close(); setLoading(false); };

      } else {
        const payload: any = { ...values };
        // Transform comma-separated fields into arrays
        if (payload.techStack)   payload.techStack   = payload.techStack.split(',').map((s: string) => s.trim());
        if (payload.weakAreas)   payload.weakAreas   = payload.weakAreas.split(',').map((s: string) => s.trim());
        if (payload.topStrengths) payload.topStrengths = payload.topStrengths.split(',').map((s: string) => s.trim());
        if (payload.score)       payload.score = Number(payload.score);

        const { data } = await api.post(`/api/tools/${tool.id}`, payload);
        setResult(data);
        setLoading(false);
      }
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Request failed');
      setLoading(false);
    }
  };

  // Cleanup stream on unmount
  useEffect(() => () => { streamRef.current?.close(); }, []);

  return (
    <div className="card space-y-5">
      <div className="space-y-4">
        {tool.fields.map((f) => (
          <div key={f.key}>
            <label className="label text-xs block mb-1">{f.label}</label>
            {f.type === 'textarea' ? (
              <textarea
                className="input text-sm resize-none"
                rows={4}
                placeholder={f.placeholder}
                value={values[f.key] || ''}
                onChange={e => setValues(v => ({ ...v, [f.key]: e.target.value }))}
              />
            ) : (
              <input
                className="input text-sm"
                type={f.type}
                placeholder={f.placeholder}
                value={values[f.key] || ''}
                onChange={e => setValues(v => ({ ...v, [f.key]: e.target.value }))}
              />
            )}
          </div>
        ))}
      </div>

      <button onClick={run} disabled={loading} className="btn-primary w-full">
        {loading ? (
          <span className="flex items-center justify-center gap-2">
            <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            {isMock ? 'Interviewing…' : 'Generating…'}
          </span>
        ) : 'Run →'}
      </button>

      {error && <p className="text-red-400 text-sm">❌ {error}</p>}

      {/* Streaming output */}
      {stream && (
        <div className="card-glass">
          <p className="label text-xs mb-2">🎤 Interviewer</p>
          <p className="text-gray-300 text-sm whitespace-pre-wrap">{stream}</p>
        </div>
      )}

      {/* Parsed output */}
      {result && (
        <div className="card-glass space-y-3">
          <p className="label text-xs">Result</p>
          {renderOutput(tool.id, result)}
        </div>
      )}
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function Tools() {
  const [activeTool, setActiveTool] = useState<string | null>(null);
  const active = TOOLS.find(t => t.id === activeTool);

  return (
    <div className="min-h-screen max-w-5xl mx-auto px-4 py-12 space-y-10 animate-fade-in">
      <div className="space-y-2">
        <p className="label">Career Toolkit</p>
        <h1 className="text-4xl font-black text-gradient">AI Tools</h1>
        <p className="text-gray-400">Six AI-powered tools to accelerate your job search.</p>
      </div>

      {/* Tool grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {TOOLS.map(t => (
          <button
            key={t.id}
            onClick={() => setActiveTool(activeTool === t.id ? null : t.id)}
            className={`card text-left space-y-2 transition-all duration-200 hover:border-gray-600 active:scale-[0.98] ${
              activeTool === t.id ? 'border-brand-600 glow-brand' : ''
            }`}
          >
            <div className="text-3xl">{t.icon}</div>
            <h3 className="font-bold text-white">{t.title}</h3>
            <p className="text-gray-400 text-sm">{t.description}</p>
          </button>
        ))}
      </div>

      {/* Inline panel */}
      {active && (
        <div className="space-y-4 animate-slide-up">
          <div className="flex items-center gap-3">
            <span className="text-2xl">{active.icon}</span>
            <h2 className="section-title">{active.title}</h2>
            <button onClick={() => setActiveTool(null)} className="ml-auto text-gray-500 hover:text-gray-300 text-sm">✕ Close</button>
          </div>
          <ToolPanel tool={active} />
        </div>
      )}
    </div>
  );
}
