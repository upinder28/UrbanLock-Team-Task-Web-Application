import { useState, useRef } from "react";
import { Camera, Save, Eye, EyeOff, User, Mail, Shield, Bell, BellOff, Trash2 } from "lucide-react";
import api, { imgUrl } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { toast } from "react-toastify";

const ROLE_LABELS = { main_admin: "Main Admin", sub_admin: "Sub Admin", member: "Member" };

const defaultPrefs = { taskAssigned: true, taskCompleted: true, meetingScheduled: true, commentAdded: true, overdueTask: true };

export default function SettingsPage() {
  const { user, updateUser, darkMode } = useAuth();
  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [pwForm, setPwForm] = useState({ current: "", newPw: "", confirm: "" });
  const [showPw, setShowPw] = useState(false);
  const [savingPw, setSavingPw] = useState(false);
  const [prefs, setPrefs] = useState({ ...defaultPrefs, ...(user?.notificationPrefs || {}) });
  const [savingPrefs, setSavingPrefs] = useState(false);
  const fileRef = useRef();

  const t1 = darkMode ? "#e2e8f0" : "#1b2948";
  const t2 = darkMode ? "#64748b" : "#66738d";
  const disabledBg = darkMode ? "#1c2640" : "#f8faff";
  const disabledColor = darkMode ? "#475569" : "#8793a9";
  const infoBg = darkMode ? "#1c2640" : "#f8faff";
  const infoBorder = darkMode ? "#2a3550" : "#e2e8f0";
  const avatarBorder = darkMode ? "#2a3550" : "#e2e8f0";

  const handleProfileSave = async (e) => {
    e.preventDefault();
    if (!name.trim()) return toast.error("Name cannot be empty.");
    setSavingProfile(true);
    try {
      const fd = new FormData();
      fd.append("name", name.trim());
      const { data } = await api.patch("/users/profile", fd);
      if (data.success) { updateUser(data.user); toast.success("Profile updated."); }
    } catch (err) { toast.error(err.response?.data?.message || "Failed."); }
    finally { setSavingProfile(false); }
  };

  const handlePhotoChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("profileImage", file);
    fd.append("name", user.name);
    try {
      const { data } = await api.patch("/users/profile", fd, { headers: { "Content-Type": "multipart/form-data" } });
      if (data.success) { updateUser(data.user); toast.success("Photo updated."); }
    } catch (err) { toast.error(err.response?.data?.message || "Failed."); }
  };

  const handlePhotoDelete = async () => {
    if (!window.confirm("Remove profile picture?")) return;
    try {
      const { data } = await api.patch("/users/profile", { name: user.name, removePhoto: true });
      if (data.success) { updateUser(data.user); toast.success("Photo removed."); }
    } catch (err) { toast.error(err.response?.data?.message || "Failed."); }
  };

  const handlePasswordSave = async (e) => {
    e.preventDefault();
    if (pwForm.newPw.length < 8) return toast.error("Password must be at least 8 characters.");
    if (pwForm.newPw !== pwForm.confirm) return toast.error("Passwords do not match.");
    setSavingPw(true);
    try {
      const { data } = await api.patch("/users/profile", { currentPassword: pwForm.current, newPassword: pwForm.newPw });
      if (data.success) { toast.success("Password changed."); setPwForm({ current: "", newPw: "", confirm: "" }); }
    } catch (err) { toast.error(err.response?.data?.message || "Failed."); }
    finally { setSavingPw(false); }
  };

  const handlePrefToggle = (key) => {
    setPrefs((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handlePrefsSave = async () => {
    setSavingPrefs(true);
    try {
      const { data } = await api.patch("/users/notification-prefs", prefs);
      if (data.success) { updateUser({ notificationPrefs: data.notificationPrefs }); toast.success("Notification preferences saved."); }
    } catch (err) { toast.error(err.response?.data?.message || "Failed."); }
    finally { setSavingPrefs(false); }
  };

  const initials = user?.name?.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2) || "U";

  const ToggleRow = ({ label, desc, keyName }) => (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 0", borderBottom: `1px solid ${infoBorder}` }}>
      <div>
        <div style={{ fontSize: 13, fontWeight: 600, color: t1 }}>{label}</div>
        <div style={{ fontSize: 11, color: t2 }}>{desc}</div>
      </div>
      <button
        onClick={() => handlePrefToggle(keyName)}
        style={{
          width: 44, height: 24, borderRadius: 20, border: "none", cursor: "pointer",
          background: prefs[keyName] ? "#2563EB" : (darkMode ? "#2a3550" : "#e2e8f0"),
          position: "relative", transition: "background .2s", flexShrink: 0
        }}
      >
        <span style={{
          position: "absolute", top: 3, left: prefs[keyName] ? 22 : 3,
          width: 18, height: 18, borderRadius: "50%", background: "white",
          transition: "left .2s", display: "block"
        }} />
      </button>
    </div>
  );

  return (
    <>
      <div className="page-heading">
        <div><h1>Settings</h1><p>Manage your profile and account preferences.</p></div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 22 }} className="settings-grid">

        {/* Profile Card */}
        <div className="panel">
          <h3 style={{ margin: "0 0 20px", color: t1, fontSize: 16, display: "flex", alignItems: "center", gap: 8 }}>
            <User size={18} color="#2563EB" /> Profile Information
          </h3>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginBottom: 24 }}>
            <div style={{ position: "relative" }}>
              {user?.profileImage ? (
                <img src={imgUrl(user.profileImage)} alt="profile" style={{ width: 90, height: 90, borderRadius: "50%", objectFit: "cover", border: `3px solid ${avatarBorder}` }} />
              ) : (
                <div style={{ width: 90, height: 90, borderRadius: "50%", background: user?.color || "#3B82F6", display: "grid", placeItems: "center", fontSize: 28, fontWeight: 800, color: "white", border: `3px solid ${avatarBorder}` }}>
                  {initials}
                </div>
              )}
              <button
                onClick={() => fileRef.current?.click()}
                title="Change photo"
                style={{ position: "absolute", bottom: 0, right: 0, width: 28, height: 28, borderRadius: "50%", background: "#2563EB", border: "2px solid white", display: "grid", placeItems: "center", cursor: "pointer" }}
              >
                <Camera size={13} color="white" />
              </button>
              <input ref={fileRef} type="file" style={{ display: "none" }} accept="image/jpeg,image/png,image/webp" onChange={handlePhotoChange} />
            </div>
            <p style={{ margin: "10px 0 2px", fontWeight: 700, fontSize: 15, color: t1 }}>{user?.name}</p>
            <span className="badge badge-blue" style={{ fontSize: 11 }}>{ROLE_LABELS[user?.role]}</span>
            <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
              <button type="button" onClick={() => fileRef.current?.click()} style={{ fontSize: 12, padding: "5px 12px", borderRadius: 8, border: "1px solid #2563EB", background: "transparent", color: "#2563EB", cursor: "pointer", display: "flex", alignItems: "center", gap: 5 }}>
                <Camera size={12} /> Change Photo
              </button>
              {user?.profileImage && (
                <button type="button" onClick={handlePhotoDelete} style={{ fontSize: 12, padding: "5px 12px", borderRadius: 8, border: "1px solid #dc2626", background: "transparent", color: "#dc2626", cursor: "pointer", display: "flex", alignItems: "center", gap: 5 }}>
                  <Trash2 size={12} /> Remove
                </button>
              )}
            </div>
          </div>
          <form onSubmit={handleProfileSave} className="auth-form">
            <div className="form-group">
              <label>Full Name</label>
              <input value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="form-group">
              <label>Email Address</label>
              <input value={user?.email || ""} disabled style={{ background: disabledBg, color: disabledColor }} />
              <span style={{ fontSize: 11, color: t2, marginTop: 4, display: "block" }}>Email change — contact your admin.</span>
            </div>
            <div className="form-group">
              <label>Role</label>
              <input value={ROLE_LABELS[user?.role] || ""} disabled style={{ background: disabledBg, color: disabledColor }} />
            </div>
            <button type="submit" className="btn-primary" disabled={savingProfile} style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <Save size={15} /> {savingProfile ? "Saving..." : "Save Changes"}
            </button>
          </form>
        </div>

        {/* Password Card */}
        <div className="panel">
          <h3 style={{ margin: "0 0 20px", color: t1, fontSize: 16, display: "flex", alignItems: "center", gap: 8 }}>
            <Shield size={18} color="#2563EB" /> Change Password
          </h3>
          <form onSubmit={handlePasswordSave} className="auth-form">
            <div className="form-group">
              <label>Current Password</label>
              <div className="input-with-icon">
                <input type={showPw ? "text" : "password"} value={pwForm.current} onChange={(e) => setPwForm({ ...pwForm, current: e.target.value })} placeholder="Current password" required />
                <button type="button" className="pw-toggle" onClick={() => setShowPw(!showPw)}>{showPw ? <EyeOff size={17} /> : <Eye size={17} />}</button>
              </div>
            </div>
            <div className="form-group">
              <label>New Password</label>
              <input type="password" value={pwForm.newPw} onChange={(e) => setPwForm({ ...pwForm, newPw: e.target.value })} placeholder="Min. 8 characters" required />
            </div>
            <div className="form-group">
              <label>Confirm New Password</label>
              <input type="password" value={pwForm.confirm} onChange={(e) => setPwForm({ ...pwForm, confirm: e.target.value })} placeholder="Repeat new password" required />
            </div>
            <button type="submit" className="btn-primary" disabled={savingPw} style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <Save size={15} /> {savingPw ? "Saving..." : "Change Password"}
            </button>
          </form>

          <div style={{ marginTop: 24, padding: "16px", background: infoBg, borderRadius: 10, border: `1px solid ${infoBorder}` }}>
            <h4 style={{ margin: "0 0 8px", fontSize: 13, color: t1, display: "flex", alignItems: "center", gap: 6 }}>
              <Mail size={14} color="#2563EB" /> Account Information
            </h4>
            <div style={{ fontSize: 12, color: t2, display: "flex", flexDirection: "column", gap: 6 }}>
              <div><strong style={{ color: t1 }}>Email:</strong> {user?.email}</div>
              <div><strong style={{ color: t1 }}>Role:</strong> {ROLE_LABELS[user?.role]}</div>
              <div><strong style={{ color: t1 }}>Status:</strong> <span style={{ color: "#16A34A" }}>Active</span></div>
            </div>
          </div>
        </div>

        {/* Notification Preferences — full width */}
        <div className="panel" style={{ gridColumn: "1 / -1" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
            <h3 style={{ margin: 0, color: t1, fontSize: 16, display: "flex", alignItems: "center", gap: 8 }}>
              <Bell size={18} color="#2563EB" /> Notification Preferences
            </h3>
            <button className="btn-primary" onClick={handlePrefsSave} disabled={savingPrefs} style={{ fontSize: 12, padding: "6px 16px", display: "flex", alignItems: "center", gap: 6 }}>
              <Save size={13} /> {savingPrefs ? "Saving..." : "Save Preferences"}
            </button>
          </div>

          <ToggleRow keyName="taskAssigned" label="Task Assigned" desc="When a task is assigned to you" />
          <ToggleRow keyName="taskCompleted" label="Task Completed" desc="When a team member completes a task" />
          <ToggleRow keyName="meetingScheduled" label="Meeting Scheduled" desc="When you are added to a meeting" />
          <ToggleRow keyName="commentAdded" label="New Comment" desc="When someone comments on a task or meeting" />
          <ToggleRow keyName="overdueTask" label="Overdue Task Alert" desc="When an assigned task passes its due date" />
        </div>
      </div>
    </>
  );
}
