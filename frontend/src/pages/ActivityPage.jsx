import { useState, useEffect } from "react";
import { ClipboardList, Search } from "lucide-react";
import { format } from "date-fns";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

const ACTION_COLORS = {
  "Created task": "#2563EB",
  "Updated task": "#D97706",
  "Deleted task": "#DC2626",
  "Scheduled meeting": "#7C3AED",
  "Updated meeting": "#D97706",
  "Added comment": "#059669",
  "Bulk assigned task": "#2563EB",
};

export default function ActivityPage() {
  const { user, darkMode } = useAuth();
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const t1 = darkMode ? "#e2e8f0" : "#1b2948";
  const t2 = darkMode ? "#64748b" : "#66738d";
  const cardBg = darkMode ? "#1c2640" : "#f8faff";
  const cardBorder = darkMode ? "#2a3550" : "#e9eef8";

  useEffect(() => {
    api.get("/activities")
      .then(({ data }) => { if (data.success) setActivities(data.activities); })
      .finally(() => setLoading(false));
  }, []);

  const filtered = search
    ? activities.filter((a) =>
        a.action?.toLowerCase().includes(search.toLowerCase()) ||
        a.detail?.toLowerCase().includes(search.toLowerCase()) ||
        a.user?.name?.toLowerCase().includes(search.toLowerCase())
      )
    : activities;

  if (loading) return <div className="page-loading"><div className="spinner" /></div>;

  return (
    <>
      <div className="page-heading">
        <div><h1>Activity Log</h1><p>All recent actions across the workspace.</p></div>
      </div>

      <div className="panel">
        <div className="table-toolbar">
          <div className="search-box">
            <Search size={17} />
            <input
              placeholder="Search activities..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <span style={{ fontSize: 13, color: t2 }}>{filtered.length} entries</span>
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state"><ClipboardList size={32} /><p>No activity found.</p></div>
        ) : (
          <div className="activity-list">
            {filtered.map((a) => {
              const color = ACTION_COLORS[a.action] || "#2563EB";
              return (
                <div className="activity-item" key={a._id} style={{ padding: "12px 0", borderBottom: `1px solid ${cardBorder}` }}>
                  <div className="activity-icon info" style={{ background: `${color}18`, color }}>
                    <ClipboardList size={16} />
                  </div>
                  <div className="activity-description" style={{ flex: 1 }}>
                    <strong style={{ color: t1, fontSize: 13 }}>
                      {a.action}{a.detail ? `: ${a.detail}` : ""}
                    </strong>
                    <p style={{ margin: "2px 0 0", fontSize: 12, color: t2 }}>
                      by&nbsp;
                      {a.user?.profileImage ? (
                        <img src={`http://localhost:5000${a.user.profileImage}`} alt="" style={{ width: 16, height: 16, borderRadius: "50%", objectFit: "cover", verticalAlign: "middle", marginRight: 4 }} />
                      ) : (
                        <span style={{ display: "inline-block", width: 16, height: 16, borderRadius: "50%", background: a.user?.color || "#3B82F6", fontSize: 8, fontWeight: 700, color: "white", textAlign: "center", lineHeight: "16px", verticalAlign: "middle", marginRight: 4 }}>
                          {a.user?.name?.charAt(0).toUpperCase()}
                        </span>
                      )}
                      <strong style={{ color: t1 }}>{a.user?.name || "Unknown"}</strong>
                    </p>
                  </div>
                  <span className="activity-time" style={{ fontSize: 11, color: t2, whiteSpace: "nowrap" }}>
                    {format(new Date(a.createdAt), "MMM d, yyyy · h:mm a")}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
