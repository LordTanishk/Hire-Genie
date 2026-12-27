
interface RoadmapTimelineProps {
  roadmap: {
    week1_4: string[];
    week5_8: string[];
    week9_12: string[];
  };
}

const RoadmapTimeline: React.FC<RoadmapTimelineProps> = ({ roadmap }) => {
  if (!roadmap) return null;

  const phases = [
    { title: 'Phase 1: Foundation (Weeks 1-4)', items: roadmap.week1_4, color: 'brand' },
    { title: 'Phase 2: Advanced Concepts (Weeks 5-8)', items: roadmap.week5_8, color: 'purple' },
    { title: 'Phase 3: Career Optimization (Weeks 9-12)', items: roadmap.week9_12, color: 'emerald' },
  ];

  return (
    <div className="relative space-y-12 before:absolute before:left-3 sm:before:left-1/2 before:top-4 before:bottom-4 before:w-0.5 before:bg-gray-800 before:hidden sm:before:block">
      {phases.map((phase, idx) => (
        <div key={idx} className={`relative flex flex-col sm:flex-row items-center gap-8 ${idx % 2 === 0 ? 'sm:flex-row-reverse' : ''}`}>
          
          {/* Dot */}
          <div className="absolute left-3 sm:left-1/2 top-4 sm:top-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-gray-950 border-4 border-gray-700 z-10 hidden sm:block" />
          
          {/* Card */}
          <div className="w-full sm:w-[45%]">
            <div className={`card-glass p-6 border-${phase.color}-500/20 hover:border-${phase.color}-500/40 transition-all group`}>
              <h3 className={`text-lg font-black mb-4 flex items-center gap-2 text-${phase.color}-400`}>
                <span className="opacity-50 text-sm">#0{idx + 1}</span>
                {phase.title}
              </h3>
              <ul className="space-y-3">
                {phase.items?.map((item, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm text-gray-300 group-hover:text-white transition-colors">
                    <span className={`w-1.5 h-1.5 rounded-full bg-${phase.color}-500/40 mt-1.5 shrink-0`} />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          
          {/* Spacer */}
          <div className="hidden sm:block sm:w-[45%]" />
        </div>
      ))}
    </div>
  );
};

export default RoadmapTimeline;
