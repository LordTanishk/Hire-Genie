import { API_URL } from '../../api/config';
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import axios from "axios";
import { useAuthStore } from '../../store/useAuthStore';

const MockInterview = ({ analysisId }: { analysisId: string }) => {
  const [questions, setQuestions] = useState<any[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [loading, setLoading] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);
  const token = useAuthStore(state => state.token);

  const startMock = async () => {
    setLoading(true);
    try {
      const res = await axios.post(`${API_URL}/api/tools/interview-prep`, 
        { analysisId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setQuestions(res.data);
      setCurrentIdx(0);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (questions.length === 0) {
    return (
      <div className="card-glass p-12 text-center">
        <div className="w-20 h-20 bg-brand-500/10 rounded-full flex items-center justify-center mx-auto mb-6 text-4xl">🎙️</div>
        <h3 className="text-2xl font-bold mb-4">Master Your Interview</h3>
        <p className="text-gray-400 mb-8 max-w-md mx-auto">
          HireGenie will generate 5 high-signal questions based on your specific profile and seniority level.
        </p>
        <button 
          onClick={startMock} 
          disabled={loading}
          className="btn-primary"
        >
          {loading ? "Generating Questions..." : "Start Mock Interview Simulation"}
        </button>
      </div>
    );
  }

  const currentQ = questions[currentIdx];

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex justify-between items-center mb-4">
        <span className="label">QUESTION {currentIdx + 1} OF {questions.length}</span>
        <span className="px-3 py-1 bg-brand-500/10 text-brand-400 rounded-full text-[10px] font-black uppercase tracking-widest border border-brand-500/10">
          {currentQ.type}
        </span>
      </div>

      <motion.div 
        key={currentIdx}
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        className="card-glass p-10 min-h-[400px] flex flex-col justify-between"
      >
        <div className="space-y-8">
           <h4 className="text-2xl md:text-3xl font-bold text-white leading-tight">
             "{currentQ.question}"
           </h4>
           
           <div className="p-4 bg-white/5 rounded-xl border border-white/5">
              <p className="text-xs text-gray-500 font-bold uppercase tracking-widest mb-2">Interviewer Intent</p>
              <p className="text-sm text-gray-400 italic">"{currentQ.interviewerIntent}"</p>
           </div>
        </div>

        <div className="mt-12 space-y-4">
           <AnimatePresence>
             {showAnswer && (
               <motion.div 
                 initial={{ opacity: 0, height: 0 }}
                 animate={{ opacity: 1, height: "auto" }}
                 className="bg-brand-500/5 p-6 rounded-2xl border border-brand-500/10 mb-6"
               >
                  <p className="text-xs font-black text-brand-400 uppercase tracking-widest mb-3">Ideal Answer Blueprint</p>
                  <p className="text-sm text-gray-300 leading-relaxed">{currentQ.idealAnswer}</p>
               </motion.div>
             )}
           </AnimatePresence>

           <div className="flex gap-4">
              <button 
                onClick={() => setShowAnswer(!showAnswer)}
                className="btn-secondary flex-1"
              >
                {showAnswer ? "Hide Ideal Answer" : "Reveal Ideal Answer"}
              </button>
              {currentIdx < questions.length - 1 ? (
                <button 
                  onClick={() => { setCurrentIdx(currentIdx + 1); setShowAnswer(false); }}
                  className="btn-primary flex-1"
                >
                  Next Question
                </button>
              ) : (
                <button 
                  onClick={() => setQuestions([])}
                  className="btn-primary flex-1 bg-emerald-600 hover:bg-emerald-500"
                >
                  Finish Simulation
                </button>
              )}
           </div>
        </div>
      </motion.div>
    </div>
  );
};

export default MockInterview;
