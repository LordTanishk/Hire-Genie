import { API_URL } from '../api/config';
import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from '../store/useAuthStore';
import axios from "axios";

// ── Types ─────────────────────────────────────────────────────────────────────
interface ParsedPreview {
  name: string;
  email: string;
  links: { github: { url: string }; leetcode: { url: string }; linkedin: { url: string } };
  techStack: { languages: string[]; frontend: string[]; backend: string[]; databases: string[]; cloud: string[] };
  totalYoeMonths: number;
}

const STEPS = [
  "Parsing Resume...",
  "Scanning GitHub Profile...",
  "Fetching LeetCode Stats...",
  "Analysing LinkedIn Presence...",
  "Cross-Verifying Skills...",
  "Computing Composite Score...",
  "Generating AI Insights...",
  "Building Roadmap...",
  "Matching Companies...",
  "Finalising Report...",
];

// ── Component ─────────────────────────────────────────────────────────────────
const Onboarding = () => {
  const [stage, setStage] = useState<"upload" | "preview" | "analyzing">("upload");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<ParsedPreview | null>(null);
  const [currentStep, setCurrentStep] = useState(0);
  const [error, setError] = useState("");
  const [previewing, setPreviewing] = useState(false);
  const { token } = useAuthStore();
  const navigate = useNavigate();

  // ── Dropzone ───────────────────────────────────────────────────────────────
  const onDrop = useCallback((acceptedFiles: File[]) => {
    setFile(acceptedFiles[0]);
    setError("");
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "application/pdf": [".pdf"] },
    multiple: false,
    maxSize: 2 * 1024 * 1024,
  });

  // ── Step 1: Parse & Preview ────────────────────────────────────────────────
  const handlePreview = async () => {
    if (!file) return;
    setPreviewing(true);
    setError("");

    try {
      const form = new FormData();
      form.append("resume", file);

      const res = await axios.post(`${API_URL}/api/analysis/preview`, form, {
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "multipart/form-data" },
      });

      setPreview(res.data);
      setStage("preview");
    } catch (err: any) {
      setError(err.response?.data?.error || "Failed to parse resume. Please ensure it's a valid PDF.");
    } finally {
      setPreviewing(false);
    }
  };

  // ── Step 2: Full Analysis ──────────────────────────────────────────────────
  const handleAnalyse = async () => {
    if (!file) return;
    setStage("analyzing");
    setCurrentStep(0);

    const interval = setInterval(() => {
      setCurrentStep((prev) => (prev < STEPS.length - 1 ? prev + 1 : prev));
    }, 3000);

    try {
      const form = new FormData();
      form.append("resume", file);

      const res = await axios.post(`${API_URL}/api/analysis/run`, form, {
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "multipart/form-data" },
        timeout: 120000, // 2-min timeout for full pipeline
      });

      clearInterval(interval);
      setCurrentStep(STEPS.length - 1);

      setTimeout(() => {
        navigate("/dashboard", { state: { analysis: res.data.analysis } });
      }, 800);

    } catch (err: any) {
      clearInterval(interval);
      setError(err.response?.data?.error || "Analysis failed. Please try again.");
      setStage("preview");
    }
  };

  // ── Helpers ────────────────────────────────────────────────────────────────
  const allSkills = preview
    ? [...preview.techStack.languages, ...preview.techStack.frontend, ...preview.techStack.backend].slice(0, 10)
    : [];

  const yoeLabel = preview
    ? preview.totalYoeMonths >= 12
      ? `${Math.floor(preview.totalYoeMonths / 12)}y ${preview.totalYoeMonths % 12}m`
      : `${preview.totalYoeMonths}m`
    : "";

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6" style={{ backgroundColor: "#0A0A0F" }}>
      <AnimatePresence mode="wait">

        {/* ── STAGE: Upload ── */}
        {stage === "upload" && (
          <motion.div
            key="upload"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="w-full max-w-lg"
          >
            <div className="text-center mb-8">
              <h1 className="text-3xl font-bold text-white tracking-tight mb-2">
                Analyse Your Profile
              </h1>
              <p style={{ color: "#64748B" }} className="text-sm">
                Upload your resume and get a 360° career intelligence report.
              </p>
            </div>

            {/* Dropzone */}
            <div
              {...getRootProps()}
              className="card cursor-pointer transition-colors"
              style={{
                borderStyle: "dashed",
                borderColor: isDragActive ? "#6366f1" : "rgba(255,255,255,0.1)",
                backgroundColor: isDragActive ? "rgba(99,102,241,0.04)" : "#111118",
              }}
            >
              <input {...getInputProps()} />
              <div className="py-8 flex flex-col items-center gap-3 text-center">
                <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: "rgba(99,102,241,0.1)" }}>
                  <svg className="w-6 h-6" style={{ color: "#6366f1" }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                </div>
                {file ? (
                  <div>
                    <p className="text-white font-medium text-sm">{file.name}</p>
                    <p className="text-xs mt-1" style={{ color: "#64748B" }}>{(file.size / 1024).toFixed(0)} KB — click to replace</p>
                  </div>
                ) : (
                  <div>
                    <p className="text-white text-sm font-medium">Drop your PDF resume here</p>
                    <p className="text-xs mt-1" style={{ color: "#64748B" }}>or click to browse — max 2MB</p>
                  </div>
                )}
              </div>
            </div>

            {error && <p className="text-sm mt-3 text-center" style={{ color: "#ef4444" }}>{error}</p>}

            <button
              onClick={handlePreview}
              disabled={!file || previewing}
              className="btn-primary w-full mt-4"
              style={{ padding: "13px" }}
            >
              {previewing ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeOpacity="0.3" />
                    <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                  </svg>
                  Parsing resume...
                </span>
              ) : "Continue →"}
            </button>
          </motion.div>
        )}

        {/* ── STAGE: Preview / Confirm ── */}
        {stage === "preview" && preview && (
          <motion.div
            key="preview"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="w-full max-w-2xl"
          >
            <div className="text-center mb-6">
              <h2 className="text-2xl font-bold text-white tracking-tight mb-1">Verify Extracted Data</h2>
              <p className="text-sm" style={{ color: "#64748B" }}>Confirm we got everything right before running the full analysis.</p>
            </div>

            <div className="card space-y-5">
              {/* Basic Info */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="label mb-1">Name</p>
                  <p className="text-white font-medium">{preview.name || "—"}</p>
                </div>
                <div>
                  <p className="label mb-1">Experience</p>
                  <p className="text-white font-medium">{yoeLabel || "—"}</p>
                </div>
              </div>

              <div className="divider" />

              {/* Platform Links */}
              <div>
                <p className="label mb-3">Platform Links Detected</p>
                <div className="space-y-2">
                  {[
                    { label: "GitHub", url: preview.links.github?.url, icon: "⚡" },
                    { label: "LeetCode", url: preview.links.leetcode?.url, icon: "🧩" },
                    { label: "LinkedIn", url: preview.links.linkedin?.url, icon: "💼" },
                  ].map(({ label, url, icon }) => (
                    <div key={label} className="flex items-center justify-between" style={{ padding: "10px 14px", backgroundColor: "#16161f", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.05)" }}>
                      <span className="text-sm font-medium text-white">{icon} {label}</span>
                      {url ? (
                        <a href={url} target="_blank" rel="noreferrer" className="text-xs font-medium" style={{ color: "#6366f1" }}>
                          {url.replace("https://", "").split("/").slice(0, 2).join("/")}
                        </a>
                      ) : (
                        <span className="text-xs" style={{ color: "#ef4444" }}>Not found</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="divider" />

              {/* Tech Stack */}
              {allSkills.length > 0 && (
                <div>
                  <p className="label mb-3">Tech Stack Detected ({allSkills.length} skills)</p>
                  <div className="flex flex-wrap gap-2">
                    {allSkills.map((skill) => (
                      <span key={skill} className="badge badge-brand">{skill}</span>
                    ))}
                  </div>
                </div>
              )}

              {error && <p className="text-sm" style={{ color: "#ef4444" }}>⚠ {error}</p>}
            </div>

            <div className="flex gap-3 mt-4">
              <button
                onClick={() => { setStage("upload"); setError(""); }}
                className="btn-secondary flex-1"
              >
                ← Re-upload
              </button>
              <button
                onClick={handleAnalyse}
                className="btn-primary flex-1"
                style={{ padding: "13px" }}
              >
                Run Full Analysis →
              </button>
            </div>
          </motion.div>
        )}

        {/* ── STAGE: Analyzing ── */}
        {stage === "analyzing" && (
          <motion.div
            key="analyzing"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="w-full max-w-md text-center"
          >
            <div className="mb-6">
              <div className="w-16 h-16 mx-auto rounded-2xl flex items-center justify-center mb-4" style={{ backgroundColor: "rgba(99,102,241,0.1)" }}>
                <svg className="animate-spin w-8 h-8" style={{ color: "#6366f1" }} viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" strokeOpacity="0.2" />
                  <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </div>
              <h2 className="text-2xl font-bold text-white mb-1">Running Analysis</h2>
              <p className="text-sm" style={{ color: "#64748B" }}>This takes 30–60 seconds. Don't close this tab.</p>
            </div>

            {/* Progress bar */}
            <div className="progress-track mb-4">
              <motion.div
                className="progress-fill"
                animate={{ width: `${((currentStep + 1) / STEPS.length) * 100}%` }}
                transition={{ duration: 0.5 }}
              />
            </div>

            {/* Step label */}
            <AnimatePresence mode="wait">
              <motion.p
                key={currentStep}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="text-sm font-medium"
                style={{ color: "#6366f1" }}
              >
                {STEPS[currentStep]}
              </motion.p>
            </AnimatePresence>

            {/* Step dots */}
            <div className="flex justify-center gap-1.5 mt-5">
              {STEPS.map((_, i) => (
                <div
                  key={i}
                  className="rounded-full transition-all duration-300"
                  style={{
                    width: i <= currentStep ? "16px" : "6px",
                    height: "6px",
                    backgroundColor: i <= currentStep ? "#6366f1" : "#16161f",
                  }}
                />
              ))}
            </div>
          </motion.div>
        )}

      </AnimatePresence>
    </div>
  );
};

export default Onboarding;
