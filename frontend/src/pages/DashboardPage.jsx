import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ClipboardList, CheckCircle2, Clock3, AlertCircle, Users, LayoutGrid, ArrowUpRight, CalendarDays, UserCheck } from "lucide-react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import { format, isToday, isTomorrow } from "date-fns";
import api, { imgUrl } from "../services/api";
import { useAuth } from "../context/AuthContext";

const COLORS = ["#10a875", "#f4ad25", "#925cf0", "#2585ed"];
const PRIORITY_COLORS = { low: "#16A34A", medium: "#2563EB", high: "#D97706", urgent: "#DC2626" };
const STATUS_COLORS = { open: "#2563EB", assigned: "#D97706", in_progress: "#7C3AED", waiting: "#475569", resolved: "#16A34A", closed: "#9CA3AF" };
const STATUS_LABELS = { open: "Open", assigned: "Assigned", in_progress: "In Progress", waiting: "Waiting", resolved: "Resolved", closed: "Closed" };

export default function DashboardPage() {
  const { user, darkMode } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [membersOverview, setMembersOverview] = useState([]);

  const t1 = darkMode ? "#e2e8f0" : "#1b2948";
  const t2 = darkMode ? "#64748b" : "#94a3b8";
  const t3 = darkMode ? "#64748b" : "#66738d";
  const cardBg = darkMode ? "#1c2640" : "#f8faff";
  const cardBorder = darkMode ? "#2a3550" : "#e9eef8";
  const iconBg = darkMode ? "#243050" : "#e2e8f0";

  useEffect(() => {
    api.get("/dashboard").then(({ data }) => { if (data.success) setData(data); }).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (user?.role === "main_admin" || user?.role === "sub_admin") {
      api.get("/dashboard/members-overview").then(({ data }) => {
        if (data.success) setMembersOverview(data.members);
      }).catch(() => {});
    }
  }, [user]);

  if (loading) return <div className="page-loading"><div className="spinner" /></div>;

  const stats = data?.stats || {};
  const meetings = data?.upcomingMeetings || [];
  const activities = data?.recentActivities || [];
  const myTasks = data?.myTasks || [];

  const isAdmin = user?.role === "main_admin";
  const isMember = user?.role === "member";

  // ─── MEMBER DASHBOARD ───────────────────────────────────────
  if (isMember) {
    const openTasks = myTasks.filter((t) => !["resolved", "closed"].includes(t.status));
    const doneTasks = myTasks.filter((t) => ["resolved", "closed"].includes(t.status));
    const overdueTasks = myTasks.filter((t) => t.dueDate && new Date(t.dueDate) < new Date() && !["resolved", "closed"].includes(t.status));
    const todayMeetings = meetings.filter((m) => isToday(new Date(m.date)));

    return (
      <>
        <div className="page-heading">
          <div>
            <h1>My Dashboard</h1>
            <p>Hello, {user?.name}! Here's your work summary.</p>
          </div>
        </div>

        {/* Member stat cards */}
        <section className="stats-grid" style={{ gridTemplateColumns: "repeat(4, minmax(0,1fr))" }}>
          {[
            { title: "My Tasks", value: myTasks.length, icon: ClipboardList, color: "blue" },
            { title: "In Progress", value: myTasks.filter((t) => t.status === "in_progress").length, icon: Clock3, color: "orange" },
            { title: "Completed", value: doneTasks.length, icon: CheckCircle2, color: "green" },
            { title: "Overdue", value: overdueTasks.length, icon: AlertCircle, color: "purple" },
          ].map((s) => {
            const Icon = s.icon;
            return (
              <div className={`stat-card ${s.color}`} key={s.title}>
                <div className="stat-card-top">
                  <div className="stat-icon"><Icon size={22} strokeWidth={2.2} color="white" /></div>
                </div>
                <div className="stat-information"><p>{s.title}</p><h2>{s.value}</h2></div>
              </div>
            );
          })}
        </section>

        <section className="dashboard-grid">
          {/* My active tasks */}
          <div className="panel">
            <div className="panel-heading">
              <h2>My Tasks</h2>
              <Link to="/tasks" className="panel-link">View All <ArrowUpRight size={17} /></Link>
            </div>
            {openTasks.length === 0 ? (
              <div className="empty-state"><CheckCircle2 size={32} /><p>All caught up! No pending tasks.</p></div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {openTasks.slice(0, 6).map((t) => (
                  <div key={t._id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 12px", background: cardBg, borderRadius: 10, border: `1px solid ${cardBorder}` }}>
                    <div style={{ width: 8, height: 8, borderRadius: "50%", background: STATUS_COLORS[t.status], flexShrink: 0 }} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: t1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.title}</div>
                      <div style={{ fontSize: 11, color: t2, marginTop: 2 }}>{STATUS_LABELS[t.status]}</div>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 3 }}>
                      <span style={{ fontSize: 10, fontWeight: 700, color: PRIORITY_COLORS[t.priority], background: `${PRIORITY_COLORS[t.priority]}18`, padding: "1px 7px", borderRadius: 20 }}>{t.priority}</span>
                      {t.dueDate && (
                        <span style={{ fontSize: 10, color: new Date(t.dueDate) < new Date() ? "#DC2626" : t2 }}>
                          Due {format(new Date(t.dueDate), "MMM d")}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Today's meetings + upcoming */}
          <div className="panel">
            <div className="panel-heading">
              <h2>My Meetings</h2>
              <Link to="/meetings" className="panel-link">View All <ArrowUpRight size={17} /></Link>
            </div>
            {meetings.length === 0 ? (
              <div className="empty-state"><CalendarDays size={32} /><p>No upcoming meetings.</p></div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {meetings.slice(0, 5).map((m) => {
                  const mDate = new Date(m.date);
                  const label = isToday(mDate) ? "Today" : isTomorrow(mDate) ? "Tomorrow" : format(mDate, "MMM d");
                  const isNow = isToday(mDate);
                  return (
                    <div key={m._id} style={{ display: "flex", gap: 12, padding: "10px 12px", background: isNow ? (darkMode ? "#1e3a5f" : "#eff6ff") : cardBg, borderRadius: 10, border: `1px solid ${isNow ? (darkMode ? "#2a4a7f" : "#bfdbfe") : cardBorder}` }}>
                      <div style={{ width: 42, height: 42, borderRadius: 10, background: isNow ? "#2563EB" : iconBg, display: "grid", placeItems: "center", flexShrink: 0 }}>
                        <CalendarDays size={18} color={isNow ? "white" : (darkMode ? "#94a3b8" : "#64748b")} />
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 600, color: t1 }}>{m.title}</div>
                        <div style={{ fontSize: 11, color: isNow ? "#60a5fa" : t2, marginTop: 2, fontWeight: isNow ? 600 : 400 }}>
                          {label} · {format(mDate, "h:mm a")}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </>
    );
  }

  // ─── ADMIN / SUB-ADMIN DASHBOARD ────────────────────────────
  const statCards = isAdmin ? [
    { title: "Total Tasks", value: stats.totalTasks ?? 0, icon: ClipboardList, color: "blue" },
    { title: "Completed", value: stats.completedTasks ?? 0, icon: CheckCircle2, color: "green" },
    { title: "In Progress", value: stats.inProgressTasks ?? 0, icon: Clock3, color: "orange" },
    { title: "Pending", value: stats.pendingTasks ?? 0, icon: AlertCircle, color: "purple" },
    { title: "Total Members", value: stats.totalUsers ?? 0, icon: Users, color: "blue" },
    { title: "Total Teams", value: stats.totalTeams ?? 0, icon: LayoutGrid, color: "green" },
    { title: "Sub-Admins", value: stats.totalSubAdmins ?? 0, icon: UserCheck, color: "orange" },
    { title: "Pending Approvals", value: stats.pendingApprovals ?? 0, icon: AlertCircle, color: "purple" },
  ] : [
    { title: "Total Tasks", value: stats.totalTasks ?? 0, icon: ClipboardList, color: "blue" },
    { title: "Completed", value: stats.completedTasks ?? 0, icon: CheckCircle2, color: "green" },
    { title: "In Progress", value: stats.inProgressTasks ?? 0, icon: Clock3, color: "orange" },
    { title: "Pending", value: stats.pendingTasks ?? 0, icon: AlertCircle, color: "purple" },
  ];

  const chartData = [
    { name: "Completed", value: stats.completedTasks || 0 },
    { name: "In Progress", value: stats.inProgressTasks || 0 },
    { name: "Pending", value: stats.pendingTasks || 0 },
    { name: "Open", value: Math.max(0, (stats.totalTasks || 0) - (stats.completedTasks || 0) - (stats.inProgressTasks || 0) - (stats.pendingTasks || 0)) },
  ].filter((d) => d.value > 0);

  const total = stats.totalTasks || 0;
  const completedPct = total > 0 ? Math.round(((stats.completedTasks || 0) / total) * 100) : 0;

  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Dashboard</h1>
          <p>Welcome back, {user?.name}!</p>
        </div>
        {isAdmin && stats.pendingApprovals > 0 && (
          <Link to="/members" className="btn-primary" style={{ textDecoration: "none", fontSize: 13 }}>
            <UserCheck size={16} /> {stats.pendingApprovals} Pending Approval{stats.pendingApprovals > 1 ? "s" : ""}
          </Link>
        )}
      </div>

      <section className="stats-grid">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          const link = stat.title === "Total Members" || stat.title === "Sub-Admins" || stat.title === "Pending Approvals" ? "/members"
            : stat.title === "Total Teams" ? "/teams"
            : "/tasks";
          return (
            <div
              className={`stat-card ${stat.color}`}
              key={stat.title}
              style={{ cursor: "pointer" }}
              onClick={() => navigate(link)}
            >
              <div className="stat-card-top">
                <div className="stat-icon"><Icon size={22} strokeWidth={2.2} color="white" /></div>
              </div>
              <div className="stat-information"><p>{stat.title}</p><h2>{stat.value}</h2></div>
            </div>
          );
        })}
      </section>

      {/* Members Overview — right after stat cards */}
      {membersOverview.length > 0 && (
        <section className="panel" style={{ marginBottom: 24 }}>
          <div className="panel-heading">
            <h2>Team Members at a Glance</h2>
            <Link to="/members" className="panel-link">View All <ArrowUpRight size={17} /></Link>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 12, marginTop: 12 }}>
            {membersOverview.map((m) => {
              const prog = m.taskStats.total > 0 ? Math.round((m.taskStats.completed / m.taskStats.total) * 100) : 0;
              const statusColor = m.workflowStatus === "Completed" ? "#16A34A" : m.workflowStatus === "In Progress" ? "#7C3AED" : m.workflowStatus === "Pending" ? "#D97706" : "#94a3b8";
              return (
                <div
                  key={m.id}
                  style={{ background: cardBg, border: `1px solid ${cardBorder}`, borderRadius: 12, padding: "14px 16px", cursor: "pointer", transition: "box-shadow .15s" }}
                  onClick={() => navigate(`/members/${m.id}`)}
                  onMouseEnter={(e) => e.currentTarget.style.boxShadow = "0 4px 14px rgba(20,38,79,.1)"}
                  onMouseLeave={(e) => e.currentTarget.style.boxShadow = "none"}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                    {m.profileImage ? (
                      <img src={imgUrl(m.profileImage)} alt="" style={{ width: 38, height: 38, borderRadius: "50%", objectFit: "cover" }} />
                    ) : (
                      <div style={{ width: 38, height: 38, borderRadius: "50%", background: m.color || "#3B82F6", display: "grid", placeItems: "center", fontSize: 14, fontWeight: 700, color: "white" }}>
                        {m.name?.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: t1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.name}</div>
                      <div style={{ fontSize: 11, color: t2 }}>{m.role === "sub_admin" ? "Sub Admin" : "Member"}</div>
                    </div>
                    <span style={{ fontSize: 10, fontWeight: 700, color: statusColor, background: `${statusColor}18`, padding: "2px 8px", borderRadius: 20, whiteSpace: "nowrap" }}>
                      {m.workflowStatus}
                    </span>
                  </div>
                  <div style={{ display: "flex", gap: 10, fontSize: 11, color: t2, marginBottom: 8 }}>
                    <span>✅ {m.taskStats.completed}</span>
                    <span>⏳ {m.taskStats.inProgress}</span>
                    <span>📋 {m.taskStats.pending}</span>
                    {m.taskStats.overdue > 0 && <span style={{ color: "#dc2626" }}>⚠ {m.taskStats.overdue} overdue</span>}
                  </div>
                  <div style={{ background: darkMode ? "#2a3550" : "#e2e8f0", borderRadius: 20, height: 6, overflow: "hidden" }}>
                    <div style={{ width: `${prog}%`, height: "100%", background: "#2563EB", borderRadius: 20 }} />
                  </div>
                  <div style={{ fontSize: 10, color: t2, textAlign: "right", marginTop: 3 }}>{prog}% complete</div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section className="dashboard-grid">
        <div className="panel">
          <div className="panel-heading">
            <h2>Task Progress</h2>
            <Link to="/tasks" className="panel-link">View All <ArrowUpRight size={17} /></Link>
          </div>
          {total === 0 ? (
            <div className="empty-state"><ClipboardList size={32} /><p>No tasks yet.</p></div>
          ) : (
            <div className="progress-content">
              <div style={{ position: "relative", width: 175, height: 175, flexShrink: 0 }}>
                <ResponsiveContainer width={175} height={175}>
                  <PieChart>
                    <Pie data={chartData} cx={82} cy={82} innerRadius={55} outerRadius={82} dataKey="value" strokeWidth={0}>
                      {chartData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(v, n) => [v, n]} />
                  </PieChart>
                </ResponsiveContainer>
                <div style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)", textAlign: "center" }}>
                  <strong style={{ fontSize: 26, color: darkMode ? "#e2e8f0" : "#111d3b" }}>{completedPct}%</strong>
                </div>
              </div>
              <div className="progress-legend">
                {[["Completed", stats.completedTasks || 0, "blue-dot"], ["In Progress", stats.inProgressTasks || 0, "orange-dot"], ["Pending", stats.pendingTasks || 0, "purple-dot"]].map(([label, val, cls]) => (
                  <div key={label}><span className={`legend-dot ${cls}`} /><span>{label}</span><strong>{val}</strong></div>
                ))}
              </div>
            </div>
          )}
          {total > 0 && completedPct >= 50 && (
            <div className="success-message"><CheckCircle2 size={20} />Great! You're on track!</div>
          )}
        </div>

        <div className="panel">
          <div className="panel-heading">
            <h2>Recent Activity</h2>
            <Link to="/activity" className="panel-link">View All <ArrowUpRight size={17} /></Link>
          </div>
          <div className="activity-list">
            {activities.length === 0 ? (
              <p className="empty-message">No recent activity.</p>
            ) : activities.slice(0, 3).map((a) => (
              <div className="activity-item" key={a._id}>
                <div className="activity-icon info"><ClipboardList size={19} /></div>
                <div className="activity-description">
                  <strong>{a.action}{a.detail ? `: ${a.detail}` : ""}</strong>
                  <p>by {a.user?.name}</p>
                </div>
                <span className="activity-time">{format(new Date(a.createdAt), "MMM d")}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bottom-grid">
        <div className="panel">
          <div className="panel-heading">
            <h2>Upcoming Meetings</h2>
            <Link to="/meetings" className="panel-link">View All <ArrowUpRight size={17} /></Link>
          </div>
          {meetings.length === 0 ? (
            <div className="empty-state"><CalendarDays size={32} /><p>No upcoming meetings.</p></div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {meetings.map((m) => (
                <div className="meeting-card" key={m._id}>
                  <div className="meeting-icon"><CalendarDays size={25} /></div>
                  <div className="meeting-details">
                    <p>{format(new Date(m.date), "MMM d, yyyy · h:mm a")}</p>
                    <strong>{m.title}</strong>
                    <div className="meeting-avatars">
                      {m.participants?.slice(0, 4).map((p) => (
                        <span key={p._id} title={p.name}>{p.name?.slice(0, 2).toUpperCase()}</span>
                      ))}
                    </div>
                  </div>
                  <Link to="/meetings" className="join-button" style={{ textDecoration: "none" }}>View</Link>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="panel" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div className="panel-heading" style={{ marginBottom: 4 }}>
            <h2>Pending Approvals</h2>
            <Link to="/members" className="panel-link">View All <ArrowUpRight size={17} /></Link>
          </div>
          {isAdmin && stats.pendingApprovals > 0 ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ padding: "14px 16px", background: darkMode ? "#2d2000" : "#fef9c3", borderRadius: 10, border: `1px solid ${darkMode ? "#4a3800" : "#fde68a"}` }}>
                <div style={{ fontSize: 28, fontWeight: 800, color: darkMode ? "#fbbf24" : "#92400e" }}>{stats.pendingApprovals}</div>
                <div style={{ fontSize: 13, color: darkMode ? "#d97706" : "#78350f", marginTop: 2 }}>member{stats.pendingApprovals > 1 ? "s" : ""} waiting for approval</div>
              </div>
              <Link to="/members" className="btn-primary" style={{ textDecoration: "none", justifyContent: "center" }}>Review Requests</Link>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ padding: "14px 16px", background: darkMode ? "#0f2d22" : "#d1fae5", borderRadius: 10, border: `1px solid ${darkMode ? "#1a4030" : "#a7f3d0"}` }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: darkMode ? "#4ade80" : "#065f46" }}>✓ No pending approvals</div>
              </div>
              <div style={{ padding: "14px 16px", background: cardBg, borderRadius: 10, border: `1px solid ${cardBorder}` }}>
                <div style={{ fontSize: 13, color: t3 }}>Total Members</div>
                <div style={{ fontSize: 24, fontWeight: 800, color: t1, marginTop: 2 }}>{stats.totalUsers ?? 0}</div>
              </div>
            </div>
          )}
        </div>
      </section>

      <footer className="dashboard-footer">© 2026 UrbanLock. All rights reserved.</footer>
    </>
  );
}
