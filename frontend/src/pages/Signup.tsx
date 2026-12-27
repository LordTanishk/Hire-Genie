import { API_URL } from '../api/config';
import { useState } from "react";
import { motion } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import { useAuthStore } from '../store/useAuthStore';
import axios from "axios";

const Signup = () => {
  const [formData, setFormData] = useState({ name: "", email: "", password: "", username: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const setAuth = useAuthStore((state: any) => state.setAuth);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await axios.post(`${API_URL}/api/auth/signup`, formData);
      setAuth(res.data.user, res.data.token);
      navigate("/onboard");
    } catch (err: any) {
      const status = err.response?.status;
      const serverMsg = err.response?.data?.error;

      if (status === 409) {
        setError("An account with this email already exists. Try logging in instead.");
      } else if (status === 400) {
        setError(serverMsg || "Please fill in all required fields.");
      } else if (status === 500) {
        setError("Server error — please try again in a moment.");
      } else {
        setError(serverMsg || "Signup failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ backgroundColor: "#0A0A0F" }}>
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="w-full max-w-md"
      >
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl mb-4" style={{ backgroundColor: "#6366f1" }}>
            <span className="text-white font-black text-lg">HG</span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight mb-1">Create your account</h1>
          <p className="text-sm" style={{ color: "#64748B" }}>Career intelligence starts here.</p>
        </div>

        {/* Error Banner */}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-5 px-4 py-3 rounded-lg text-sm flex items-start gap-2"
            style={{ backgroundColor: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", color: "#ef4444" }}
          >
            <span className="mt-px">⚠</span>
            <span>{error}</span>
          </motion.div>
        )}

        {/* Form Card */}
        <div className="card">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label mb-2 block">Full Name</label>
              <input
                type="text"
                required
                className="input"
                placeholder="Aryan Mehta"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>

            <div>
              <label className="label mb-2 block">Email Address</label>
              <input
                type="email"
                required
                className="input"
                placeholder="aryan@iitb.ac.in"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>

            <div>
              <label className="label mb-2 block">Password</label>
              <input
                type="password"
                required
                minLength={6}
                className="input"
                placeholder="Min. 6 characters"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full mt-2"
              style={{ padding: "12px", fontSize: "0.95rem" }}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeOpacity="0.3" />
                    <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                  </svg>
                  Creating account...
                </span>
              ) : "Create Account"}
            </button>
          </form>
        </div>

        <p className="text-center mt-5 text-sm" style={{ color: "#64748B" }}>
          Already have an account?{" "}
          <Link to="/login" style={{ color: "#6366f1" }} className="font-medium hover:underline">
            Sign in
          </Link>
        </p>
      </motion.div>
    </div>
  );
};

export default Signup;
