import { useState, useEffect } from "react";
import { Plus, Edit2, Trash2, X, Users, ChevronDown, ChevronUp, Search } from "lucide-react";
import { format } from "date-fns";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { toast } from "react-toastify";

const STATUS_COLORS = { scheduled: "badge-blue", completed: "badge-green", cancelled: "badge-red" };

const emptyForm = { title: "", description: "", date: "", location: "", meetingLink: "", participants: [], team: "", status: "scheduled" };

export default function MeetingsPage() {
  const { user } = useAuth();
  const [meetings, setMeetings] = useState([]);
  const [teams, setTeams] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [expanded, setExpanded] = useState(null);

  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const canManage = user?.role !== "member";

  const fetchAll = async () => {
    try {
      const [meetRes, teamRes] = await Promise.all([api.get("/meetings"), api.get("/teams")]);
      if (meetRes.data.success) setMeetings(meetRes.data.meetings);
      if (teamRes.data.success) setTeams(teamRes.data.teams);
    } catch { toast.error("Failed to load meetings."); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    fetchAll();
    if (user?.role !== "member") {
      api.get("/users/members").then(({ data }) => {
        if (data.success) setAllUsers(data.users);
      });
    }
  }, [user]);

  const openCreate = () => { setForm(emptyForm); setModal("create"); };
  const openEdit = (m) => {
    setForm({
      title: m.title, description: m.description || "",
      date: m.date ? m.date.slice(0, 16) : "",
      location: m.location || "", meetingLink: m.meetingLink || "",
      participants: m.participants?.map((p) => p._id) || [],
      team: m.team?._id || "", status: m.status
    });
    setModal(m);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, team: form.team || null };
      if (modal === "create") {
        const { data } = await api.post("/meetings", payload);
        if (data.success) { toast.success("Meeting scheduled."); fetchAll(); setModal(null); }
      } else {
        const { data } = await api.patch(`/meetings/${modal._id}`, payload);
        if (data.success) { toast.success("Meeting updated."); fetchAll(); setModal(null); }
      }
    } catch (err) { toast.error(err.response?.data?.message || "Failed."); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/meetings/${id}`);
      toast.success("Meeting deleted.");
      fetchAll();
      setDeleteConfirm(null);
    } catch (err) { toast.error(err.response?.data?.message || "Failed."); }
  };

  const handleSaveMom = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.patch(`/meetings/${momModal._id}`, { minutes: momForm });
      if (data.success) { toast.success("Minutes saved."); fetchAll(); setMomModal(null); }
    } catch (err) { toast.error(err.response?.data?.message || "Failed."); }
  };

  const upcoming = meetings.filter((m) => new Date(m.date) >= new Date() && m.status === "scheduled");
  const past = meetings.filter((m) => new Date(m.date) < new Date() || m.status !== "scheduled");

  const filterMeetings = (list) => {
    const q = search.toLowerCase();
    return !q ? list : list.filter((m) => m.title?.toLowerCase().includes(q) || m.location?.toLowerCase().includes(q));
  };

  if (loading) return <div className="page-loading"><div className="spinner" /></div>;

  const MeetingCard = ({ m }) => (
    <div className="meeting-list-card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
            <span style={{ fontWeight: 700, fontSize: 14, color: "#1b2948" }}>{m.title}</span>
            <span className={`badge ${STATUS_COLORS[m.status]}`}>{m.status}</span>
          </div>
          <div style={{ fontSize: 12, color: "#66738d", marginBottom: 4 }}>{format(new Date(m.date), "MMM d, yyyy · h:mm a")}</div>
          {m.location && <div style={{ fontSize: 12, color: "#66738d" }}>📍 {m.location}</div>}
          {m.meetingLink && <a href={m.meetingLink} target="_blank" rel="noreferrer" style={{ fontSize: 12, color: "#2563EB" }}>🔗 Join Link</a>}
          <div className="meeting-avatars" style={{ marginTop: 8 }}>
            {m.participants?.slice(0, 5).map((p) => (
              <span key={p._id} title={p.name}>{p.name?.slice(0, 2).toUpperCase()}</span>
            ))}
            {m.participants?.length > 5 && <span>+{m.participants.length - 5}</span>}
          </div>
        </div>
        <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
          <button className="icon-btn blue" onClick={() => setExpanded(expanded === m._id ? null : m._id)} title="View Details">
            {expanded === m._id ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </button>
          {canManage && (
            <>
              <button className="icon-btn blue" onClick={() => openEdit(m)}><Edit2 size={15} /></button>
              <button className="icon-btn red" onClick={() => setDeleteConfirm(m)}><Trash2 size={15} /></button>
            </>
          )}
        </div>
      </div>

      {expanded === m._id && (
        <div style={{ marginTop: 16, paddingTop: 16, borderTop: "1px solid #e2e8f0" }}>
          {m.description && <p style={{ fontSize: 13, color: "#66738d", marginBottom: 12 }}>{m.description}</p>}
          {m.minutes?.discussion && (
            <div style={{ marginBottom: 10 }}>
              <strong style={{ fontSize: 12, color: "#1b2948" }}>Discussion</strong>
              <p style={{ fontSize: 12, color: "#66738d", marginTop: 4 }}>{m.minutes.discussion}</p>
            </div>
          )}
          {m.minutes?.decisions && (
            <div style={{ marginBottom: 10 }}>
              <strong style={{ fontSize: 12, color: "#1b2948" }}>Decisions</strong>
              <p style={{ fontSize: 12, color: "#66738d", marginTop: 4 }}>{m.minutes.decisions}</p>
            </div>
          )}
          {m.minutes?.actionItems?.length > 0 && (
            <div>
              <strong style={{ fontSize: 12, color: "#1b2948" }}>Action Items</strong>
              {m.minutes.actionItems.map((ai, i) => (
                <div key={i} style={{ fontSize: 12, color: "#66738d", marginTop: 4, display: "flex", gap: 8 }}>
                  <span>{ai.done ? "✅" : "⬜"}</span>
                  <span>{ai.description}</span>
                  {ai.assignedTo && <span style={{ color: "#2563EB" }}>→ {ai.assignedTo.name}</span>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );

  return (
    <>
      <div className="page-heading">
        <div><h1>Meetings</h1><p>Schedule and manage team meetings.</p></div>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <div className="search-box">
            <Search size={17} />
            <input placeholder="Search meetings..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          {canManage && <button className="btn-primary" onClick={openCreate}><Plus size={17} /> Schedule Meeting</button>}
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <div className="panel">
          <h3 style={{ margin: "0 0 16px", color: "#142344", fontSize: 16 }}>Upcoming Meetings ({upcoming.length})</h3>
          {upcoming.length === 0 ? <p style={{ color: "#8793a9", fontSize: 13 }}>No upcoming meetings.</p> : (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {filterMeetings(upcoming).map((m) => <MeetingCard key={m._id} m={m} />)}
            </div>
          )}
        </div>

        <div className="panel">
          <h3 style={{ margin: "0 0 16px", color: "#142344", fontSize: 16 }}>Past Meetings ({past.length})</h3>
          {past.length === 0 ? <p style={{ color: "#8793a9", fontSize: 13 }}>No past meetings.</p> : (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {filterMeetings(past).map((m) => <MeetingCard key={m._id} m={m} />)}
            </div>
          )}
        </div>
      </div>

      {modal && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal modal-lg" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <h3>{modal === "create" ? "Schedule Meeting" : "Edit Meeting"}</h3>
              <button className="icon-btn" onClick={() => setModal(null)}><X size={18} /></button>
            </div>
            <form onSubmit={handleSave} className="auth-form">
              <div className="form-group"><label>Title *</label><input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></div>
              <div className="form-group"><label>Description</label><textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} /></div>
              <div className="form-row">
                <div className="form-group"><label>Date & Time *</label><input type="datetime-local" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required /></div>
                <div className="form-group"><label>Status</label>
                  <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="filter-select" style={{ width: "100%" }}>
                    <option value="scheduled">Scheduled</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Location</label><input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></div>
                <div className="form-group"><label>Meeting Link</label><input value={form.meetingLink} onChange={(e) => setForm({ ...form, meetingLink: e.target.value })} /></div>
              </div>
              <div className="form-group"><label>Team</label>
                <select value={form.team} onChange={(e) => setForm({ ...form, team: e.target.value })} className="filter-select" style={{ width: "100%" }}>
                  <option value="">No Team</option>
                  {teams.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
                </select>
              </div>
              {allUsers.length > 0 && (
                <div className="form-group">
                  <label>Participants</label>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8, padding: "10px", border: "1px solid #e2e8f0", borderRadius: 8, maxHeight: 120, overflowY: "auto" }}>
                    {allUsers.map((u) => (
                      <label key={u._id || u.id} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, cursor: "pointer" }}>
                        <input type="checkbox" checked={form.participants.includes(u._id || u.id)}
                          onChange={(e) => {
                            const id = u._id || u.id;
                            setForm({ ...form, participants: e.target.checked ? [...form.participants, id] : form.participants.filter((p) => p !== id) });
                          }} />
                        {u.name}
                      </label>
                    ))}
                  </div>
                </div>
              )}
              <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
                <button type="submit" className="btn-primary" disabled={saving}>{saving ? "Saving..." : "Save"}</button>
                <button type="button" className="btn-secondary" onClick={() => setModal(null)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}


      {deleteConfirm && (
        <div className="modal-overlay" onClick={() => setDeleteConfirm(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Delete Meeting</h3>
            <p style={{ color: "#66738d", fontSize: 13, margin: "12px 0 20px" }}>Delete <strong>{deleteConfirm.title}</strong>? This cannot be undone.</p>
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
