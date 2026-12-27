import { useEffect, useRef, useState } from 'react';

interface Props {
  score: number;
  label: string;
  size: 'lg' | 'sm';
}

const COLORS = (score: number) => {
  if (score >= 85) return '#6366f1';
  if (score >= 70) return '#3b82f6';
  if (score >= 55) return '#eab308';
  if (score >= 40) return '#f59e0b';
  return '#ef4444';
};

export default function ScoreRing({ score, label, size }: Props) {
  const [animScore, setAnimScore] = useState(0);
  const rafRef = useRef<number>(0);

  const radius = size === 'lg' ? 60 : 36;
  const dim    = size === 'lg' ? 140 : 84;
  const stroke = size === 'lg' ? 10 : 7;
  const circumference = 2 * Math.PI * radius;

  useEffect(() => {
    const start     = performance.now();
    const duration  = 1200;
    const target    = Math.min(Math.max(score, 0), 100);

    const animate = (now: number) => {
      const elapsed  = now - start;
      const progress = Math.min(elapsed / duration, 1);
      // Ease-out cubic
      const eased    = 1 - Math.pow(1 - progress, 3);
      setAnimScore(Math.round(eased * target));
      if (progress < 1) rafRef.current = requestAnimationFrame(animate);
    };
    rafRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafRef.current);
  }, [score]);

  const offset = circumference - (animScore / 100) * circumference;
  const color  = COLORS(animScore);
  const cx     = dim / 2;
  const cy     = dim / 2;

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative" style={{ width: dim, height: dim }}>
        <svg width={dim} height={dim} className="rotate-[-90deg]">
          {/* Track */}
          <circle
            cx={cx} cy={cy} r={radius}
            fill="none" stroke="rgba(255,255,255,0.06)"
            strokeWidth={stroke}
          />
          {/* Progress */}
          <circle
            cx={cx} cy={cy} r={radius}
            fill="none" stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{ transition: 'stroke-dashoffset 50ms linear', filter: `drop-shadow(0 0 6px ${color}80)` }}
          />
        </svg>
        {/* Score label in center */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span
            className="font-black tabular-nums"
            style={{ fontSize: size === 'lg' ? 28 : 16, color }}
          >
            {animScore}
          </span>
        </div>
      </div>
      <span className={`font-medium text-center ${size === 'lg' ? 'text-sm text-gray-300' : 'text-xs text-gray-400'}`}>
        {label}
      </span>
    </div>
  );
}
