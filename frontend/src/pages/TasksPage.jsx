import { useState, useEffect } from "react";
import { Plus, Search, Edit2, Trash2, X } from "lucide-react";
import { format } from "date-fns";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { toast } from "react-toastify";
import { getSocket } from "../hooks/useSocket";

const PRIORITY_COLORS = { low: "badge-green", medium: "badge-blue", high: "badge-yellow", urgent: "badge-red" };
const STATUS_COLORS = { open: "badge-blue", assigned: "badge-yellow", in_progress: "badge-orange", waiting: "badge-purple", resolved: "badge-green", closed: "badge-gray" };
const STATUS_LABELS = { open: "Open", assigned: "Assigned", in_progress: "In Progress", waiting: "Waiting", resolved: "Resolved", closed: "Closed" };

const emptyForm = { title: "", description: "", assignedTo: "", priority: "medium", startDate: "", dueDate: "" };

export default function TasksPage() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterPriority, setFilterPriority] = useState("");
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const canManage = user?.role !== "member";

  const fetchTasks = async () => {
    try {
      const { data } = await api.get("/tasks");
      if (data.success) setTasks(data.tasks);
    } catch { toast.error("Failed to load tasks."); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchTasks(); }, []);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;
    const handler = () => fetchTasks();
    socket.on("task_updated", handler);
    socket.on("task_created", handler);
    socket.on("task_deleted", handler);
    return () => {
      socket.off("task_updated", handler);
      socket.off("task_created", handler);
      socket.off("task_deleted", handler);
    };
  }, []);

  useEffect(() => {
    if (canManage) {
      api.get("/users/members").then(({ data }) => {
        if (data.success) setMembers(data.users);
      }).catch(() => {});
    }
  }, [user]);

  const openCreate = () => { setForm(emptyForm); setModal("create"); };
  const openEdit = (t) => {
    setForm({
      title: t.title,
      description: t.description || "",
      assignedTo: t.assignedTo?.id || t.assignedTo?._id || "",
      priority: t.priority,
      startDate: t.startDate ? t.startDate.slice(0, 10) : "",
      dueDate: t.dueDate ? t.dueDate.slice(0, 10) : "",
    });
    setModal(t);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title: form.title,
        description: form.description,
        assignedTo: form.assignedTo || null,
        priority: form.priority,
        startDate: form.startDate || null,
        dueDate: form.dueDate || null,
        status: form.assignedTo ? "assigned" : "open",
      };
      if (modal === "create") {
        const { data } = await api.post("/tasks", payload);
        if (data.success) { toast.success("Task created."); setModal(null); }
      } else {
        const { data } = await api.patch(`/tasks/${modal._id}`, payload);
        if (data.success) { toast.success("Task updated."); setModal(null); }
      }
      fetchTasks();
    } catch (err) { toast.error(err.response?.data?.message || "Failed."); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/tasks/${id}`);
      toast.success("Task deleted.");
      fetchTasks();
      setDeleteConfirm(null);
    } catch (err) { toast.error(err.response?.data?.message || "Failed."); }
  };

  const handleStatusChange = async (task, status) => {
    try {
      await api.patch(`/tasks/${task._id}`, { status });
      setTasks((prev) => prev.map((t) => t._id === task._id ? { ...t, status } : t));
    } catch (err) { toast.error(err.response?.data?.message || "Failed."); }
  };

  if (loading) return <div className="page-loading"><div className="spinner" /></div>;

  return (
    <>
      <div className="page-heading">
        <div><h1>Tasks</h1><p>{canManage ? "Manage and assign tasks." : "Your assigned tasks."}</p></div>
        {canManage && <button className="btn-primary" onClick={openCreate}><Plus size={17} /> Create Task</button>}
      </div>

      <div className="panel">
        <div className="table-toolbar">
          <div className="search-box">
            <Search size={17} />
            <input placeholder="Search tasks..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <select className="filter-select" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
              <option value="">All Status</option>
              {Object.entries(STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
            <select className="filter-select" value={filterPriority} onChange={(e) => setFilterPriority(e.target.value)}>
              <option value="">All Priority</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>
        </div>

        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Task</th>
                {canManage && <th>Assigned To</th>}
                <th>Priority</th>
                <th>Status</th>
                <th>Due Date</th>
                {canManage && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {tasks.filter((t) => {
                const q = search.toLowerCase();
                const matchSearch = !q || t.title?.toLowerCase().includes(q) || t.description?.toLowerCase().includes(q) || t.assignedTo?.name?.toLowerCase().includes(q);
                const matchStatus = !filterStatus || t.status === filterStatus;
                const matchPriority = !filterPriority || t.priority === filterPriority;
                return matchSearch && matchStatus && matchPriority;
              }).length === 0 ? (
                <tr><td colSpan={canManage ? 6 : 4} style={{ textAlign: "center", padding: 32, color: "#8793a9" }}>No tasks found.</td></tr>
              ) : (
                tasks.filter((t) => {
                  const q = search.toLowerCase();
                  const matchSearch = !q || t.title?.toLowerCase().includes(q) || t.description?.toLowerCase().includes(q) || t.assignedTo?.name?.toLowerCase().includes(q);
                  const matchStatus = !filterStatus || t.status === filterStatus;
                  const matchPriority = !filterPriority || t.priority === filterPriority;
                  return matchSearch && matchStatus && matchPriority;
                }).map((t) => (
                  <tr key={t._id}>
                    <td>
                      <div style={{ fontWeight: 600, color: "#1b2948", fontSize: 13 }}>{t.title}</div>
                      {t.description && <div style={{ color: "#8793a9", fontSize: 11, marginTop: 2 }}>{t.description.slice(0, 60)}{t.description.length > 60 ? "..." : ""}</div>}
                    </td>
                    {canManage && (
                      <td>
                        {t.assignedTo ? (
                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <div style={{ width: 28, height: 28, borderRadius: "50%", background: t.assignedTo.color || "#3B82F6", display: "grid", placeItems: "center", fontSize: 11, fontWeight: 700, color: "white", flexShrink: 0 }}>
                              {t.assignedTo.name?.charAt(0).toUpperCase()}
                            </div>
                            <span style={{ fontSize: 13, color: "#374151" }}>{t.assignedTo.name}</span>
                          </div>
                        ) : <span style={{ fontSize: 13, color: "#8793a9" }}>—</span>}
                      </td>
                    )}
                    <td><span className={`badge ${PRIORITY_COLORS[t.priority]}`}>{t.priority}</span></td>
                    <td>
                      {user?.role === "member" ? (
                        <select className="filter-select" style={{ fontSize: 12, padding: "4px 8px" }} value={t.status}
                          onChange={(e) => handleStatusChange(t, e.target.value)}>
                          {Object.entries(STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                        </select>
                      ) : (
                        <span className={`badge ${STATUS_COLORS[t.status]}`}>{STATUS_LABELS[t.status]}</span>
                      )}
                    </td>
                    <td style={{ fontSize: 12, color: t.dueDate && new Date(t.dueDate) < new Date() ? "#dc2626" : "#66738d" }}>
                      {t.dueDate ? format(new Date(t.dueDate), "MMM d, yyyy") : "—"}
                    </td>
                    {canManage && (
                      <td>
                        <div style={{ display: "flex", gap: 6 }}>
                          <button className="icon-btn blue" onClick={() => openEdit(t)}><Edit2 size={15} /></button>
                          <button className="icon-btn red" onClick={() => setDeleteConfirm(t)}><Trash2 size={15} /></button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modal && (
        <div className="modal-overlay">
          <div className="modal modal-lg">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <h3>{modal === "create" ? "Create Task" : "Edit Task"}</h3>
              <button className="icon-btn" onClick={() => setModal(null)}><X size={18} /></button>
            </div>
            <form onSubmit={handleSave} className="auth-form">
              <div className="form-group">
                <label>Task Title *</label>
                <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required placeholder="Enter task title" />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} placeholder="Optional description" />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Assign To</label>
                  <select value={form.assignedTo} onChange={(e) => setForm({ ...form, assignedTo: e.target.value })} className="filter-select" style={{ width: "100%" }}>
                    <option value="">— Select Member —</option>
                    {members.map((m) => (
                      <option key={m.id || m._id} value={m.id || m._id}>{m.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Priority</label>
                  <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="filter-select" style={{ width: "100%" }}>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Start Date</label>
                  <input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Due Date</label>
                  <input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
                </div>
              </div>
              <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
                <button type="submit" className="btn-primary" disabled={saving}>{saving ? "Saving..." : "Save Task"}</button>
                <button type="button" className="btn-secondary" onClick={() => setModal(null)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteConfirm && (
        <div className="modal-overlay">
          <div className="modal">
            <h3>Delete Task</h3>
            <p style={{ color: "#66738d", fontSize: 13, margin: "12px 0 20px" }}>Are you sure you want to delete <strong>{deleteConfirm.title}</strong>?</p>
            <div style={{ display: "flex", gap: 10 }}>
              <button className="btn-danger" onClick={() => handleDelete(deleteConfirm._id)}>Delete</button>
              <button className="btn-secondary" onClick={() => setDeleteConfirm(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
