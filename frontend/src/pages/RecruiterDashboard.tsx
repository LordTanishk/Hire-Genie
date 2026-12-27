import { API_URL } from '../api/config';
import { useState, useRef } from "react";
import axios from "axios";
import {
  Upload,
  Search,
  ArrowUpDown,
  Filter,
  FileSpreadsheet,
  Users,
  ChevronRight,
  Brain,
  ShieldCheck,
  X,
  Target
} from "lucide-react";
import Navbar from "../components/Navbar";
import RecruiterPerspective from "../components/RecruiterPerspective";
import { Badge, LoadingSpinner } from "../components/UI";

const RecruiterDashboard: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [results, setResults] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCandidate, setSelectedCandidate] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await axios.post(`${API_URL}/api/recruiter/bulk-analyze`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setResults(response.data.results);
    } catch (error) {
      console.error("Upload error:", error);
      alert("Failed to process file. Please ensure it is a valid CSV or XLSX.");
    } finally {
      setIsUploading(false);
    }
  };

  const filteredResults = results.filter((r) =>
    r.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-black text-white font-sans selection:bg-emerald-500/30">
      <Navbar />

      <main className="max-w-7xl mx-auto pt-32 pb-20 px-6">
        {/* ── Header ───────────────────────────────────────────────────────── */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <div className="flex items-center gap-3 mb-4 animate-fade-in">
              <div className="p-2.5 bg-emerald-500/10 rounded-2xl border border-emerald-500/20">
                <Users className="w-6 h-6 text-emerald-500" />
              </div>
              <Badge variant="emerald" size="md">Recruiter Panel v2.0</Badge>
            </div>
            <h1 className="text-5xl font-black tracking-tighter mb-4">
              Candidate <span className="text-emerald-500">Intelligence</span> Dashboard
            </h1>
            <p className="text-gray-400 max-w-2xl text-lg leading-relaxed">
              Upload candidate lists to generate deep intelligence reports. Rank by technical depth, 
              seniority, and proven skill proof-of-work.
            </p>
          </div>

          <form onSubmit={handleFileUpload} className="relative group">
            <input
              type="file"
              ref={fileInputRef}
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="hidden"
              accept=".csv,.xlsx,.xls"
            />
            <div 
              onClick={() => fileInputRef.current?.click()}
              className="glass-card p-4 pr-16 rounded-2xl border border-white/10 hover:border-emerald-500/30 transition-all cursor-pointer group"
            >
              <div className="flex items-center gap-4">
                <div className="p-3 bg-white/5 rounded-xl group-hover:bg-emerald-500/10 transition-colors">
                  <Upload className="w-5 h-5 text-gray-400 group-hover:text-emerald-500" />
                </div>
                <div className="text-left">
                  <p className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-0.5">Bulk Upload</p>
                  <p className="text-sm font-bold text-gray-200">{file ? file.name : "Select XLSX or CSV"}</p>
                </div>
              </div>
              {file && (
                <button
                  type="submit"
                  disabled={isUploading}
                  className="absolute right-2 top-2 bottom-2 px-4 bg-emerald-500 text-black font-black text-xs rounded-xl hover:scale-105 active:scale-95 transition-all disabled:opacity-50"
                >
                  {isUploading ? "..." : "SCAN"}
                </button>
              )}
            </div>
          </form>
        </div>

        {isUploading ? (
          <div className="py-20">
            <LoadingSpinner label="Running Intelligence Engine on Batch..." />
            <div className="max-w-md mx-auto mt-8 h-1.5 bg-white/5 rounded-full overflow-hidden">
               <div className="h-full bg-emerald-500 animate-[loading_2s_ease-in-out_infinite]" />
            </div>
          </div>
        ) : results.length > 0 ? (
          <div className="space-y-6 animate-fade-in">
            {/* ── Table Controls ───────────────────────────────────────────── */}
            <div className="flex items-center justify-between gap-4">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <input
                  type="text"
                  placeholder="Search candidates by name..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 pl-12 pr-4 text-sm focus:outline-none focus:border-emerald-500/50 transition-colors"
                />
              </div>
              <div className="flex gap-2">
                <button className="p-3 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-colors">
                  <Filter className="w-4 h-4 text-gray-400" />
                </button>
                <button className="p-3 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-colors">
                  <ArrowUpDown className="w-4 h-4 text-gray-400" />
                </button>
              </div>
            </div>

            {/* ── Results Table ────────────────────────────────────────────── */}
            <div className="glass-card rounded-3xl border border-white/10 overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-bottom border-white/5 bg-white/[0.02]">
                    <th className="p-6 text-[10px] font-black text-gray-400 uppercase tracking-widest pl-10">Rank</th>
                    <th className="p-6 text-[10px] font-black text-gray-400 uppercase tracking-widest">Candidate</th>
                    <th className="p-6 text-[10px] font-black text-gray-400 uppercase tracking-widest text-center">Score</th>
                    <th className="p-6 text-[10px] font-black text-gray-400 uppercase tracking-widest">Tech Depth</th>
                    <th className="p-6 text-[10px] font-black text-gray-400 uppercase tracking-widest">Verdict</th>
                    <th className="p-6 text-[10px] font-black text-gray-400 uppercase tracking-widest text-right pr-10">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredResults.map((r, i) => (
                    <tr 
                      key={i} 
                      className="group hover:bg-white/[0.02] cursor-pointer transition-colors"
                      onClick={() => setSelectedCandidate(r)}
                    >
                      <td className="p-6 pl-10">
                        <span className="text-xl font-black text-gray-500 group-hover:text-emerald-500 transition-colors">
                          #{r.rank}
                        </span>
                      </td>
                      <td className="p-6">
                        <div>
                          <p className="font-bold text-white group-hover:text-emerald-400 transition-colors">{r.name}</p>
                          <p className="text-xs text-gray-500 mt-0.5">{r.seniority} Engineer</p>
                        </div>
                      </td>
                      <td className="p-6">
                        <div className="flex flex-col items-center">
                          <span className={`text-lg font-black ${r.score > 70 ? 'text-emerald-400' : 'text-amber-400'}`}>
                            {r.score}
                          </span>
                        </div>
                      </td>
                      <td className="p-6">
                        <div className="flex flex-wrap gap-1.5">
                          {r.provenSkills.slice(0, 2).map((s: any, j: number) => (
                            <Badge key={j} size="xs" variant="slate">{s}</Badge>
                          ))}
                        </div>
                      </td>
                      <td className="p-6">
                        <Badge 
                          variant={r.score > 70 ? 'emerald' : r.score > 50 ? 'blue' : 'amber'}
                          className="font-bold"
                        >
                          {r.readiness}
                        </Badge>
                      </td>
                      <td className="p-6 text-right pr-10">
                        <button className="p-2.5 rounded-xl bg-white/5 border border-white/10 group-hover:bg-emerald-500 group-hover:text-black transition-all">
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="py-24 text-center glass-card rounded-3xl border border-white/5 border-dashed bg-white/[0.01]">
            <div className="p-6 bg-white/5 rounded-3xl inline-block mb-6">
              <FileSpreadsheet className="w-12 h-12 text-gray-700" />
            </div>
            <h3 className="text-2xl font-black text-gray-500 mb-2">No Candidates Parsed</h3>
            <p className="text-gray-600 max-w-sm mx-auto mb-8">
              Upload a spreadsheet containing candidates' names, GitHub, and LeetCode profiles to begin analysis.
            </p>
            <div className="flex items-center justify-center gap-3">
              <div className="flex items-center gap-2 text-xs font-bold text-gray-700 uppercase tracking-widest">
                <Target className="w-4 h-4" />
                Automatic Skill Detection
              </div>
              <div className="w-1 h-1 bg-gray-800 rounded-full" />
              <div className="flex items-center gap-2 text-xs font-bold text-gray-700 uppercase tracking-widest">
                <Brain className="w-4 h-4" />
                AI Verified Proven Skills
              </div>
            </div>
          </div>
        )}
      </main>

      {/* ── Candidate Detail Modal ─────────────────────────────────────── */}
      {selectedCandidate && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 animate-fade-in">
          <div 
            className="absolute inset-0 bg-black/80 backdrop-blur-sm" 
            onClick={() => setSelectedCandidate(null)}
          />
          <div className="relative w-full max-w-6xl max-h-[90vh] glass-card rounded-3xl border border-white/20 shadow-2xl overflow-hidden flex flex-col scale-100 animate-slide-up">
            <div className="p-6 border-b border-white/10 bg-white/[0.02] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-emerald-500 rounded-2xl">
                  <ShieldCheck className="w-6 h-6 text-black" />
                </div>
                <div>
                  <h2 className="text-2xl font-black text-white tracking-tighter">Candidate Deep-Intelligence</h2>
                  <p className="text-xs text-gray-400 font-bold uppercase tracking-widest mt-0.5">
                    Analyzing profile for {selectedCandidate.name}
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setSelectedCandidate(null)}
                className="p-3 hover:bg-white/10 rounded-2xl transition-colors group"
              >
                <X className="w-6 h-6 text-gray-500 group-hover:text-white" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-10 custom-scrollbar bg-black/20">
              <RecruiterPerspective intelligence={selectedCandidate} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RecruiterDashboard;
