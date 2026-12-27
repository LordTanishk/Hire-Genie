import { API_URL } from '../../api/config';
import { useState } from "react";
import { motion } from "framer-motion";
import axios from "axios";
import { useAuthStore } from '../../store/useAuthStore';

const JDRewriter = ({ analysisId }: { analysisId: string }) => {
  const [jdText, setJdText] = useState("");
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const token = useAuthStore(state => state.token);

  const handleAnalyse = async () => {
    setLoading(true);
    try {
      const res = await axios.post(`${API_URL}/api/tools/jd-analyse`, 
        { jdText, analysisId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setResult(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="card-glass p-8">
        <h3 className="label mb-4">PASTE JOB DESCRIPTION</h3>
        <textarea
          className="input min-h-[200px] resize-none mb-6"
          placeholder="Paste the JD here to see how you match..."
          value={jdText}
          onChange={(e) => setJdText(e.target.value)}
        />
        <button 
          onClick={handleAnalyse}
          disabled={loading || !jdText}
          className="btn-primary w-full"
        >
          {loading ? "Analysing Match..." : "Analyse Match & Tailor Resume"}
        </button>
      </div>

      {result && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-1 md:grid-cols-2 gap-6"
        >
          <div className="card-glass p-8">
             <div className="flex justify-between items-center mb-6">
                <h3 className="label">MATCH SCORE</h3>
                <span className="text-4xl font-black text-brand-400">{result.matchScore}%</span>
             </div>
             
             <div className="space-y-6">
                <section>
                   <h4 className="text-sm font-bold text-white mb-3">Tailoring Tips</h4>
                   <div className="space-y-2">
                      {result.tailoringTips.map((tip: string, i: number) => (
                        <p key={i} className="text-xs text-gray-400 flex gap-2">
                           <span className="text-brand-500">▹</span> {tip}
                        </p>
                      ))}
                   </div>
                </section>

                <section>
                   <h4 className="text-sm font-bold text-white mb-3">Keywords to Include</h4>
                   <div className="flex flex-wrap gap-2">
                      {result.keywordsToInclude.map((word: string, i: number) => (
                        <span key={i} className="px-3 py-1 bg-brand-500/10 text-brand-400 rounded-full text-[10px] font-bold border border-brand-500/10">
                           {word}
                        </span>
                      ))}
                   </div>
                </section>
             </div>
          </div>

          <div className="card-glass p-8">
             <h3 className="label mb-4">REWRITTEN SUMMARY</h3>
             <div className="p-6 bg-black/40 rounded-2xl border border-white/5 text-sm text-gray-300 italic leading-relaxed">
                "{result.rewrittenSummary}"
             </div>
             <button className="btn-secondary w-full mt-6 py-2 text-xs">
                Apply to My Resume PDF
             </button>
          </div>
        </motion.div>
      )}
    </div>
  );
};

export default JDRewriter;
