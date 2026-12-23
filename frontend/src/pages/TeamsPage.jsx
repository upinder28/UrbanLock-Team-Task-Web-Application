import { useState, useEffect } from "react";
import { Plus, Edit2, Trash2, X, Users, Search } from "lucide-react";
import { format } from "date-fns";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { toast } from "react-toastify";

const emptyForm = { name: "", description: "", subAdmin: "", members: [] };

export default function TeamsPage() {
  const { user } = useAuth();
  const [teams, setTeams] = useState([]);
  const [subAdmins, setSubAdmins] = useState([]);
  const [allMembers, setAllMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const isAdmin = user?.role === "main_admin";
  const canManage = user?.role !== "member";

  const fetchTeams = async () => {
    try {
      const { data } = await api.get("/teams");
      if (data.success) setTeams(data.teams);
    } catch {
      toast.error("Failed to load teams.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeams();
    if (canManage) {
      api.get("/users/members").then(({ data }) => {
        if (data.success) setAllMembers(data.users);
      });
    }
    if (isAdmin) {
      api.get("/users/sub-admins").then(({ data }) => {
        if (data.success) setSubAdmins(data.users);
      });
    }
  }, []);

  const filtered = teams.filter((t) => {
    const q = search.toLowerCase();
    return !q || t.name?.toLowerCase().includes(q) || t.description?.toLowerCase().includes(q);
  });

  const openCreate = () => {
    setForm(emptyForm);
    setModal("create");
  };

  const openEdit = (t) => {
    setForm({
      name: t.name,
      description: t.description || "",
      subAdmin: t.subAdmin?._id || "",
      members: t.members?.map((m) => m._id) || [],
    });
    setModal(t);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        description: form.description,
        subAdmin: form.subAdmin || null,
        members: form.members,
      };
      if (modal === "create") {
        const { data } = await api.post("/teams", payload);
        if (data.success) {
          toast.success("Team created.");
          fetchTeams();
          setModal(null);
        }
      } else {
        const { data } = await api.patch(`/teams/${modal._id}`, payload);
        if (data.success) {
          toast.success("Team updated.");
          fetchTeams();
          setModal(null);
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/teams/${id}`);
      toast.success("Team deleted.");
      fetchTeams();
      setDeleteConfirm(null);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed.");
    }
  };

  const toggleMember = (id) => {
    setForm((prev) => ({
      ...prev,
      members: prev.members.includes(id)
        ? prev.members.filter((m) => m !== id)
        : [...prev.members, id],
    }));
  };

  if (loading) return <div className="page-loading"><div className="spinner" /></div>;

  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Teams</h1>
          <p>Create and manage your project teams.</p>
        </div>
        {canManage && (
          <button className="btn-primary" onClick={openCreate}>
            <Plus size={17} /> Create Team
          </button>
        )}
      </div>

      <div className="panel">
        <div className="table-toolbar">
          <div className="search-box">
            <Search size={17} />
            <input
              placeholder="Search teams..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <span style={{ fontSize: 13, color: "#66738d" }}>
            {filtered.length} team{filtered.length !== 1 ? "s" : ""}
          </span>
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state">
            <Users size={32} />
            <p>No teams found. {canManage ? "Create your first team!" : ""}</p>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 16 }}>
            {filtered.map((team) => (
              <div
                key={team._id}
                style={{
                  border: "1px solid #edf1f8",
                  borderRadius: 14,
                  padding: 20,
                  background: "#fcfdff",
                  transition: "box-shadow .2s",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.boxShadow = "0 4px 16px rgba(20,38,79,.08)")}
                onMouseLeave={(e) => (e.currentTarget.style.boxShadow = "none")}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 15, color: "#1b2948", marginBottom: 4 }}>{team.name}</div>
                    {team.description && (
                      <p style={{ margin: 0, fontSize: 12, color: "#66738d", lineHeight: 1.5 }}>
                        {team.description.slice(0, 80)}{team.description.length > 80 ? "..." : ""}
                      </p>
                    )}
                  </div>
                  {canManage && (
                    <div style={{ display: "flex", gap: 6, flexShrink: 0, marginLeft: 10 }}>
                      <button className="icon-btn blue" onClick={() => openEdit(team)} title="Edit">
                        <Edit2 size={14} />
                      </button>
                      {isAdmin && (
                        <button className="icon-btn red" onClick={() => setDeleteConfirm(team)} title="Delete">
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {team.subAdmin && (
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                    <div
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: "50%",
                        background: team.subAdmin.color || "#3B82F6",
                        display: "grid",
                        placeItems: "center",
                        fontSize: 10,
                        fontWeight: 700,
                        color: "white",
                        flexShrink: 0,
                      }}
                    >
                      {team.subAdmin.name?.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div style={{ fontSize: 11, color: "#8793a9" }}>Sub-Admin</div>
                      <div style={{ fontSize: 12, fontWeight: 600, color: "#1b2948" }}>{team.subAdmin.name}</div>
                    </div>
                  </div>
                )}

                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 12 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <div style={{ display: "flex" }}>
                      {team.members?.slice(0, 5).map((m) => (
                        <div
                          key={m._id}
                          title={m.name}
                          style={{
                            width: 26,
                            height: 26,
                            borderRadius: "50%",
                            background: m.color || "#3B82F6",
                            border: "2px solid white",
                            display: "grid",
                            placeItems: "center",
                            fontSize: 9,
                            fontWeight: 700,
                            color: "white",
                            marginRight: -6,
                          }}
                        >
                          {m.name?.slice(0, 2).toUpperCase()}
                        </div>
                      ))}
                    </div>
                    <span style={{ fontSize: 12, color: "#66738d", marginLeft: 10 }}>
                      {team.members?.length || 0} member{team.members?.length !== 1 ? "s" : ""}
                    </span>
                  </div>
                  <span style={{ fontSize: 11, color: "#8793a9" }}>
                    {team.createdAt ? format(new Date(team.createdAt), "MMM d, yyyy") : ""}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {modal && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal modal-lg" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <h3>{modal === "create" ? "Create Team" : "Edit Team"}</h3>
              <button className="icon-btn" onClick={() => setModal(null)}><X size={18} /></button>
            </div>
            <form onSubmit={handleSave} className="auth-form">
              <div className="form-group">
                <label>Team Name *</label>
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                  placeholder="e.g. Design Team"
                />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  rows={2}
                  placeholder="Brief description of this team..."
                />
              </div>
              {isAdmin && subAdmins.length > 0 && (
                <div className="form-group">
                  <label>Assign Sub-Admin</label>
                  <select
                    value={form.subAdmin}
                    onChange={(e) => setForm({ ...form, subAdmin: e.target.value })}
                    className="filter-select"
                    style={{ width: "100%" }}
                  >
                    <option value="">No Sub-Admin</option>
                    {subAdmins.map((s) => (
                      <option key={s.id || s._id} value={s.id || s._id}>{s.name}</option>
                    ))}
                  </select>
                </div>
              )}
              {allMembers.length > 0 && (
                <div className="form-group">
                  <label>Team Members</label>
                  <label style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8, fontSize: 13, cursor: "pointer", color: "#3B82F6", fontWeight: 600 }}>
                    <input
                      type="checkbox"
                      style={{ width: 14, height: 14 }}
                      checked={form.members.length === allMembers.length}
                      onChange={() =>
                        setForm((prev) => ({
                          ...prev,
                          members:
                            prev.members.length === allMembers.length
                              ? []
                              : allMembers.map((m) => m._id || m.id),
                        }))
                      }
                    />
                    Select All Members
                  </label>
                  <div
                    style={{
                      border: "1px solid #e2e8f0",
                      borderRadius: 8,
                      maxHeight: 160,
                      overflowY: "auto",
                    }}
                  >
                    {allMembers.map((m, i) => {
                      const id = m._id || m.id;
                      const checked = form.members.includes(id);
                      return (
                        <label
                          key={id}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 10,
                            padding: "8px 12px",
                            cursor: "pointer",
                            borderBottom: i < allMembers.length - 1 ? "1px solid #f1f5f9" : "none",
                            background: checked ? "#eff6ff" : "transparent",
                            transition: "background .15s",
                          }}
                        >
                          <input
                            type="checkbox"
                            style={{ width: 14, height: 14, flexShrink: 0 }}
                            checked={checked}
                            onChange={() => toggleMember(id)}
                          />
                          <div
                            style={{
                              width: 26, height: 26, borderRadius: "50%",
                              background: m.color || "#3B82F6",
                              display: "grid", placeItems: "center",
                              fontSize: 10, fontWeight: 700, color: "white", flexShrink: 0,
                            }}
                          >
                            {m.name?.slice(0, 2).toUpperCase()}
                          </div>
                          <span style={{ fontSize: 13, color: "#1b2948", fontWeight: checked ? 600 : 400 }}>{m.name}</span>
                          {m.role && <span style={{ fontSize: 11, color: "#8793a9", marginLeft: "auto" }}>{m.role}</span>}
                        </label>
                      );
                    })}
                  </div>
                  {form.members.length > 0 && (
                    <p style={{ margin: "6px 0 0", fontSize: 12, color: "#3B82F6" }}>
                      {form.members.length} member{form.members.length !== 1 ? "s" : ""} selected
                    </p>
                  )}
                </div>
              )}
              <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? "Saving..." : modal === "create" ? "Create Team" : "Save Changes"}
                </button>
                <button type="button" className="btn-secondary" onClick={() => setModal(null)}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteConfirm && (
        <div className="modal-overlay" onClick={() => setDeleteConfirm(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Delete Team</h3>
            <p style={{ color: "#66738d", fontSize: 13, margin: "12px 0 20px" }}>
              Are you sure you want to delete <strong>{deleteConfirm.name}</strong>? This cannot be undone.
            </p>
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
