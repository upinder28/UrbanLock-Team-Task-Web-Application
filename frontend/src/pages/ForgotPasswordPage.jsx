import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import urbanLockLogo from "../assets/URBANLOCK Green Locker Logo.png";
import api from "../services/api";
import { toast } from "react-toastify";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [step, setStep] = useState(1); // 1 = email, 2 = new password
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post("/auth/forgot-password", { email });
      setStep(2);
    } catch (err) {
      toast.error(err.response?.data?.message || "No account found with this email.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }
    setSubmitting(true);
    try {
      await api.post("/auth/reset-password", { email, password: newPassword });
      toast.success("Password reset! Please login.");
      navigate("/login");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to reset password.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-mobile-header">
        <div className="auth-mobile-logo">
          <div className="auth-mobile-logo-icon">🔒</div>
          <span className="auth-mobile-appname">UrbanLock</span>
        </div>
        <p className="auth-mobile-tagline">Your team's command center</p>
      </div>

      <div className="auth-right" style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh" }}>
        <div className="auth-form-box">
          <img src={urbanLockLogo} alt="UrbanLock" style={{ height: 48, marginBottom: 16 }} />
          <h2>Forgot Password</h2>

          {step === 1 ? (
            <>
              <p className="auth-subtitle">Enter your registered email to continue.</p>
              <form onSubmit={handleEmailSubmit} className="auth-form">
                <div className="form-group">
                  <label>Email Address</label>
                  <input
                    type="email"
                    placeholder="you@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                <button type="submit" className="btn-primary btn-full" disabled={submitting}>
                  {submitting ? "Checking..." : "Continue"}
                </button>
              </form>
            </>
          ) : (
            <>
              <p className="auth-subtitle">Set a new password for <strong>{email}</strong></p>
              <form onSubmit={handleResetSubmit} className="auth-form">
                <div className="form-group">
                  <label>New Password</label>
                  <input
                    type="password"
                    placeholder="Min 8 characters"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    minLength={8}
                  />
                </div>
                <div className="form-group">
                  <label>Confirm Password</label>
                  <input
                    type="password"
                    placeholder="Repeat new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                  />
                </div>
                <button type="submit" className="btn-primary btn-full" disabled={submitting}>
                  {submitting ? "Saving..." : "Reset Password"}
                </button>
              </form>
            </>
          )}

          <p className="auth-switch">
            <Link to="/login">← Back to Login</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
