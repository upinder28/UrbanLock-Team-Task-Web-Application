import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import urbanLockLogo from "../assets/URBANLOCK Green Locker Logo.png";
import collaborateImg from "../assets/Collaborative Teamwork Planning Workspace.png";
import api from "../services/api";
import { toast } from "react-toastify";

export default function SignupPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm) return toast.error("Passwords do not match.");
    if (form.password.length < 8) return toast.error("Password must be at least 8 characters.");
    setLoading(true);
    try {
      const { data } = await api.post("/auth/signup", { name: form.name, email: form.email, password: form.password });
      if (data.success) {
        toast.success("Account created! Waiting for admin approval.");
        navigate("/login");
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Signup failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell">

      {/* LEFT PANEL — same style as login */}
      <div className="auth-left">
        <div className="auth-left-content">

          <img
            src={urbanLockLogo}
            alt="UrbanLock"
            className="auth-logo"
            style={{ height: 70 }}
          />

          <h1 style={{ fontSize: 22, fontWeight: 800, color: "white", lineHeight: 1.3, margin: "10px 0 8px", letterSpacing: "-.5px", paddingLeft: 24 }}>
            Join Your<br />Team Today.
          </h1>

          <p className="auth-description">
            Create your account and start collaborating with your team.
          </p>

          <ul className="auth-features" style={{ display: "flex", flexDirection: "column", gap: 8, listStyle: "none", padding: 0, margin: 0 }}>
            {["Manage Tasks", "Track Progress", "Secure Workspace"].map((f) => (
              <li key={f} style={{ display: "flex", alignItems: "center", gap: 10, color: "rgba(255,255,255,.8)", fontSize: 14 }}>
                <span className="feature-check">✓</span>
                {f}
              </li>
            ))}
          </ul>

          <img
            src={collaborateImg}
            alt="Team Collaboration"
            className="auth-illustration"
          />
        </div>
      </div>

      {/* RIGHT PANEL */}
      <div className="auth-right">
        {/* Mobile-only logo header */}
        <div className="auth-mobile-header">
          <div className="auth-mobile-logo">
            <div className="auth-mobile-logo-icon">🔒</div>
            <span className="auth-mobile-appname">UrbanLock</span>
          </div>
          <p className="auth-mobile-tagline">Your team's command center</p>
        </div>
        <div className="auth-form-box">

          <h2>Create Account</h2>
          <p className="auth-subtitle">Fill in your details to get started</p>

          <form onSubmit={handleSubmit} className="auth-form">
            <div className="form-group">
              <label>Full Name</label>
              <input type="text" placeholder="John Smith" value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>Email Address</label>
              <input type="email" placeholder="you@company.com" value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>Password</label>
              <div className="input-with-icon">
                <input type={showPw ? "text" : "password"} placeholder="Min. 8 characters" value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })} required />
                <button type="button" onClick={() => setShowPw(!showPw)} className="pw-toggle">
                  {showPw ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>
            <div className="form-group">
              <label>Confirm Password</label>
              <div className="input-with-icon">
                <input type={showPw ? "text" : "password"} placeholder="Repeat password" value={form.confirm}
                  onChange={(e) => setForm({ ...form, confirm: e.target.value })} required />
                <button type="button" onClick={() => setShowPw(!showPw)} className="pw-toggle">
                  {showPw ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>
            <button type="submit" className="btn-primary btn-full" disabled={loading}>
              {loading ? "Creating account..." : "Create Account"}
            </button>
          </form>

          <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
        </div>
      </div>
    </div>
  );
}
