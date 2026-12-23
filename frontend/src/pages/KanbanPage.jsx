import { useState, useEffect } from "react";
import { format } from "date-fns";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { toast } from "react-toastify";

const COLUMNS = [
  { key: "open",        label: "Open",        color: "#2563EB", bg: "#dbeafe",  darkBg: "#1e3a5f" },
  { key: "assigned",    label: "Assigned",    color: "#D97706", bg: "#fef3c7",  darkBg: "#2d1f0a" },
  { key: "in_progress", label: "In Progress", color: "#7C3AED", bg: "#ede9fe",  darkBg: "#1e1040" },
  { key: "waiting",     label: "Waiting",     color: "#475569", bg: "#f1f5f9",  darkBg: "#1c2640" },
  { key: "resolved",    label: "Resolved",    color: "#059669", bg: "#d1fae5",  darkBg: "#0f2d22" },
  { key: "closed",      label: "Closed",      color: "#6B7280", bg: "#f3f4f6",  darkBg: "#1c2640" },
];

const PRIORITY_COLORS = { low: "#16A34A", medium: "#2563EB", high: "#D97706", urgent: "#DC2626" };

export default function KanbanPage() {
  const { user, darkMode } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(null);
  const [viewTask, setViewTask] = useState(null);
  const [viewAllCol, setViewAllCol] = useState(null); // { col, tasks }

  const cardBg = darkMode ? "#1c2640" : "white";
  const cardBorder = darkMode ? "#2a3550" : "#e9eef8";
  const colBg = darkMode ? "#161e2e" : "#f8faff";
  const titleColor = darkMode ? "#e2e8f0" : "#1b2948";
  const descColor = darkMode ? "#64748b" : "#8793a9";
  const assigneeColor = darkMode ? "#64748b" : "#66738d";

  const fetchTasks = async () => {
    try {
      const { data } = await api.get("/tasks", { params: { limit: 200 } });
      if (data.success) setTasks(data.tasks);
    } catch { toast.error("Failed to load tasks."); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchTasks(); }, []);

  const handleStatusChange = async (task, newStatus) => {
    if (task.status === newStatus) return;

    // Members can only update their own tasks
    if (user?.role === "member" && String(task.assignedTo?._id || task.assignedTo) !== String(user?.id)) {
      toast.error("You can only update your own tasks.");
      return;
    }

    setUpdating(task._id);
    try {
      await api.patch(`/tasks/${task._id}`, { status: newStatus });
      setTasks((prev) => prev.map((t) => t._id === task._id ? { ...t, status: newStatus } : t));
      toast.success("Status updated.");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update status.");
    } finally {
      setUpdating(null);
    }
  };

  if (loading) return <div className="page-loading"><div className="spinner" /></div>;

  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Workflow</h1>
          <p>Update task status using the dropdown on each card.</p>
        </div>
      </div>

      <div className="workflow-grid">
        {COLUMNS.map((col) => {
          const colTasks = tasks.filter((t) => t.status === col.key);
          return (
            <div
              key={col.key}
              className="workflow-col"
              style={{ borderTop: `3px solid ${col.color}`, background: colBg }}
            >
              {/* Column header */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                  <span style={{ width: 8, height: 8, borderRadius: "50%", background: col.color, display: "inline-block" }} />
                  <span style={{ fontWeight: 700, fontSize: 13, color: titleColor }}>{col.label}</span>
                </div>
                <span
                  onClick={() => colTasks.length > 0 && setViewAllCol({ col, tasks: colTasks })}
                  style={{ background: darkMode ? col.darkBg : col.bg, color: col.color, borderRadius: 20, padding: "1px 9px", fontSize: 11, fontWeight: 700, cursor: colTasks.length > 0 ? "pointer" : "default", textDecoration: colTasks.length > 0 ? "underline" : "none" }}
                >
                  {colTasks.length}
                </span>
              </div>

              {/* Cards */}
              <div style={{ display: "flex", flexDirection: "column", gap: 8, minHeight: 60 }}>
                {colTasks.length === 0 ? (
                  <div style={{
                    textAlign: "center", color: darkMode ? "#475569" : "#cbd5e1",
                    fontSize: 12, padding: "18px 0",
                    border: `2px dashed ${darkMode ? "#2a3550" : "#e2e8f0"}`,
                    borderRadius: 8
                  }}>
                    No tasks
                  </div>
                ) : colTasks.slice(0, 2).map((task) => (
                  <div
                    key={task._id}
                    style={{
                      background: cardBg,
                      border: `1px solid ${cardBorder}`,
                      borderRadius: 10,
                      padding: "11px 12px",
                      boxShadow: darkMode ? "0 1px 4px rgba(0,0,0,.2)" : "0 1px 4px rgba(20,38,79,.06)",
                      opacity: updating === task._id ? 0.6 : 1,
                      transition: "opacity .2s"
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 6, marginBottom: 8 }}>
                      <span style={{ fontWeight: 600, fontSize: 12, color: titleColor, lineHeight: 1.4 }}>{task.title}</span>
                      <span style={{
                        fontSize: 9, fontWeight: 700, color: PRIORITY_COLORS[task.priority],
                        background: `${PRIORITY_COLORS[task.priority]}18`,
                        padding: "2px 6px", borderRadius: 20, whiteSpace: "nowrap", flexShrink: 0
                      }}>
                        {task.priority}
                      </span>
                    </div>
                    {task.description && (
                      <p style={{ fontSize: 11, color: descColor, margin: "0 0 8px", lineHeight: 1.4, overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 1, WebkitBoxOrient: "vertical" }}>
                        {task.description.slice(0, 60)}
                        {task.description.length > 60 && (
                          <span style={{ color: "#2563EB", fontWeight: 600, cursor: "pointer" }} onClick={() => setViewTask(task)}> · read more</span>
                        )}
                      </p>
                    )}

                    {/* Status dropdown — replaces drag & drop */}
                    <select
                      value={task.status}
                      disabled={updating === task._id}
                      onChange={(e) => handleStatusChange(task, e.target.value)}
                      style={{
                        width: "100%",
                        fontSize: 11,
                        fontWeight: 600,
                        padding: "4px 8px",
                        borderRadius: 6,
                        border: `1px solid ${col.color}40`,
                        background: darkMode ? col.darkBg : col.bg,
                        color: col.color,
                        cursor: "pointer",
                        marginBottom: 8,
                        outline: "none"
                      }}
                    >
                      {COLUMNS.map((c) => (
                        <option key={c.key} value={c.key}>{c.label}</option>
                      ))}
                    </select>

                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      {task.assignedTo ? (
                        <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                          <div style={{
                            width: 20, height: 20, borderRadius: "50%",
                            background: task.assignedTo.color || "#3B82F6",
                            display: "grid", placeItems: "center",
                            fontSize: 8, fontWeight: 700, color: "white"
                          }}>
                            {task.assignedTo.name?.charAt(0).toUpperCase()}
                          </div>
                          <span style={{ fontSize: 10, color: assigneeColor }}>{task.assignedTo.name}</span>
                        </div>
                      ) : <span style={{ fontSize: 10, color: darkMode ? "#475569" : "#cbd5e1" }}>Unassigned</span>}
                      {task.dueDate && (
                        <span style={{
                          fontSize: 10,
                          color: new Date(task.dueDate) < new Date() ? "#dc2626" : (darkMode ? "#64748b" : "#94a3b8")
                        }}>
                          {format(new Date(task.dueDate), "MMM d")}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
                {colTasks.length > 2 && (
                  <button
                    onClick={() => setViewAllCol({ col, tasks: colTasks })}
                    style={{ width: "100%", padding: "7px", borderRadius: 8, border: `1px dashed ${col.color}`, background: "transparent", color: col.color, fontSize: 12, fontWeight: 600, cursor: "pointer" }}
                  >
                    View All ({colTasks.length}) ▼
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {viewAllCol && (
        <div className="modal-overlay" onClick={() => setViewAllCol(null)}>
          <div className="modal modal-lg" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 540 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h3 style={{ margin: 0, fontSize: 17, color: viewAllCol.col.color }}>
                {viewAllCol.col.label} <span style={{ fontSize: 13, color: "#8793a9", fontWeight: 400 }}>({viewAllCol.tasks.length} tasks)</span>
              </h3>
              <button className="icon-btn" onClick={() => setViewAllCol(null)}>✕</button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10, maxHeight: 420, overflowY: "auto" }}>
              {viewAllCol.tasks.map((t) => (
                <div key={t._id} style={{ padding: "12px 14px", background: "#f8fafc", borderRadius: 10, border: "1px solid #e2e8f0" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                    <span style={{ fontWeight: 600, fontSize: 13, color: "#1b2948", flex: 1 }}>{t.title}</span>
                    <span style={{ fontSize: 10, fontWeight: 700, color: PRIORITY_COLORS[t.priority], background: `${PRIORITY_COLORS[t.priority]}18`, padding: "2px 8px", borderRadius: 20, flexShrink: 0 }}>{t.priority}</span>
                  </div>
                  {t.description && (
                    <p style={{ margin: "6px 0 0", fontSize: 12, color: "#64748b", lineHeight: 1.5 }}>
                      {t.description.slice(0, 100)}{t.description.length > 100 && <span style={{ color: "#2563EB", cursor: "pointer", fontWeight: 600 }} onClick={() => { setViewAllCol(null); setViewTask(t); }}> · read more</span>}
                    </p>
                  )}
                  <div style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
                    {t.assignedTo && <span style={{ fontSize: 11, color: "#64748b" }}>👤 {t.assignedTo.name}</span>}
                    {t.dueDate && <span style={{ fontSize: 11, color: "#64748b" }}>📅 {format(new Date(t.dueDate), "MMM d, yyyy")}</span>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {viewTask && (
        <div className="modal-overlay" onClick={() => setViewTask(null)}>
          <div className="modal modal-lg" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 500 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
              <h3 style={{ margin: 0, fontSize: 17, color: "#1b2948", flex: 1, paddingRight: 10 }}>{viewTask.title}</h3>
              <button className="icon-btn" onClick={() => setViewTask(null)}>✕</button>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: PRIORITY_COLORS[viewTask.priority], background: `${PRIORITY_COLORS[viewTask.priority]}18`, padding: "2px 10px", borderRadius: 20 }}>{viewTask.priority}</span>
              {viewTask.dueDate && <span style={{ fontSize: 11, color: "#66738d", background: "#f1f5f9", padding: "2px 10px", borderRadius: 20 }}>Due: {format(new Date(viewTask.dueDate), "MMM d, yyyy")}</span>}
              {viewTask.assignedTo && <span style={{ fontSize: 11, color: "#66738d", background: "#f1f5f9", padding: "2px 10px", borderRadius: 20 }}>👤 {viewTask.assignedTo.name}</span>}
            </div>
            <div style={{ background: "#f8fafc", borderRadius: 10, padding: "14px 16px" }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#2563EB", marginBottom: 8, textTransform: "uppercase", letterSpacing: 1 }}>Description</div>
              <pre style={{ margin: 0, fontSize: 13, color: "#374151", whiteSpace: "pre-wrap", wordBreak: "break-word", fontFamily: "inherit", lineHeight: 1.8 }}>{viewTask.description}</pre>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
