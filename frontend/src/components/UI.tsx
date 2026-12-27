
interface SectionCardProps {
  title: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  subtitle?: string;
}

export const SectionCard: React.FC<SectionCardProps> = ({ title, icon, children, className = "", subtitle }) => (
  <div className={`glass-card rounded-2xl p-6 border border-white/10 hover:border-emerald-500/30 transition-all duration-300 group ${className}`}>
    <div className="flex items-center justify-between mb-5">
      <div>
        <h3 className="text-lg font-bold text-white flex items-center gap-2 group-hover:text-emerald-400 transition-colors">
          {icon}
          {title}
        </h3>
        {subtitle && <p className="text-xs text-gray-400 mt-1">{subtitle}</p>}
      </div>
    </div>
    {children}
  </div>
);

interface BulletListProps {
  items: string[];
  type?: 'positive' | 'negative' | 'neutral';
  icon?: React.ReactNode;
}

export const BulletList: React.FC<BulletListProps> = ({ items, type = 'neutral' }) => (
  <ul className="space-y-3">
    {items.map((item, i) => (
      <li key={i} className="flex items-start gap-3 text-sm group/item animate-slide-up" style={{ animationDelay: `${i * 100}ms` }}>
        <span className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 group-hover/item:scale-150 transition-transform ${type === 'positive' ? 'bg-emerald-500' :
            type === 'negative' ? 'bg-rose-500' :
              'bg-blue-500'
          }`} />
        <span className="text-gray-300 leading-relaxed group-hover/item:text-white transition-colors">
          {item}
        </span>
      </li>
    ))}
  </ul>
);

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'emerald' | 'rose' | 'amber' | 'blue' | 'purple' | 'slate';
  size?: 'xs' | 'sm' | 'md';
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({ children, variant = 'slate', size = 'sm', className = "" }) => {
  const variants = {
    emerald: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    rose: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
    amber: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    blue: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
    purple: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
    slate: 'bg-slate-500/10 text-slate-400 border-slate-500/20',
  };

  const sizes = {
    xs: 'px-1.5 py-0.5 text-[10px]',
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-3 py-1 text-sm',
  };

  return (
    <span className={`inline-flex items-center font-medium border rounded-full ${variants[variant]} ${sizes[size]} ${className}`}>
      {children}
    </span>
  );
};

interface ScoreRingProps {
  score: number;
  max?: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  colorClass?: string;
}

export const ScoreRing: React.FC<ScoreRingProps> = ({
  score,
  max = 100,
  size = 120,
  strokeWidth = 8,
  label,
  colorClass = "text-emerald-500"
}) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (score / max) * circumference;

  return (
    <div className="relative flex flex-col items-center justify-center animate-fade-in" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="transform -rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          fill="transparent"
          className="text-white/5"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          fill="transparent"
          strokeDasharray={circumference}
          style={{
            strokeDashoffset: offset,
            transition: 'stroke-dashoffset 1s ease-out'
          }}
          className={`${colorClass} drop-shadow-[0_0_8px_rgba(16,185,129,0.3)]`}
          strokeLinecap="round"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-black text-white tracking-tighter">{score}</span>
        {label && <span className="text-[10px] uppercase font-bold text-gray-500 tracking-widest">{label}</span>}
      </div>
    </div>
  );
};

interface MetricBoxProps {
  label: string;
  value: string | number;
  icon?: React.ReactNode;
  trend?: {
    value: string;
    isPositive: boolean;
  };
}

export const MetricBox: React.FC<MetricBoxProps> = ({ label, value, icon, trend }) => (
  <div className="glass-card rounded-xl p-4 border border-white/5 hover:border-white/10 transition-colors">
    <div className="flex items-center justify-between mb-2">
      <span className="text-[11px] font-bold text-gray-500 uppercase tracking-widest">{label}</span>
      <span className="text-gray-400">{icon}</span>
    </div>
    <div className="flex items-baseline justify-between">
      <div className="text-xl font-bold text-white">{value}</div>
      {trend && (
        <span className={`text-[10px] font-bold ${trend.isPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
          {trend.value}
        </span>
      )}
    </div>
  </div>
);

export const LoadingSpinner: React.FC<{ size?: string; label?: string }> = ({ size = "w-8 h-8", label }) => (
  <div className="flex flex-col items-center justify-center py-12 animate-fade-in">
    <div className={`${size} border-2 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin mb-4`} />
    {label && <p className="text-sm text-gray-400 font-medium animate-pulse-subtle">{label}</p>}
  </div>
);
