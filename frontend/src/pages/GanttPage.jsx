import { useState, useEffect } from "react";
import { format, differenceInDays } from "date-fns";
import api from "../services/api";
import { toast } from "react-toastify";

const STATUS_COLORS = {
  open: "#2563EB", assigned: "#D97706", in_progress: "#7C3AED",
  waiting: "#475569", resolved: "#16A34A", closed: "#9CA3AF"
};
const STATUS_LABELS = {
  open: "Open", assigned: "Assigned", in_progress: "In Progress",
  waiting: "Waiting", resolved: "Resolved", closed: "Closed"
};
const PRIORITY_COLORS = { low: "#16A34A", medium: "#2563EB", high: "#D97706", urgent: "#DC2626" };

export default function GanttPage() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewTask, setViewTask] = useState(null);

  useEffect(() => {
    api.get("/tasks", { params: { limit: 200 } })
      .then(({ data }) => {
        if (data.success) setTasks(data.tasks.filter((t) => t.startDate && t.dueDate));
      })
      .catch(() => toast.error("Failed to load tasks."))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="page-loading"><div className="spinner" /></div>;

  if (tasks.length === 0) return (
    <>
      <div className="page-heading"><div><h1>Timeline</h1><p>Task schedule overview.</p></div></div>
      <div className="panel">
        <div className="empty-state" style={{ padding: 60 }}>
          <p>No tasks with start and due dates yet.</p>
          <p style={{ fontSize: 11, marginTop: 4 }}>Add start & due dates when creating tasks to see them here.</p>
        </div>
      </div>
    </>
  );

  const today = new Date();

  const getProgress = (task) => {
    const start = new Date(task.startDate);
    const end = new Date(task.dueDate);
    const total = differenceInDays(end, start) || 1;
    const elapsed = differenceInDays(today, start);
    if (["resolved", "closed"].includes(task.status)) return 100;
    return Math.min(100, Math.max(0, Math.round((elapsed / total) * 100)));
  };

  const isOverdue = (task) =>
    new Date(task.dueDate) < today && !["resolved", "closed"].includes(task.status);

  const sorted = [...tasks].sort((a, b) => new Date(a.startDate) - new Date(b.startDate));

  return (
    <>
      <div className="page-heading">
        <div><h1>Timeline</h1><p>Task schedule with progress overview.</p></div>
      </div>

      <div className="panel" style={{ padding: 0 }}>
        <table className="data-table" style={{ tableLayout: "fixed" }}>
          <thead>
            <tr>
              <th style={{ width: "28%", paddingLeft: 20 }}>Task</th>
              <th style={{ width: "13%" }}>Assigned To</th>
              <th style={{ width: "10%" }}>Priority</th>
              <th style={{ width: "10%" }}>Status</th>
              <th style={{ width: "11%" }}>Start</th>
              <th style={{ width: "11%" }}>Due</th>
              <th style={{ width: "17%" }}>Progress</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((task) => {
              const pct = getProgress(task);
              const overdue = isOverdue(task);
              const barColor = overdue ? "#DC2626" : STATUS_COLORS[task.status];

              return (
                <tr key={task._id}>
                  <td style={{ paddingLeft: 20 }}>
                    <div
                      style={{ fontWeight: 600, fontSize: 13, color: "#2563EB", cursor: "pointer", textDecoration: "underline", textDecorationColor: "#bfdbfe" }}
                      onClick={() => setViewTask(task)}
                    >{task.title}</div>
                    {task.description && (
                      <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 2 }}>
                        {task.description.slice(0, 50)}{task.description.length > 50 ? <span style={{ color: "#2563EB", fontWeight: 600, cursor: "pointer" }} onClick={() => setViewTask(task)}> · read more</span> : ""}
                      </div>
                    )}
                  </td>
                  <td>
                    {task.assignedTo ? (
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <div style={{ width: 24, height: 24, borderRadius: "50%", background: task.assignedTo.color || "#3B82F6", display: "grid", placeItems: "center", fontSize: 9, fontWeight: 700, color: "white", flexShrink: 0 }}>
                          {task.assignedTo.name?.charAt(0).toUpperCase()}
                        </div>
                        <span style={{ fontSize: 12, color: "#374151" }}>{task.assignedTo.name}</span>
                      </div>
                    ) : <span style={{ fontSize: 12, color: "#cbd5e1" }}>—</span>}
                  </td>
                  <td>
                    <span style={{ fontSize: 11, fontWeight: 700, color: PRIORITY_COLORS[task.priority], background: `${PRIORITY_COLORS[task.priority]}18`, padding: "2px 8px", borderRadius: 20 }}>
                      {task.priority}
                    </span>
                  </td>
                  <td>
                    <span style={{ fontSize: 11, fontWeight: 700, color: STATUS_COLORS[task.status], background: `${STATUS_COLORS[task.status]}18`, padding: "2px 8px", borderRadius: 20 }}>
                      {STATUS_LABELS[task.status]}
                    </span>
                  </td>
                  <td style={{ fontSize: 12, color: "#66738d" }}>{format(new Date(task.startDate), "MMM d, yyyy")}</td>
                  <td style={{ fontSize: 12, color: overdue ? "#DC2626" : "#66738d", fontWeight: overdue ? 700 : 400 }}>
                    {format(new Date(task.dueDate), "MMM d, yyyy")}
                    {overdue && <div style={{ fontSize: 10, color: "#DC2626" }}>Overdue</div>}
                  </td>
                  <td>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <div style={{ flex: 1, height: 6, background: "#f1f5f9", borderRadius: 10, overflow: "hidden" }}>
                        <div style={{ width: `${pct}%`, height: "100%", background: barColor, borderRadius: 10, transition: "width .3s" }} />
                      </div>
                      <span style={{ fontSize: 11, color: "#66738d", minWidth: 28, textAlign: "right" }}>{pct}%</span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {viewTask && (
        <div className="modal-overlay" onClick={() => setViewTask(null)}>
          <div className="modal modal-lg" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 520 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
              <h3 style={{ margin: 0, fontSize: 18, color: "#1b2948", lineHeight: 1.3, flex: 1, paddingRight: 12 }}>{viewTask.title}</h3>
              <button className="icon-btn" onClick={() => setViewTask(null)}>✕</button>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: PRIORITY_COLORS[viewTask.priority], background: `${PRIORITY_COLORS[viewTask.priority]}18`, padding: "2px 10px", borderRadius: 20 }}>{viewTask.priority}</span>
              <span style={{ fontSize: 11, fontWeight: 700, color: STATUS_COLORS[viewTask.status], background: `${STATUS_COLORS[viewTask.status]}18`, padding: "2px 10px", borderRadius: 20 }}>{STATUS_LABELS[viewTask.status]}</span>
              {viewTask.startDate && <span style={{ fontSize: 11, color: "#66738d", background: "#f1f5f9", padding: "2px 10px", borderRadius: 20 }}>Start: {format(new Date(viewTask.startDate), "MMM d, yyyy")}</span>}
              {viewTask.dueDate && <span style={{ fontSize: 11, color: "#66738d", background: "#f1f5f9", padding: "2px 10px", borderRadius: 20 }}>Due: {format(new Date(viewTask.dueDate), "MMM d, yyyy")}</span>}
              {viewTask.assignedTo && <span style={{ fontSize: 11, color: "#66738d", background: "#f1f5f9", padding: "2px 10px", borderRadius: 20 }}>👤 {viewTask.assignedTo.name}</span>}
            </div>
            {viewTask.description ? (
              <div style={{ background: "#f8fafc", borderRadius: 10, padding: "14px 16px" }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: "#2563EB", marginBottom: 8, textTransform: "uppercase", letterSpacing: 1 }}>Description</div>
                <pre style={{ margin: 0, fontSize: 13, color: "#374151", whiteSpace: "pre-wrap", wordBreak: "break-word", fontFamily: "inherit", lineHeight: 1.8 }}>{viewTask.description}</pre>
              </div>
            ) : (
              <p style={{ color: "#8793a9", fontSize: 13 }}>No description added.</p>
            )}
          </div>
        </div>
      )}
    </>
  );
}
