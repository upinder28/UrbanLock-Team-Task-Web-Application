import { useState, useEffect } from "react";
import { Plus, Search, Edit2, Trash2, X, Users } from "lucide-react";
import { format } from "date-fns";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { toast } from "react-toastify";
import { getSocket } from "../hooks/useSocket";

const PRIORITY_COLORS = { low: "badge-green", medium: "badge-blue", high: "badge-yellow", urgent: "badge-red" };
const STATUS_COLORS = { open: "badge-blue", assigned: "badge-yellow", in_progress: "badge-orange", waiting: "badge-purple", resolved: "badge-green", closed: "badge-gray" };
const STATUS_LABELS = { open: "Open", assigned: "Assigned", in_progress: "In Progress", waiting: "Waiting", resolved: "Resolved", closed: "Closed" };

const emptyForm = { title: "", description: "", assignedTo: "", priority: "medium", startDate: "", dueDate: "" };
const emptyBulkForm = { title: "", description: "", priority: "medium", startDate: "", dueDate: "", memberIds: [] };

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
  const [bulkModal, setBulkModal] = useState(false);
  const [bulkForm, setBulkForm] = useState(emptyBulkForm);
  const [bulkSaving, setBulkSaving] = useState(false);
  const [expandedTask, setExpandedTask] = useState(null);
  const [viewTask, setViewTask] = useState(null);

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
      // "All Members" selected -- use bulk assign
      if (form.assignedTo === "__all__" && modal === "create") {
        const memberIds = members.map((m) => m.id || m._id);
        const { data } = await api.post("/tasks/bulk-assign", {
          title: form.title, description: form.description,
          priority: form.priority, startDate: form.startDate || null,
          dueDate: form.dueDate || null, memberIds
        });
        if (data.success) { toast.success(`Task assigned to all ${memberIds.length} members.`); setModal(null); fetchTasks(); }
        setSaving(false); return;
      }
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

  const handleBulkAssign = async (e) => {
    e.preventDefault();
    if (bulkForm.memberIds.length === 0) { toast.error("Select at least one member."); return; }
    setBulkSaving(true);
    try {
      const { data } = await api.post("/tasks/bulk-assign", bulkForm);
      if (data.success) {
        toast.success(data.message);
        setBulkModal(false);
        setBulkForm(emptyBulkForm);
        fetchTasks();
      }
    } catch (err) { toast.error(err.response?.data?.message || "Failed."); }
    finally { setBulkSaving(false); }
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
        {canManage && (
          <div style={{ display: "flex", gap: 10 }}>
            <button className="btn-secondary" onClick={() => { setBulkForm(emptyBulkForm); setBulkModal(true); }} style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <Users size={16} /> Bulk Assign
            </button>
            <button className="btn-primary" onClick={openCreate}><Plus size={17} /> Create Task</button>
          </div>
        )}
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
                      <div
                        style={{ fontWeight: 600, color: "#2563EB", fontSize: 13, cursor: "pointer", textDecoration: "underline", textDecorationColor: "#bfdbfe" }}
                        onClick={() => setViewTask(t)}
                      >{t.title}</div>
                      {t.description && (
                        <div style={{ color: "#8793a9", fontSize: 11, marginTop: 2 }}>
                          {t.description.slice(0, 60)}{t.description.length > 60 ? <span style={{ color: "#2563EB", fontWeight: 600, cursor: "pointer" }} onClick={() => setViewTask(t)}> · read more</span> : ""}
                        </div>
                      )}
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
                    <option value="__all__">👥 All Members</option>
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

      {/* View Task Modal */}
      {viewTask && (
        <div className="modal-overlay" onClick={() => setViewTask(null)}>
          <div className="modal modal-lg" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 520 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
              <h3 style={{ margin: 0, fontSize: 18, color: "#1b2948", lineHeight: 1.3, flex: 1, paddingRight: 12 }}>{viewTask.title}</h3>
              <button className="icon-btn" onClick={() => setViewTask(null)} style={{ flexShrink: 0 }}>✕</button>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
              <span className={`badge ${PRIORITY_COLORS[viewTask.priority]}`}>{viewTask.priority}</span>
              <span className={`badge ${STATUS_COLORS[viewTask.status]}`}>{STATUS_LABELS[viewTask.status]}</span>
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

      {/* Bulk Assign Modal */}
      {bulkModal && (
        <div className="modal-overlay">
          <div className="modal modal-lg">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <h3>Bulk Assign Task</h3>
              <button className="icon-btn" onClick={() => setBulkModal(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleBulkAssign} className="auth-form">
              <div className="form-group">
                <label>Task Title *</label>
                <input value={bulkForm.title} onChange={(e) => setBulkForm({ ...bulkForm, title: e.target.value })} required placeholder="Enter task title" />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea value={bulkForm.description} onChange={(e) => setBulkForm({ ...bulkForm, description: e.target.value })} rows={3} placeholder="Optional description" />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Priority</label>
                  <select value={bulkForm.priority} onChange={(e) => setBulkForm({ ...bulkForm, priority: e.target.value })} className="filter-select" style={{ width: "100%" }}>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Due Date</label>
                  <input type="date" value={bulkForm.dueDate} onChange={(e) => setBulkForm({ ...bulkForm, dueDate: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label>Assign To *</label>
                <div style={{ marginBottom: 8, display: "flex", gap: 8 }}>
                  <button type="button" className="btn-secondary" style={{ fontSize: 12, padding: "4px 12px" }}
                    onClick={() => setBulkForm({ ...bulkForm, memberIds: members.map((m) => m.id || m._id) })}>
                    Select All
                  </button>
                  <button type="button" className="btn-secondary" style={{ fontSize: 12, padding: "4px 12px" }}
                    onClick={() => setBulkForm({ ...bulkForm, memberIds: [] })}>
                    Clear
                  </button>
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8, padding: "10px", border: "1px solid #e2e8f0", borderRadius: 8, maxHeight: 150, overflowY: "auto" }}>
                  {members.map((m) => {
                    const id = m.id || m._id;
                    const checked = bulkForm.memberIds.includes(id);
                    return (
                      <label key={id} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, cursor: "pointer", padding: "4px 8px", borderRadius: 6, background: checked ? "#dbeafe" : "transparent" }}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            setBulkForm({ ...bulkForm, memberIds: e.target.checked ? [...bulkForm.memberIds, id] : bulkForm.memberIds.filter((x) => x !== id) });
                          }}
                        />
                        <div style={{ width: 24, height: 24, borderRadius: "50%", background: m.color || "#3B82F6", display: "grid", placeItems: "center", fontSize: 10, fontWeight: 700, color: "white" }}>
                          {m.name?.charAt(0).toUpperCase()}
                        </div>
                        {m.name}
                      </label>
                    );
                  })}
                </div>
                {bulkForm.memberIds.length > 0 && (
                  <p style={{ fontSize: 12, color: "#2563EB", marginTop: 6 }}>{bulkForm.memberIds.length} member(s) selected</p>
                )}
              </div>
              <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
                <button type="submit" className="btn-primary" disabled={bulkSaving}>{bulkSaving ? "Assigning..." : "Assign Task"}</button>
                <button type="button" className="btn-secondary" onClick={() => setBulkModal(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
