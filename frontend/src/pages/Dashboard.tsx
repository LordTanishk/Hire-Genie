import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLocation, useNavigate } from "react-router-dom";
import { useAnalysisStore } from "../store/useAnalysisStore";
import { useAuthStore } from '../store/useAuthStore';

// Tab Components
import OverviewTab from "../components/dashboard/OverviewTab";
import IntelligenceTab from "../components/dashboard/IntelligenceTab";
import SkillGapTab from "../components/dashboard/SkillGapTab";
import RoadmapTab from "../components/dashboard/RoadmapTab";
import ActionPlanTab from "../components/dashboard/ActionPlanTab";
import CompaniesTab from "../components/dashboard/CompaniesTab";
import ReferralTab from "../components/dashboard/ReferralTab";
import JDRewriter from "../components/dashboard/JDRewriter";
import MockInterview from "../components/dashboard/MockInterview";

const TABS = [
  { id: "overview", label: "Overview", icon: "📊" },
  { id: "intelligence", label: "Intelligence", icon: "🧠" },
  { id: "skill-gap", label: "Skill Gap", icon: "⚡" },
  { id: "roadmap", label: "Roadmap", icon: "🗺️" },
  { id: "action-plan", label: "Action Plan", icon: "🛠️" },
  { id: "companies", label: "Companies", icon: "🏢" },
  { id: "referral", label: "Referral", icon: "🔗" },
  { id: "jd-rewriter", label: "JD Tailor", icon: "📝" },
  { id: "interview", label: "Mock AI", icon: "🎙️" },
];

const Dashboard = () => {
  const [activeTab, setActiveTab] = useState("overview");
  const { analysis, setAnalysis } = useAnalysisStore();
  const { user, logout } = useAuthStore();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    // If we arrived from onboarding with state, set it
    if (location.state?.analysis) {
      setAnalysis(location.state.analysis);
    } else if (!analysis) {
      // If no analysis data, redirect to onboarding
      navigate("/onboard");
    }
  }, [location.state, analysis, navigate, setAnalysis]);

  if (!analysis) return null;

  const renderTabContent = () => {
    switch (activeTab) {
      case "overview": return <OverviewTab data={analysis} />;
      case "intelligence": return <IntelligenceTab data={analysis} />;
      case "skill-gap": return <SkillGapTab data={analysis} />;
      case "roadmap": return <RoadmapTab data={analysis} />;
      case "action-plan": return <ActionPlanTab data={analysis} />;
      case "companies": return <CompaniesTab data={analysis} />;
      case "referral": return <ReferralTab data={analysis} />;
      case "jd-rewriter": return <JDRewriter analysisId={analysis.id} />;
      case "interview": return <MockInterview analysisId={analysis.id} />;
      default: return <OverviewTab data={analysis} />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: "#0A0A0F" }}>
      {/* Top Navbar */}
      <nav className="border-b px-6 py-4 flex items-center justify-between sticky top-0 z-50" 
           style={{ backgroundColor: "#111118", borderColor: "rgba(255, 255, 255, 0.07)" }}>
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-white" 
               style={{ backgroundColor: "#6366f1" }}>HG</div>
          <span className="text-xl font-bold tracking-tight text-white">HireGenie</span>
        </div>
        
        <div className="flex items-center gap-6">
          <div className="text-right hidden sm:block">
            <p className="text-sm font-semibold text-white">{user?.name || "Candidate"}</p>
            <p className="text-xs" style={{ color: "#64748B" }}>Overall Score: {analysis.compositeScore}/100</p>
          </div>
          <button onClick={logout} className="p-2 rounded-lg transition-colors" 
                  style={{ color: "#64748B" }} onMouseEnter={(e) => e.currentTarget.style.color = "#F1F5F9"} 
                  onMouseLeave={(e) => e.currentTarget.style.color = "#64748B"}>
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
          </button>
        </div>
      </nav>

      <div className="flex-1 flex flex-col max-w-7xl w-full mx-auto p-6">
        {/* Tab Navigation */}
        <div className="flex items-center gap-1 p-1.5 rounded-2xl border mb-8 overflow-x-auto no-scrollbar" 
             style={{ backgroundColor: "#111118", borderColor: "rgba(255, 255, 255, 0.07)" }}>
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold transition-all whitespace-nowrap`}
              style={{
                backgroundColor: activeTab === tab.id ? "#6366f1" : "transparent",
                color: activeTab === tab.id ? "#FFFFFF" : "#64748B",
              }}
            >
              <span>{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content Area */}
        <main className="flex-1 min-h-0">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="h-full"
            >
              {renderTabContent()}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
};

export default Dashboard;
