import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft, ClipboardList, CheckCircle2, Clock3, AlertCircle,
  CalendarDays, Edit2, Trash2, X, Save, Send, MessageSquare
} from "lucide-react";
import { format } from "date-fns";
import api, { imgUrl } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { toast } from "react-toastify";

const STATUS_COLORS = { open: "#2563EB", assigned: "#D97706", in_progress: "#7C3AED", waiting: "#475569", resolved: "#16A34A", closed: "#9CA3AF" };
const STATUS_LABELS = { open: "Open", assigned: "Assigned", in_progress: "In Progress", waiting: "Waiting", resolved: "Resolved", closed: "Closed" };
const PRIORITY_COLORS = { low: "#16A34A", medium: "#2563EB", high: "#D97706", urgent: "#DC2626" };
const ROLE_LABELS = { main_admin: "Main Admin", sub_admin: "Sub Admin", member: "Member" };

export default function MemberDashboardPage() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const { user: viewer, darkMode } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editModal, setEditModal] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [tab, setTab] = useState("tasks");
  const [adminComment, setAdminComment] = useState("");
  const [adminComments, setAdminComments] = useState([]);
  const [sendingComment, setSendingComment] = useState(false);
  const [updatingTask, setUpdatingTask] = useState(null);
  const [expandedTask, setExpandedTask] = useState(null);

  const isAdmin = viewer?.role === "main_admin";
  const t1 = darkMode ? "#e2e8f0" : "#1b2948";
  const t2 = darkMode ? "#64748b" : "#94a3b8";
  const cardBg = darkMode ? "#1c2640" : "#f8faff";
  const cardBorder = darkMode ? "#2a3550" : "#e9eef8";

  const fetchData = async () => {
    try {
      const { data: res } = await api.get(`/dashboard/member/${userId}`);
      if (res.success) {
        setData(res);
        setEditForm({
          name: res.member.name,
          email: res.member.email,
          role: res.member.role,
          isActive: res.member.isActive,
          color: res.member.color || "#3B82F6"
        });
      }
    } catch { toast.error("Failed to load member dashboard."); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, [userId]);

  // load admin comments on this member
  useEffect(() => {
    if (tab === "comments") {
      api.get("/comments", { params: { assignedMember: userId } })
        .then(({ data }) => { if (data.success) setAdminComments(data.comments); })
        .catch(() => {});
    }
  }, [tab, userId]);

  const handleSendAdminComment = async () => {
    if (!adminComment.trim()) return;
    setSendingComment(true);
    try {
      const { data } = await api.post("/comments", { text: adminComment.trim(), assignedMember: userId });
      if (data.success) {
        setAdminComments((prev) => [...prev, data.comment]);
        setAdminComment("");
        toast.success("Comment added.");
      }
    } catch (err) { toast.error(err.response?.data?.message || "Failed."); }
    finally { setSendingComment(false); }
  };

  const handleWorkflowChange = async (taskId, newStatus) => {
    setUpdatingTask(taskId);
    try {
      await api.patch(`/tasks/${taskId}`, { status: newStatus });
      setData((prev) => ({
        ...prev,
        myTasks: prev.myTasks.map((t) => t._id === taskId ? { ...t, status: newStatus } : t)
      }));
      toast.success("Status updated.");
    } catch (err) { toast.error(err.response?.data?.message || "Failed."); }
    finally { setUpdatingTask(null); }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data: res } = await api.patch(`/users/${userId}/update`, editForm);
      if (res.success) { toast.success("Member updated."); fetchData(); setEditModal(false); }
    } catch (err) { toast.error(err.response?.data?.message || "Failed."); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/users/${userId}`);
      toast.success("Member deleted.");
      navigate("/members");
    } catch (err) { toast.error(err.response?.data?.message || "Failed."); }
  };

  if (loading) return <div className="page-loading"><div className="spinner" /></div>;
  if (!data) return <div style={{ padding: 32, color: t2 }}>Member not found.</div>;

  const { member, stats, myTasks, upcomingMeetings, recentActivities, recentComments } = data;
  const progress = stats.totalTasks > 0 ? Math.round((stats.completedTasks / stats.totalTasks) * 100) : 0;

  return (
    <>
      {/* Header */}
      <div className="page-heading" style={{ flexWrap: "wrap", gap: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button className="icon-btn" onClick={() => navigate(-1)} title="Back">
            <ArrowLeft size={18} />
          </button>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            {member.profileImage ? (
              <img
                src={imgUrl(member.profileImage)}
                alt=""
                style={{ width: 48, height: 48, borderRadius: "50%", objectFit: "cover" }}
              />
            ) : (
              <div style={{
                width: 48, height: 48, borderRadius: "50%",
                background: member.color || "#3B82F6",
                display: "grid", placeItems: "center",
                fontSize: 18, fontWeight: 700, color: "white"
              }}>
                {member.name?.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div>
              <h1 style={{ margin: 0, fontSize: 20 }}>{member.name}</h1>
              <p style={{ margin: 0, fontSize: 13, color: t2 }}>
                {ROLE_LABELS[member.role]} · {member.email}
                {!member.isActive && <span style={{ marginLeft: 8, color: "#dc2626", fontWeight: 600 }}>Inactive</span>}
              </p>
            </div>
          </div>
        </div>
        {isAdmin && (
          <div style={{ display: "flex", gap: 10 }}>
            <button className="btn-primary" style={{ gap: 6 }} onClick={() => setEditModal(true)}>
              <Edit2 size={15} /> Edit Member
            </button>
            <button className="btn-danger" onClick={() => setDeleteConfirm(true)}>
              <Trash2 size={15} /> Delete
            </button>
          </div>
        )}
      </div>

      {/* Stats */}
      <section className="stats-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(140px,1fr))" }}>
        {[
          { title: "Total Tasks", value: stats.totalTasks, icon: ClipboardList, color: "blue" },
          { title: "In Progress", value: stats.inProgressTasks, icon: Clock3, color: "orange" },
          { title: "Completed", value: stats.completedTasks, icon: CheckCircle2, color: "green" },
          { title: "Overdue", value: stats.overdueTasks, icon: AlertCircle, color: "purple" },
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

      {/* Progress bar */}
      <div className="panel" style={{ marginBottom: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: t1 }}>Overall Progress</span>
          <span style={{ fontSize: 13, fontWeight: 700, color: "#2563EB" }}>{progress}%</span>
        </div>
        <div style={{ background: darkMode ? "#2a3550" : "#e2e8f0", borderRadius: 20, height: 10, overflow: "hidden" }}>
          <div style={{ width: `${progress}%`, height: "100%", background: "#2563EB", borderRadius: 20, transition: "width .4s" }} />
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 4, marginBottom: 20, borderBottom: `2px solid ${cardBorder}`, overflowX: "auto", WebkitOverflowScrolling: "touch", scrollbarWidth: "none" }}>
        {[
          { key: "tasks", label: "Tasks" },
          { key: "workflow", label: "Workflow" },
          { key: "meetings", label: "Meetings" },
          { key: "activity", label: "Activity" },
          { key: "comments", label: "Comments" },
        ].map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)} style={{
            padding: "10px 14px", border: "none", background: "none", cursor: "pointer",
            fontSize: 13, fontWeight: 600, whiteSpace: "nowrap", flexShrink: 0,
            color: tab === t.key ? "#2563EB" : t2,
            borderBottom: tab === t.key ? "2px solid #2563EB" : "2px solid transparent",
            marginBottom: -2
          }}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {tab === "tasks" && (
        <div className="panel">
          <h3 style={{ margin: "0 0 16px", fontSize: 15, color: t1 }}>All Tasks ({myTasks.length})</h3>
          {myTasks.length === 0 ? (
            <p style={{ color: t2, fontSize: 13 }}>No tasks assigned.</p>
          ) : (
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Task</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Due Date</th>
                  </tr>
                </thead>
                <tbody>
                  {myTasks.map((t) => (
                    <>
                    <tr key={t._id} style={{ cursor: "pointer" }} onClick={() => setExpandedTask(expandedTask === t._id ? null : t._id)}>
                      <td>
                        <div style={{ fontWeight: 600, fontSize: 13, color: t1, display: "flex", alignItems: "center", gap: 6 }}>
                          {t.title}
                          <span style={{ fontSize: 10, color: t2 }}>{expandedTask === t._id ? "▲" : "▼"}</span>
                        </div>
                        {expandedTask !== t._id && t.description && (
                          <div style={{ fontSize: 11, color: t2 }}>{t.description.slice(0, 60)}{t.description.length > 60 ? "..." : ""}</div>
                        )}
                      </td>
                      <td>
                        <span style={{
                          fontSize: 10, fontWeight: 700,
                          color: PRIORITY_COLORS[t.priority],
                          background: `${PRIORITY_COLORS[t.priority]}18`,
                          padding: "2px 8px", borderRadius: 20
                        }}>{t.priority}</span>
                      </td>
                      <td>
                        {isAdmin ? (
                          <select
                            value={t.status}
                            disabled={updatingTask === t._id}
                            onChange={(e) => handleWorkflowChange(t._id, e.target.value)}
                            style={{
                              fontSize: 11, fontWeight: 600, padding: "4px 8px",
                              borderRadius: 6, border: `1px solid ${STATUS_COLORS[t.status]}40`,
                              background: `${STATUS_COLORS[t.status]}12`,
                              color: STATUS_COLORS[t.status], cursor: "pointer", outline: "none"
                            }}
                          >
                            {Object.entries(STATUS_LABELS).map(([v, l]) => (
                              <option key={v} value={v}>{l}</option>
                            ))}
                          </select>
                        ) : (
                          <span style={{
                            fontSize: 11, fontWeight: 600,
                            color: STATUS_COLORS[t.status],
                            background: `${STATUS_COLORS[t.status]}18`,
                            padding: "2px 8px", borderRadius: 20
                          }}>{STATUS_LABELS[t.status]}</span>
                        )}
                      </td>
                      <td style={{ fontSize: 12, color: t.dueDate && new Date(t.dueDate) < new Date() && !["resolved","closed"].includes(t.status) ? "#dc2626" : t2 }}>
                        {t.dueDate ? format(new Date(t.dueDate), "MMM d, yyyy") : "—"}
                      </td>
                    </tr>
                    {expandedTask === t._id && t.description && (
                      <tr key={t._id + "-exp"}>
                        <td colSpan={4} style={{ background: darkMode ? "#1e293b" : "#f0f6ff", padding: "12px 16px", borderRadius: 8 }}>
                          <div style={{ fontSize: 12, fontWeight: 600, color: "#2563EB", marginBottom: 6 }}>Full Description</div>
                          <pre style={{ margin: 0, fontSize: 13, color: t1, whiteSpace: "pre-wrap", wordBreak: "break-word", fontFamily: "inherit", lineHeight: 1.6 }}>{t.description}</pre>
                        </td>
                      </tr>
                    )}
                    </>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === "workflow" && (
        <div className="panel">
          <h3 style={{ margin: "0 0 16px", fontSize: 15, color: t1, display: "flex", alignItems: "center", gap: 8 }}>
            <ClipboardList size={16} color="#2563EB" /> Workflow Board
          </h3>
          {myTasks.length === 0 ? (
            <p style={{ color: t2, fontSize: 13 }}>No tasks to show.</p>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 16 }}>
              {Object.entries(STATUS_LABELS).map(([statusKey, statusLabel]) => {
                const col = myTasks.filter((t) => t.status === statusKey);
                return (
                  <div key={statusKey} style={{ background: darkMode ? "#1e293b" : "#f8fafc", borderRadius: 12, padding: "12px 14px", border: `1px solid ${cardBorder}` }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                      <span style={{ fontSize: 11, fontWeight: 700, color: STATUS_COLORS[statusKey], textTransform: "uppercase", letterSpacing: 1 }}>{statusLabel}</span>
                      <span style={{ fontSize: 11, fontWeight: 600, color: t2, background: darkMode ? "#334155" : "#e2e8f0", borderRadius: 20, padding: "1px 7px" }}>{col.length}</span>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      {col.length === 0 && (
                        <p style={{ fontSize: 11, color: t2, textAlign: "center", padding: "10px 0" }}>—</p>
                      )}
                      {col.map((task) => (
                        <div key={task._id} style={{ background: cardBg, borderRadius: 8, padding: "10px 12px", border: `1px solid ${cardBorder}`, boxShadow: "0 1px 3px rgba(0,0,0,.06)" }}>
                          <div style={{ fontSize: 12, fontWeight: 600, color: t1, marginBottom: 4, lineHeight: 1.4 }}>{task.title}</div>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                            <span style={{ fontSize: 10, fontWeight: 700, color: PRIORITY_COLORS[task.priority], background: `${PRIORITY_COLORS[task.priority]}18`, padding: "1px 6px", borderRadius: 20 }}>
                              {task.priority}
                            </span>
                            {task.dueDate && (
                              <span style={{ fontSize: 10, color: new Date(task.dueDate) < new Date() && !["resolved","closed"].includes(task.status) ? "#dc2626" : t2 }}>
                                {format(new Date(task.dueDate), "MMM d")}
                              </span>
                            )}
                          </div>
                          {isAdmin && (
                            <select
                              value={task.status}
                              disabled={updatingTask === task._id}
                              onChange={(e) => handleWorkflowChange(task._id, e.target.value)}
                              style={{ marginTop: 8, width: "100%", fontSize: 11, fontWeight: 600, padding: "4px 8px", borderRadius: 6, border: `1px solid ${STATUS_COLORS[task.status]}40`, background: `${STATUS_COLORS[task.status]}12`, color: STATUS_COLORS[task.status], cursor: "pointer", outline: "none" }}
                            >
                              {Object.entries(STATUS_LABELS).map(([v, l]) => (
                                <option key={v} value={v}>{l}</option>
                              ))}
                            </select>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === "meetings" && (
        <div className="panel">
          <h3 style={{ margin: "0 0 16px", fontSize: 15, color: t1 }}>Upcoming Meetings ({upcomingMeetings.length})</h3>
          {upcomingMeetings.length === 0 ? (
            <p style={{ color: t2, fontSize: 13 }}>No upcoming meetings.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {upcomingMeetings.map((m) => (
                <div key={m._id} style={{ padding: "12px 16px", background: cardBg, borderRadius: 10, border: `1px solid ${cardBorder}` }}>
                  <div style={{ fontWeight: 600, fontSize: 13, color: t1 }}>{m.title}</div>
                  <div style={{ fontSize: 12, color: t2, marginTop: 4 }}>
                    <CalendarDays size={12} style={{ display: "inline", marginRight: 4 }} />
                    {format(new Date(m.date), "MMM d, yyyy · h:mm a")}
                  </div>
                  {m.location && <div style={{ fontSize: 12, color: t2, marginTop: 2 }}>📍 {m.location}</div>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "activity" && (
        <div className="panel">
          <h3 style={{ margin: "0 0 16px", fontSize: 15, color: t1 }}>Recent Activity</h3>
          {recentActivities.length === 0 ? (
            <p style={{ color: t2, fontSize: 13 }}>No recent activity.</p>
          ) : (
            <div className="activity-list">
              {recentActivities.map((a) => (
                <div className="activity-item" key={a._id}>
                  <div className="activity-icon info"><ClipboardList size={16} /></div>
                  <div className="activity-description">
                    <strong>{a.action}{a.detail ? `: ${a.detail}` : ""}</strong>
                    <p>{format(new Date(a.createdAt), "MMM d, yyyy · h:mm a")}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "comments" && (
        <div className="panel">
          <h3 style={{ margin: "0 0 16px", fontSize: 15, color: t1, display: "flex", alignItems: "center", gap: 8 }}>
            <MessageSquare size={16} color="#2563EB" /> Comments & Notes
          </h3>

          {/* Admin comment input */}
          {isAdmin && (
            <div style={{ marginBottom: 20, padding: "14px 16px", background: darkMode ? "#1e3a5f" : "#eff6ff", borderRadius: 10, border: `1px solid ${darkMode ? "#2a4a7f" : "#bfdbfe"}` }}>
              <p style={{ fontSize: 12, fontWeight: 600, color: "#2563EB", marginBottom: 8 }}>Add a note or update for {data?.member?.name}</p>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <input
                  value={adminComment}
                  onChange={(e) => setAdminComment(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") handleSendAdminComment(); }}
                  placeholder="e.g. Task A needs to be completed by Friday..."
                  style={{ flex: 1, minWidth: 0, fontSize: 13, padding: "8px 12px", borderRadius: 8, border: "1px solid #bfdbfe", outline: "none" }}
                />
                <button
                  className="btn-primary"
                  style={{ padding: "8px 14px", flexShrink: 0, display: "flex", alignItems: "center", gap: 6 }}
                  onClick={handleSendAdminComment}
                  disabled={sendingComment}
                >
                  <Send size={14} /> {sendingComment ? "..." : "Send"}
                </button>
              </div>
            </div>
          )}

          {/* Member's own comments */}
          <div style={{ marginBottom: 12 }}>
            <p style={{ fontSize: 12, fontWeight: 600, color: t2, marginBottom: 8 }}>Member's comments</p>
            {recentComments.length === 0 ? (
              <p style={{ color: t2, fontSize: 13 }}>No comments yet.</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {recentComments.map((c) => (
                  <div key={c._id} style={{ padding: "12px 16px", background: cardBg, borderRadius: 10, border: `1px solid ${cardBorder}` }}>
                    <p style={{ margin: 0, fontSize: 13, color: t1 }}>{c.text}</p>
                    <span style={{ fontSize: 11, color: t2 }}>{format(new Date(c.createdAt), "MMM d, yyyy · h:mm a")}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Admin notes added */}
          {adminComments.length > 0 && (
            <div>
              <p style={{ fontSize: 12, fontWeight: 600, color: t2, marginBottom: 8 }}>Admin notes</p>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {adminComments.map((c) => (
                  <div key={c._id} style={{ padding: "12px 16px", background: darkMode ? "#1e3a5f" : "#eff6ff", borderRadius: 10, border: `1px solid ${darkMode ? "#2a4a7f" : "#bfdbfe"}` }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                      <span style={{ fontSize: 11, fontWeight: 700, color: "#2563EB" }}>Admin</span>
                      <span style={{ fontSize: 11, color: t2 }}>{format(new Date(c.createdAt), "MMM d · h:mm a")}</span>
                    </div>
                    <p style={{ margin: 0, fontSize: 13, color: t1 }}>{c.text}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Admin Edit Modal */}
      {isAdmin && editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(false)}>
          <div className="modal modal-lg" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <h3>Edit Member</h3>
              <button className="icon-btn" onClick={() => setEditModal(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleSave} className="auth-form">
              <div className="form-group">
                <label>Name *</label>
                <input value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Email *</label>
                <input type="email" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} required />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Role</label>
                  <select value={editForm.role} onChange={(e) => setEditForm({ ...editForm, role: e.target.value })} className="filter-select" style={{ width: "100%" }}>
                    <option value="member">Member</option>
                    <option value="sub_admin">Sub Admin</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Status</label>
                  <select value={editForm.isActive ? "active" : "inactive"} onChange={(e) => setEditForm({ ...editForm, isActive: e.target.value === "active" })} className="filter-select" style={{ width: "100%" }}>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Avatar Color</label>
                <input type="color" value={editForm.color} onChange={(e) => setEditForm({ ...editForm, color: e.target.value })} style={{ width: 48, height: 36, borderRadius: 6, border: "1px solid #e2e8f0", cursor: "pointer" }} />
              </div>
              <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
                <button type="submit" className="btn-primary" disabled={saving}>
                  <Save size={15} /> {saving ? "Saving..." : "Save Changes"}
                </button>
                <button type="button" className="btn-secondary" onClick={() => setEditModal(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirm */}
      {deleteConfirm && (
        <div className="modal-overlay" onClick={() => setDeleteConfirm(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Delete Member</h3>
            <p style={{ color: t2, fontSize: 13, margin: "12px 0 20px" }}>
              Delete <strong>{member.name}</strong>? Their tasks will be unassigned. This cannot be undone.
            </p>
            <div style={{ display: "flex", gap: 10 }}>
              <button className="btn-danger" onClick={handleDelete}>Delete</button>
              <button className="btn-secondary" onClick={() => setDeleteConfirm(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
