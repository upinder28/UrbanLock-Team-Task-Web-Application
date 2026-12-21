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
  const [dragging, setDragging] = useState(null);
  const [dragOver, setDragOver] = useState(null);

  const cardBg = darkMode ? "#1c2640" : "white";
  const cardBorder = darkMode ? "#2a3550" : "#e9eef8";
  const cardDraggingBg = darkMode ? "#243050" : "#f1f5f9";
  const colBg = darkMode ? "#161e2e" : "white";
  const titleColor = darkMode ? "#e2e8f0" : "#1b2948";
  const descColor = darkMode ? "#64748b" : "#8793a9";
  const assigneeColor = darkMode ? "#64748b" : "#66738d";
  const dropBorderColor = darkMode ? "#2a3550" : "#e2e8f0";
  const dropTextColor = darkMode ? "#475569" : "#cbd5e1";
  const badgeBg = darkMode ? "rgba(255,255,255,0.08)" : undefined;

  const fetchTasks = async () => {
    try {
      const { data } = await api.get("/tasks", { params: { limit: 200 } });
      if (data.success) setTasks(data.tasks);
    } catch { toast.error("Failed to load tasks."); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchTasks(); }, []);

  const handleDragStart = (e, task) => {
    setDragging(task);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDrop = async (e, status) => {
    e.preventDefault();
    if (!dragging || dragging.status === status) { setDragging(null); setDragOver(null); return; }
    if (user?.role === "member" && String(dragging.assignedTo?._id || dragging.assignedTo?.id) !== String(user?.id)) {
      toast.error("You can only move your own tasks.");
      setDragging(null); setDragOver(null); return;
    }
    try {
      await api.patch(`/tasks/${dragging._id}`, { status });
      setTasks((prev) => prev.map((t) => t._id === dragging._id ? { ...t, status } : t));
    } catch (err) { toast.error(err.response?.data?.message || "Failed."); }
    finally { setDragging(null); setDragOver(null); }
  };

  if (loading) return <div className="page-loading"><div className="spinner" /></div>;

  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Workflow</h1>
          <p>Drag task cards between columns to update their status.</p>
        </div>
      </div>

      <div className="workflow-grid">
        {COLUMNS.map((col) => {
          const colTasks = tasks.filter((t) => t.status === col.key);
          const isOver = dragOver === col.key;
          return (
            <div
              key={col.key}
              className="workflow-col"
              style={{ borderTop: `3px solid ${col.color}`, background: isOver ? (darkMode ? col.darkBg : col.bg) : colBg }}
              onDragOver={(e) => { e.preventDefault(); setDragOver(col.key); }}
              onDragLeave={() => setDragOver(null)}
              onDrop={(e) => handleDrop(e, col.key)}
            >
              {/* Column header */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                  <span style={{ width: 8, height: 8, borderRadius: "50%", background: col.color, display: "inline-block" }} />
                  <span style={{ fontWeight: 700, fontSize: 13, color: titleColor }}>{col.label}</span>
                </div>
                <span style={{ background: darkMode ? col.darkBg : col.bg, color: col.color, borderRadius: 20, padding: "1px 9px", fontSize: 11, fontWeight: 700 }}>
                  {colTasks.length}
                </span>
              </div>

              {/* Cards */}
              <div style={{ display: "flex", flexDirection: "column", gap: 8, minHeight: 60 }}>
                {colTasks.length === 0 ? (
                  <div style={{ textAlign: "center", color: dropTextColor, fontSize: 12, padding: "18px 0", border: `2px dashed ${dropBorderColor}`, borderRadius: 8 }}>
                    Drop here
                  </div>
                ) : colTasks.map((task) => (
                  <div
                    key={task._id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, task)}
                    onDragEnd={() => { setDragging(null); setDragOver(null); }}
                    style={{
                      background: dragging?._id === task._id ? cardDraggingBg : cardBg,
                      border: `1px solid ${cardBorder}`,
                      borderRadius: 10,
                      padding: "11px 12px",
                      cursor: "grab",
                      opacity: dragging?._id === task._id ? 0.5 : 1,
                      boxShadow: darkMode ? "0 1px 4px rgba(0,0,0,.2)" : "0 1px 4px rgba(20,38,79,.06)",
                      transition: "box-shadow .15s",
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.boxShadow = darkMode ? "0 4px 12px rgba(0,0,0,.3)" : "0 4px 12px rgba(20,38,79,.1)"}
                    onMouseLeave={(e) => e.currentTarget.style.boxShadow = darkMode ? "0 1px 4px rgba(0,0,0,.2)" : "0 1px 4px rgba(20,38,79,.06)"}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 6, marginBottom: 6 }}>
                      <span style={{ fontWeight: 600, fontSize: 12, color: titleColor, lineHeight: 1.4 }}>{task.title}</span>
                      <span style={{ fontSize: 9, fontWeight: 700, color: PRIORITY_COLORS[task.priority], background: badgeBg || `${PRIORITY_COLORS[task.priority]}18`, padding: "2px 6px", borderRadius: 20, whiteSpace: "nowrap", flexShrink: 0 }}>
                        {task.priority}
                      </span>
                    </div>
                    {task.description && (
                      <p style={{ fontSize: 11, color: descColor, margin: "0 0 8px", lineHeight: 1.4 }}>
                        {task.description.slice(0, 60)}{task.description.length > 60 ? "…" : ""}
                      </p>
                    )}
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      {task.assignedTo ? (
                        <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                          <div style={{ width: 20, height: 20, borderRadius: "50%", background: task.assignedTo.color || "#3B82F6", display: "grid", placeItems: "center", fontSize: 8, fontWeight: 700, color: "white" }}>
                            {task.assignedTo.name?.charAt(0).toUpperCase()}
                          </div>
                          <span style={{ fontSize: 10, color: assigneeColor }}>{task.assignedTo.name}</span>
                        </div>
                      ) : <span style={{ fontSize: 10, color: dropTextColor }}>Unassigned</span>}
                      {task.dueDate && (
                        <span style={{ fontSize: 10, color: new Date(task.dueDate) < new Date() ? "#dc2626" : (darkMode ? "#64748b" : "#94a3b8") }}>
                          {format(new Date(task.dueDate), "MMM d")}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
