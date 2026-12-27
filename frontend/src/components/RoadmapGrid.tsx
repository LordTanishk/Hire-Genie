import { useState, useEffect } from 'react';

interface RoadmapTask {
  task: string;
  why: string;
  platform: 'github' | 'linkedin' | 'leetcode' | 'general';
  estimatedHours: number;
  linkedToCompany?: string | null;
}

interface RoadmapPeriod {
  milestone: string;
  tasks: RoadmapTask[];
}

interface Props {
  roadmap: { days30: RoadmapPeriod; days60: RoadmapPeriod; days90: RoadmapPeriod };
}

const PLATFORM_BADGE: Record<string, string> = {
  github:   'bg-gray-700 text-gray-200',
  linkedin: 'bg-blue-900 text-blue-300',
  leetcode: 'bg-orange-900 text-orange-300',
  general:  'bg-purple-900 text-purple-300',
};

const TABS = [
  { key: 'days30', label: '30 Days' },
  { key: 'days60', label: '60 Days' },
  { key: 'days90', label: '90 Days' },
];

const LS_KEY = (task: string) => `hg_task_${btoa(task).slice(0, 20)}`;

export default function RoadmapGrid({ roadmap }: Props) {
  const [active, setActive] = useState('days30');
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  // Load from localStorage
  useEffect(() => {
    const stored: Record<string, boolean> = {};
    for (const p of ['days30','days60','days90'] as const) {
      const period = roadmap[p];
      if (!period?.tasks) continue;
      for (const task of period.tasks) {
        const key = LS_KEY(task.task);
        stored[key] = localStorage.getItem(key) === 'true';
      }
    }
    setChecked(stored);
  }, [roadmap]);

  const toggle = (task: string) => {
    const key = LS_KEY(task);
    const next = !checked[key];
    localStorage.setItem(key, String(next));
    setChecked(prev => ({ ...prev, [key]: next }));
  };

  const period = roadmap[active as keyof typeof roadmap] as RoadmapPeriod;
  if (!period) return null;

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="flex gap-2 p-1 bg-gray-900 rounded-xl border border-gray-800 w-fit">
        {TABS.map(t => (
          <button
            key={t.key}
            onClick={() => setActive(t.key)}
            className={`px-5 py-2 rounded-lg text-sm font-semibold transition-all duration-200 ${
              active === t.key
                ? 'bg-brand-600 text-white shadow-lg shadow-brand-600/20'
                : 'text-gray-400 hover:text-gray-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Milestone */}
      <div className="card-glass">
        <p className="label text-xs mb-1">Milestone</p>
        <p className="text-white font-semibold">{period.milestone}</p>
      </div>

      {/* Task list */}
      <div className="space-y-3">
        {(period.tasks || []).map((task, i) => {
          const key     = LS_KEY(task.task);
          const isDone  = checked[key];

          return (
            <div
              key={i}
              className={`card group cursor-pointer transition-all duration-200 hover:border-gray-700 ${isDone ? 'opacity-50' : ''}`}
              onClick={() => toggle(task.task)}
            >
              <div className="flex items-start gap-3">
                <div className={`mt-0.5 w-5 h-5 rounded border-2 flex-shrink-0 flex items-center justify-center transition-all ${
                  isDone ? 'bg-emerald-600 border-emerald-600' : 'border-gray-600 group-hover:border-brand-500'
                }`}>
                  {isDone && <span className="text-white text-xs">✓</span>}
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`font-medium text-sm ${isDone ? 'line-through text-gray-500' : 'text-white'}`}>
                    {task.task}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">{task.why}</p>

                  <div className="flex flex-wrap items-center gap-2 mt-2">
                    <span className={`badge ${PLATFORM_BADGE[task.platform] || PLATFORM_BADGE.general} text-xs`}>
                      {task.platform}
                    </span>
                    <span className="text-xs text-gray-600">~{task.estimatedHours}h</span>
                    {task.linkedToCompany && (
                      <span className="text-xs text-brand-400">→ {task.linkedToCompany}</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
