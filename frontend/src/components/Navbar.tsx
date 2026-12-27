import { Link } from 'react-router-dom';
import { Sparkles, BrainCircuit } from 'lucide-react';

const Navbar: React.FC = () => {
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 px-6 py-4">
      <div className="max-w-7xl mx-auto flex items-center justify-between glass-card px-6 py-3 rounded-2xl border border-white/10 shadow-2xl">
        <Link to="/" className="flex items-center gap-2 group">
          <div className="p-2 bg-emerald-500 rounded-xl group-hover:rotate-12 transition-transform duration-300">
            <BrainCircuit className="w-6 h-6 text-black" />
          </div>
          <span className="text-xl font-black text-white tracking-tighter">
            Hire<span className="text-emerald-500">Genie</span>
          </span>
        </Link>

        <div className="flex items-center gap-6">
          <Link to="/" className="text-sm font-bold text-gray-400 hover:text-white transition-colors">Candidate View</Link>
          <Link to="/recruiter" className="text-sm font-bold text-emerald-400 hover:text-emerald-300 transition-colors">Recruiter Panel</Link>
          <div className="h-6 w-[1px] bg-white/10" />
          <button className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-sm font-bold text-white hover:bg-white/10 transition-all active:scale-95">
            <Sparkles className="w-4 h-4 text-emerald-400" />
            Sign In
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
