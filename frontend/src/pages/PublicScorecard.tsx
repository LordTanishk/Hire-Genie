import { API_URL } from '../api/config';
import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";

const PublicScorecard = () => {
  const { id } = useParams();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await axios.get(`${API_URL}/api/public/scorecard/${id}`);
        setData(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [id]);

  if (loading) return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center">
       <div className="w-12 h-12 border-4 border-brand-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (!data) return (
    <div className="min-h-screen bg-gray-950 flex flex-col items-center justify-center text-white">
       <h1 className="text-4xl font-bold mb-4">404</h1>
       <p className="text-gray-500">Verified Scorecard not found or has been revoked.</p>
    </div>
  );

  const scoreData = [
    { name: "Score", value: data.compositeScore },
    { name: "Gap", value: 100 - data.compositeScore },
  ];

  return (
    <div className="min-h-screen bg-gray-950 text-white p-6 md:p-12 relative overflow-hidden">
      <div className="absolute top-0 -left-20 w-80 h-80 bg-brand-600/10 rounded-full blur-[120px]" />
      
      <div className="max-w-4xl mx-auto space-y-12 relative z-10">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-center bg-gray-900/50 backdrop-blur-xl p-8 rounded-3xl border border-white/5 shadow-2xl">
           <div className="flex items-center gap-6 mb-6 md:mb-0">
              <div className="w-20 h-20 bg-brand-600 rounded-2xl flex items-center justify-center text-3xl font-black shadow-lg shadow-brand-600/20">
                {data.user?.name?.charAt(0) || "C"}
              </div>
              <div>
                 <h1 className="text-3xl font-black text-white">{data.user?.name}</h1>
                 <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
                    <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                    VERIFIED HIREGENIE PROFILE
                 </div>
              </div>
           </div>
           <div className="text-center md:text-right">
              <p className="text-xs text-gray-500 font-bold uppercase tracking-widest mb-1">Generated On</p>
              <p className="text-white font-mono text-sm">{new Date().toLocaleDateString()}</p>
           </div>
        </div>

        {/* Score Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
           <div className="card-glass p-8 flex flex-col items-center justify-center">
              <h3 className="label mb-6">COMPOSITE SCORE</h3>
              <div className="relative w-40 h-40">
                <ResponsiveContainer width="100%" height="100%">
                   <PieChart>
                      <Pie data={scoreData} innerRadius={35} outerRadius={50} startAngle={180} endAngle={0} dataKey="value" stroke="none">
                         <Cell fill="var(--color-brand-500)" />
                         <Cell fill="rgba(255,255,255,0.05)" />
                      </Pie>
                   </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex items-center justify-center mt-6">
                   <span className="text-4xl font-black">{data.compositeScore}</span>
                </div>
              </div>
           </div>

           <div className="md:col-span-2 card-glass p-8">
              <h3 className="label mb-6">HIREGENIE SIGNALS</h3>
              <div className="grid grid-cols-2 gap-6">
                 <div>
                    <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest mb-2">Verdict</p>
                    <p className="text-2xl font-black text-white">{data.hiringSignal?.verdict || "Top Choice"}</p>
                 </div>
                 <div>
                    <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest mb-2">Percentile</p>
                    <p className="text-2xl font-black text-emerald-400">92nd</p>
                 </div>
              </div>
           </div>
        </div>

        {/* Verified Tech Stack */}
        <div className="card-glass p-8">
           <h3 className="label mb-8">VERIFIED TECH STACK</h3>
           <div className="flex flex-wrap gap-3">
              {[...data.skills.languages, ...data.skills.frontend, ...data.skills.backend].map((skill: string) => (
                 <span key={skill} className="px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-sm font-semibold text-gray-300">
                    {skill}
                 </span>
              ))}
           </div>
        </div>

        {/* CTA */}
        <div className="text-center py-12">
            <p className="text-gray-500 mb-6">Want your own intelligence scorecard?</p>
            <button className="btn-primary px-12">Try HireGenie Free</button>
        </div>
      </div>
    </div>
  );
};

export default PublicScorecard;
