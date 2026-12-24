
import { useState } from "react";
import { Link, useNavigate, Navigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import urbanLockLogo from "../assets/URBANLOCK Green Locker Logo.png";
import collaborateImg from "../assets/Collaborative Teamwork Planning Workspace.png";
import { useAuth } from "../context/AuthContext";
import { toast } from "react-toastify";

export default function LoginPage() {
  const { login, user, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (authLoading) return null;
  if (user) return <Navigate to="/" replace />;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const data = await login(form.email, form.password);

      if (data.success) {
        toast.success("Welcome back!");
        navigate("/");
      }
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Login failed."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-shell">

      {/* LEFT BLUE CURVED PANEL */}
      <div className="auth-left">

        <div className="auth-left-content">

          <img
            src={urbanLockLogo}
            alt="UrbanLock"
            className="auth-logo"
            style={{ height: 70 }}
          />

          <h1 style={{ fontSize: 22, fontWeight: 800, color: "white", lineHeight: 1.3, margin: "10px 0 8px", letterSpacing: "-.5px", paddingLeft: 24 }}>
            Plan. Assign.
            <br />
            Track. Achieve Together.
          </h1>

          <p className="auth-description">
            A smart and simple way to manage your
            team tasks and projects.
          </p>

          <ul className="auth-features" style={{ display: "flex", flexDirection: "column", gap: 8, listStyle: "none", padding: 0, margin: 0 }}>
            {[
              "Organize Tasks",
              "Collaborate Easily",
              "Track Progress",
            ].map((feature) => (
              <li key={feature} style={{ display: "flex", alignItems: "center", gap: 10, color: "rgba(255,255,255,.8)", fontSize: 14 }}>
                <span className="feature-check">✓</span>
                {feature}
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

      {/* RIGHT WHITE LOGIN PANEL */}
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

          <h2>Welcome Back</h2>

          <p className="auth-subtitle">
            Sign in to your workspace
          </p>

          <form
            onSubmit={handleSubmit}
            className="auth-form"
          >

            {/* EMAIL */}
            <div className="form-group">
              <label>Email Address</label>

              <input
                type="email"
                placeholder="you@company.com"
                value={form.email}
                onChange={(e) =>
                  setForm({
                    ...form,
                    email: e.target.value,
                  })
                }
                required
              />
            </div>

            {/* PASSWORD */}
            <div className="form-group">

              <label>Password</label>

              <div className="input-with-icon">

                <input
                  type={showPw ? "text" : "password"}
                  placeholder="••••••••"
                  value={form.password}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      password: e.target.value,
                    })
                  }
                  required
                />

                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  className="pw-toggle"
                  aria-label={
                    showPw ? "Hide password" : "Show password"
                  }
                >
                  {showPw ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>

              </div>
            </div>

            {/* LOGIN BUTTON */}
            <button
              type="submit"
              className="btn-primary btn-full"
              disabled={submitting}
            >
              {submitting ? "Signing in..." : "Sign In"}
            </button>

            <p style={{ textAlign: "right", margin: "4px 0 0" }}>
              <Link to="/forgot-password" style={{ fontSize: 13, color: "#3B82F6" }}>Forgot password?</Link>
            </p>

          </form>

          {/* SIGNUP LINK */}
          <p className="auth-switch">
            Don't have an account?
            <Link to="/signup"> Create one</Link>
          </p>

        </div>
      </div>

    </div>
  );
}
