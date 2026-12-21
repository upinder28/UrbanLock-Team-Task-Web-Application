import { useState, useEffect } from "react";
import { Plus, Edit2, X, Eye, EyeOff, Search } from "lucide-react";
import { format } from "date-fns";
import api from "../services/api";
import { toast } from "react-toastify";

export default function SubAdminsPage() {
  const [subAdmins, setSubAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState(null); // null | "create" | {edit obj}
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [showPw, setShowPw] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchSubAdmins = async () => {
    try {
      const { data } = await api.get("/users/sub-admins");
      if (data.success) setSubAdmins(data.users);
    } catch { toast.error("Failed to load sub-admins."); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchSubAdmins(); }, []);

  const openCreate = () => { setForm({ name: "", email: "", password: "" }); setModal("create"); };
  const openEdit = (u) => { setForm({ name: u.name, email: u.email, password: "" }); setModal(u); };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (modal === "create") {
        const { data } = await api.post("/users/sub-admins", form);
        if (data.success) { toast.success("Sub-Admin created."); fetchSubAdmins(); setModal(null); }
      } else {
        const payload = { name: form.name, email: form.email };
        if (form.password) payload.password = form.password;
        const { data } = await api.patch(`/users/sub-admins/${modal.id || modal._id}`, payload);
        if (data.success) { toast.success("Sub-Admin updated."); fetchSubAdmins(); setModal(null); }
      }
    } catch (err) { toast.error(err.response?.data?.message || "Failed."); }
    finally { setSaving(false); }
  };

  const handleToggle = async (u) => {
    try {
      const { data } = await api.patch(`/users/sub-admins/${u.id || u._id}`, { isActive: !u.isActive });
      if (data.success) { toast.success("Updated."); fetchSubAdmins(); }
    } catch (err) { toast.error(err.response?.data?.message || "Failed."); }
  };

  if (loading) return <div className="page-loading"><div className="spinner" /></div>;

  return (
    <>
      <div className="page-heading">
        <div><h1>Sub-Admins</h1><p>Create and manage sub-administrator accounts.</p></div>
        <button className="btn-primary" onClick={openCreate}><Plus size={17} /> Add Sub-Admin</button>
      </div>

      <div className="panel">
        <div className="table-toolbar">
          <div className="search-box">
            <Search size={17} />
            <input placeholder="Search sub-admins..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr><th>Name</th><th>Email</th><th>Status</th><th>Created</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {subAdmins.filter((u) => {
                const q = search.toLowerCase();
                return !q || u.name?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q);
              }).length === 0 ? (
                <tr><td colSpan={5} style={{ textAlign: "center", padding: 32, color: "#8793a9" }}>No sub-admins found.</td></tr>
              ) : (
                subAdmins.filter((u) => {
                  const q = search.toLowerCase();
                  return !q || u.name?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q);
                }).map((u) => (
                  <tr key={u.id || u._id}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div className="table-avatar-initials" style={{ background: u.color || "#3B82F6" }}>
                          {u.name?.slice(0, 2).toUpperCase()}
                        </div>
                        <span style={{ fontWeight: 600, color: "#1b2948", fontSize: 13 }}>{u.name}</span>
                      </div>
                    </td>
                    <td style={{ color: "#66738d", fontSize: 13 }}>{u.email}</td>
                    <td><span className={`badge ${u.isActive ? "badge-green" : "badge-red"}`}>{u.isActive ? "Active" : "Inactive"}</span></td>
                    <td style={{ color: "#66738d", fontSize: 12 }}>{u.createdAt ? format(new Date(u.createdAt), "MMM d, yyyy") : "—"}</td>
                    <td>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button className="icon-btn blue" onClick={() => openEdit(u)} title="Edit"><Edit2 size={15} /></button>
                        <button className={`icon-btn ${u.isActive ? "red" : "green"}`} onClick={() => handleToggle(u)} title={u.isActive ? "Deactivate" : "Activate"}>
                          {u.isActive ? <X size={15} /> : <Plus size={15} />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modal && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>{modal === "create" ? "Add Sub-Admin" : "Edit Sub-Admin"}</h3>
            <form onSubmit={handleSave} className="auth-form" style={{ marginTop: 16 }}>
              <div className="form-group">
                <label>Full Name</label>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Email</label>
                <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>{modal === "create" ? "Password" : "New Password (leave blank to keep)"}</label>
                <div className="input-with-icon">
                  <input type={showPw ? "text" : "password"} value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    required={modal === "create"} placeholder="Min. 8 characters" />
                  <button type="button" className="pw-toggle" onClick={() => setShowPw(!showPw)}>
                    {showPw ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>
              <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
                <button type="submit" className="btn-primary" disabled={saving}>{saving ? "Saving..." : "Save"}</button>
                <button type="button" className="btn-secondary" onClick={() => setModal(null)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
