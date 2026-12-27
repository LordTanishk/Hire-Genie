import { motion } from 'framer-motion';
import { Link } from "react-router-dom";

const Landing = () => {
  return (
    <div className="min-h-screen bg-gray-950 text-white selection:bg-brand-500/30 overflow-hidden">
      {/* Navbar */}
      <nav className="fixed top-0 w-full z-50 border-b border-white/5 bg-gray-950/50 backdrop-blur-xl px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-brand-500 rounded-xl flex items-center justify-center font-black text-white glow-brand">HG</div>
          <span className="text-xl font-bold tracking-tight">HireGenie</span>
        </div>
        <div className="flex items-center gap-4">
          <Link to="/login" className="text-sm font-medium text-gray-400 hover:text-white transition-colors">Login</Link>
          <Link to="/signup" className="btn-primary py-2 px-6 text-sm">Get Started</Link>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 px-6">
        <div className="absolute top-0 -left-20 w-96 h-96 bg-brand-600/10 rounded-full blur-[150px]" />
        <div className="absolute top-40 -right-20 w-80 h-80 bg-purple-600/10 rounded-full blur-[150px]" />

        <div className="max-w-5xl mx-auto text-center space-y-8 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-block"
          >
            <span className="px-4 py-1.5 rounded-full bg-brand-500/10 border border-brand-500/20 text-brand-400 text-xs font-black uppercase tracking-widest">
              The Production-Grade Career Intelligence Engine
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-6xl md:text-8xl font-black tracking-tight leading-[1.05]"
          >
            Stop Applying. <br />
            Start <span className="text-gradient">Winning.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-gray-400 text-lg md:text-xl max-w-2xl mx-auto leading-relaxed"
          >
            HireGenie scours your GitHub, LeetCode, and LinkedIn to build a 360° AI-verified profile that recruiters can't ignore.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-6"
          >
            <Link to="/signup" className="btn-primary px-10 py-4 text-lg w-full sm:w-auto shadow-2xl shadow-brand-600/20">
              Build My Scorecard
            </Link>
            <a href="#features" className="btn-secondary px-10 py-4 text-lg w-full sm:w-auto">
              How it Works
            </a>
          </motion.div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-20 border-y border-white/5 bg-white/[0.02]">
        <div className="max-w-6xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-8">
           <div className="text-center">
              <p className="text-4xl font-black text-white mb-2">12M+</p>
              <p className="text-xs text-gray-500 font-bold uppercase tracking-widest">Profiles Scored</p>
           </div>
           <div className="text-center">
              <p className="text-4xl font-black text-brand-400 mb-2">98%</p>
              <p className="text-xs text-gray-500 font-bold uppercase tracking-widest">Match Accuracy</p>
           </div>
           <div className="text-center">
              <p className="text-4xl font-black text-white mb-2">500+</p>
              <p className="text-xs text-gray-500 font-bold uppercase tracking-widest">Hiring Partners</p>
           </div>
           <div className="text-center">
              <p className="text-4xl font-black text-purple-400 mb-2">Top 1%</p>
              <p className="text-xs text-gray-500 font-bold uppercase tracking-widest">Talent Insight</p>
           </div>
        </div>
      </section>

      {/* Feature Preview (Dashboard Mockup Style) */}
      <section className="py-32 px-6" id="features">
        <div className="max-w-6xl mx-auto">
           <div className="text-center mb-20">
              <h2 className="text-4xl font-extrabold mb-4">Total Profile <span className="text-gradient">Intelligence</span></h2>
              <p className="text-gray-400">Everything you need to bypass human gatekeepers.</p>
           </div>
           
           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              <div className="card-glass p-8 hover:bg-white/5 transition-all cursor-default group">
                 <div className="w-12 h-12 bg-brand-500/10 rounded-xl flex items-center justify-center text-2xl mb-6 group-hover:scale-110 transition-transform">⚔️</div>
                 <h4 className="text-xl font-bold mb-4">Skill Gap Analysis</h4>
                 <p className="text-gray-500 text-sm leading-relaxed">Ruthlessly identifying what's stopping you from reaching a $200k+ salary.</p>
              </div>
              <div className="card-glass p-8 hover:bg-white/5 transition-all cursor-default group">
                 <div className="w-12 h-12 bg-emerald-500/10 rounded-xl flex items-center justify-center text-2xl mb-6 group-hover:scale-110 transition-transform">🛠️</div>
                 <h4 className="text-xl font-bold mb-4">Action Roadmap</h4>
                 <p className="text-gray-500 text-sm leading-relaxed">A 12-week objective-driven plan with curated resources and project builds.</p>
              </div>
              <div className="card-glass p-8 hover:bg-white/5 transition-all cursor-default group">
                 <div className="w-12 h-12 bg-purple-500/10 rounded-xl flex items-center justify-center text-2xl mb-6 group-hover:scale-110 transition-transform">🏢</div>
                 <h4 className="text-xl font-bold mb-4">Company Matching</h4>
                 <p className="text-gray-500 text-sm leading-relaxed">Finding your cult-fit companies based on tech stack and culture DNA.</p>
              </div>
           </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/5 py-12 text-center text-gray-500 text-sm">
         <p>&copy; 2026 HireGenie AI. Built for the modern engineer.</p>
      </footer>
    </div>
  );
};

export default Landing;
