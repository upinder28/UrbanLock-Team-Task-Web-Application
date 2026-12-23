import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Bell, ChevronDown, Settings, LogOut, Sun, Moon } from "lucide-react";
import urbanLockLogo from "../assets/URBANLOCK Green Locker Logo.png";
import { useAuth } from "../context/AuthContext";
import { useNotifications } from "../hooks/useNotifications";
import { imgUrl } from "../services/api";

export default function Navbar({ onMenuToggle }) {
  const { user, logout, darkMode, toggleDark } = useAuth();
  const navigate = useNavigate();
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const { notifications, unread, markAllRead } = useNotifications();
  const profileRef = useRef(null);
  const notifRef = useRef(null);
  const prevUnread = useRef(unread);

  useEffect(() => {
    const handler = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // auto-open panel when new notification arrives
  useEffect(() => {
    if (unread > prevUnread.current) setNotifOpen(true);
    prevUnread.current = unread;
  }, [unread]);

  const handleNotifOpen = () => {
    setNotifOpen((v) => !v);
  };

  const handleMarkAllRead = async () => {
    await markAllRead();
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const initials = user?.name?.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2) || "U";

  return (
    <header className="topbar">
      <Link to="/" className="brand" style={{ textDecoration: "none" }}>
        <img src={urbanLockLogo} alt="UrbanLock" style={{ height: 44, objectFit: "contain", maxWidth: 160 }} />
      </Link>

      <button className="mobile-menu-button" onClick={onMenuToggle} aria-label="Toggle menu">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
      </button>

      <div className="top-actions">
        <button className="notification-button" onClick={toggleDark} aria-label="Toggle dark mode" title={darkMode ? "Light mode" : "Dark mode"}>
          {darkMode ? <Sun size={21} color="#f6c76d" /> : <Moon size={21} color="white" />}
        </button>
        <div className="dropdown-wrapper" ref={notifRef}>
          <button
            className="notification-button"
            onClick={handleNotifOpen}
            aria-label="Notifications"
            style={{ position: "relative" }}
          >
            <Bell size={23} style={{ color: unread > 0 ? "#f6c76d" : "white", transition: "color .2s" }} />
            {unread > 0 && (
              <span className="notification-count" style={{ animation: "notif-pop .3s ease" }}>
                {unread > 9 ? "9+" : unread}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="dropdown-panel notification-panel" style={{ width: 320 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <strong style={{ fontSize: 14 }}>Notifications</strong>
                {unread > 0 && (
                  <button onClick={handleMarkAllRead} style={{ fontSize: 11, color: "#1765ed", background: "none", border: "none", cursor: "pointer" }}>
                    Mark all read
                  </button>
                )}
              </div>
              {notifications.length === 0 ? (
                <p style={{ color: "#8793a9", fontSize: 13 }}>No notifications.</p>
              ) : (
                <div style={{ maxHeight: 320, overflowY: "auto", display: "flex", flexDirection: "column", gap: 6 }}>
                  {notifications.slice(0, 15).map((n) => (
                    <div
                      key={n._id}
                      style={{
                        padding: "10px 12px",
                        borderRadius: 8,
                        background: n.isRead ? "#f9fafb" : "#eef4ff",
                        fontSize: 12,
                        borderLeft: n.isRead ? "3px solid transparent" : "3px solid #2563EB",
                        transition: "background .2s"
                      }}
                    >
                      <strong style={{ display: "block", color: "#1b2948", marginBottom: 2 }}>{n.title}</strong>
                      <span style={{ color: "#66738d" }}>{n.message}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="dropdown-wrapper" ref={profileRef}>
          <button className="profile-button" onClick={() => setProfileOpen(!profileOpen)}>
            {user?.profileImage ? (
              <img src={imgUrl(user.profileImage)} alt="profile" className="profile-avatar" style={{ objectFit: "cover" }} />
            ) : (
              <div className="profile-avatar">{initials}</div>
            )}
            <span className="profile-info">
              <strong>{user?.name}</strong>
              <small>{user?.role === "main_admin" ? "Main Admin" : user?.role === "sub_admin" ? "Sub Admin" : "Member"}</small>
            </span>
            <ChevronDown size={19} />
          </button>
          {profileOpen && (
            <div className="dropdown-panel profile-panel">
              <strong style={{ fontSize: 14 }}>{user?.name}</strong>
              <p style={{ fontSize: 12, marginTop: 2 }}>{user?.email}</p>
              <Link to="/settings" onClick={() => setProfileOpen(false)} style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px", marginTop: 8, borderRadius: 7, background: "#f3f6fc", color: "#14264f", textDecoration: "none", fontSize: 13, fontWeight: 600 }}>
                <Settings size={15} /> Settings
              </Link>
              <button onClick={handleLogout} style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", textAlign: "left", border: 0, background: "#fff0f0", padding: "10px", marginTop: 6, borderRadius: 7, color: "#dc2626", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
                <LogOut size={15} /> Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
