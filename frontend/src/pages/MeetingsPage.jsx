import { useState, useEffect, useRef } from "react";
import { Plus, Edit2, Trash2, X, ChevronDown, ChevronUp, Search, MessageSquare, Send, Video, VideoOff } from "lucide-react";
import { format } from "date-fns";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { toast } from "react-toastify";
import { getSocket } from "../hooks/useSocket";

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
  const [activeCall, setActiveCall] = useState(null); // meetingId of active Jitsi call
  const jitsiContainer = useRef({});
  // comments state
  const [comments, setComments] = useState({}); // { meetingId: [...] }
  const [commentText, setCommentText] = useState({}); // { meetingId: "..." }
  const [editingComment, setEditingComment] = useState(null); // { id, text }
  const [commentLoading, setCommentLoading] = useState({});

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

  // real-time meeting updates via socket
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;
    const onCreated = (m) => setMeetings((prev) => [m, ...prev]);
    const onUpdated = (m) => setMeetings((prev) => prev.map((x) => x._id === m._id ? m : x));
    const onDeleted = ({ _id }) => setMeetings((prev) => prev.filter((x) => x._id !== _id));
    socket.on("meeting_created", onCreated);
    socket.on("meeting_updated", onUpdated);
    socket.on("meeting_deleted", onDeleted);
    return () => {
      socket.off("meeting_created", onCreated);
      socket.off("meeting_updated", onUpdated);
      socket.off("meeting_deleted", onDeleted);
    };
  }, []);

  const openCreate = () => { setForm(emptyForm); setModal("create"); };
  const toLocalInput = (utcStr) => {
    if (!utcStr) return "";
    const d = new Date(utcStr);
    const offset = d.getTimezoneOffset() * 60000;
    return new Date(d - offset).toISOString().slice(0, 16);
  };

  const openEdit = (m) => {
    setForm({
      title: m.title, description: m.description || "",
      date: m.date ? toLocalInput(m.date) : "",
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
      const payload = { ...form, team: form.team || null, date: form.date ? new Date(form.date).toISOString() : form.date };
      if (modal === "create") {
        const { data } = await api.post("/meetings", payload);
        if (data.success) { toast.success("Meeting scheduled."); fetchAll(); setModal(null); }
      } else {
        const { data } = await api.patch(`/meetings/${modal._id}`, payload);
        if (data.success) { toast.success("Meeting updated."); fetchAll(); setModal(null); }
      }    } catch (err) { toast.error(err.response?.data?.message || "Failed."); }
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

  const fetchComments = async (meetingId) => {
    setCommentLoading((prev) => ({ ...prev, [meetingId]: true }));
    try {
      const { data } = await api.get("/comments", { params: { meeting: meetingId } });
      if (data.success) setComments((prev) => ({ ...prev, [meetingId]: data.comments }));
    } catch {}
    finally { setCommentLoading((prev) => ({ ...prev, [meetingId]: false })); }
  };

  const handleExpandToggle = (meetingId) => {
    const next = expanded === meetingId ? null : meetingId;
    setExpanded(next);
    if (next && !comments[next]) fetchComments(next);
  };

  const handleAddComment = async (meetingId) => {
    const text = commentText[meetingId]?.trim();
    if (!text) return;
    try {
      const { data } = await api.post("/comments", { text, meeting: meetingId });
      if (data.success) {
        setComments((prev) => ({ ...prev, [meetingId]: [...(prev[meetingId] || []), data.comment] }));
        setCommentText((prev) => ({ ...prev, [meetingId]: "" }));
      }
    } catch (err) { toast.error(err.response?.data?.message || "Failed."); }
  };

  const handleEditComment = async (commentId, meetingId) => {
    if (!editingComment?.text?.trim()) return;
    try {
      const { data } = await api.patch(`/comments/${commentId}`, { text: editingComment.text });
      if (data.success) {
        setComments((prev) => ({
          ...prev,
          [meetingId]: prev[meetingId].map((c) => c._id === commentId ? data.comment : c)
        }));
        setEditingComment(null);
      }
    } catch (err) { toast.error(err.response?.data?.message || "Failed."); }
  };

  const handleDeleteComment = async (commentId, meetingId) => {
    try {
      await api.delete(`/comments/${commentId}`);
      setComments((prev) => ({
        ...prev,
        [meetingId]: prev[meetingId].filter((c) => c._id !== commentId)
      }));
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
          <button className="icon-btn blue" onClick={() => handleExpandToggle(m._id)} title="View Details">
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
            <div style={{ marginBottom: 16 }}>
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

          {/* Video Call Section */}
          <div style={{ marginBottom: 16 }}>
            {activeCall === m._id ? (
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                  <span style={{ fontSize: 13, fontWeight: 600, color: "#1b2948", display: "flex", alignItems: "center", gap: 6 }}>
                    <Video size={14} color="#2563EB" /> Live Video Call
                  </span>
                  <button
                    className="icon-btn red"
                    onClick={() => setActiveCall(null)}
                    title="End call"
                    style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 11, padding: "4px 10px" }}
                  >
                    <VideoOff size={13} /> End Call
                  </button>
                </div>
                <iframe
                  src={`https://meet.jit.si/urbanlock-${m._id}#userInfo.displayName="${encodeURIComponent(user?.name || "User")}"&config.startWithAudioMuted=false&config.startWithVideoMuted=false&interfaceConfig.SHOW_JITSI_WATERMARK=false`}
                  style={{ width: "100%", height: 420, border: "none", borderRadius: 10 }}
                  allow="camera; microphone; fullscreen; display-capture"
                  title="Video Call"
                />
              </div>
            ) : (
              <button
                onClick={() => setActiveCall(m._id)}
                style={{
                  display: "flex", alignItems: "center", gap: 7,
                  background: "#2563EB", color: "white",
                  border: "none", borderRadius: 8,
                  padding: "8px 16px", fontSize: 13, fontWeight: 600,
                  cursor: "pointer"
                }}
              >
                <Video size={15} /> Start Video Call
              </button>
            )}
          </div>

          {/* Comments Section */}
          <div style={{ borderTop: "1px solid #e2e8f0", paddingTop: 14 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 12 }}>
              <MessageSquare size={14} color="#2563EB" />
              <strong style={{ fontSize: 13, color: "#1b2948" }}>Comments ({(comments[m._id] || []).length})</strong>
            </div>

            {commentLoading[m._id] ? (
              <p style={{ fontSize: 12, color: "#8793a9" }}>Loading comments...</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 12 }}>
                {(comments[m._id] || []).map((c) => (
                  <div key={c._id} style={{ background: "#f8faff", border: "1px solid #e9eef8", borderRadius: 10, padding: "10px 12px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                        {c.author?.profileImage ? (
                          <img src={`http://localhost:5000${c.author.profileImage}`} alt="" style={{ width: 24, height: 24, borderRadius: "50%", objectFit: "cover" }} />
                        ) : (
                          <div style={{ width: 24, height: 24, borderRadius: "50%", background: c.author?.color || "#3B82F6", display: "grid", placeItems: "center", fontSize: 9, fontWeight: 700, color: "white" }}>
                            {c.author?.name?.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <span style={{ fontWeight: 600, fontSize: 12, color: "#1b2948" }}>{c.author?.name}</span>
                        <span style={{ fontSize: 11, color: "#8793a9" }}>{format(new Date(c.createdAt), "MMM d · h:mm a")}</span>
                      </div>
                      {(String(c.author?._id) === String(user?.id) || user?.role !== "member") && editingComment?.id !== c._id && (
                        <div style={{ display: "flex", gap: 4 }}>
                          {String(c.author?._id) === String(user?.id) && (
                            <button className="icon-btn blue" style={{ padding: "2px 6px" }} onClick={() => setEditingComment({ id: c._id, text: c.text })}>
                              <Edit2 size={12} />
                            </button>
                          )}
                          <button className="icon-btn red" style={{ padding: "2px 6px" }} onClick={() => handleDeleteComment(c._id, m._id)}>
                            <Trash2 size={12} />
                          </button>
                        </div>
                      )}
                    </div>
                    {editingComment?.id === c._id ? (
                      <div style={{ display: "flex", gap: 6, marginTop: 4 }}>
                        <input
                          value={editingComment.text}
                          onChange={(e) => setEditingComment({ ...editingComment, text: e.target.value })}
                          style={{ flex: 1, fontSize: 12, padding: "6px 10px", borderRadius: 6, border: "1px solid #e2e8f0" }}
                          autoFocus
                        />
                        <button className="btn-primary" style={{ fontSize: 11, padding: "4px 12px" }} onClick={() => handleEditComment(c._id, m._id)}>Save</button>
                        <button className="btn-secondary" style={{ fontSize: 11, padding: "4px 12px" }} onClick={() => setEditingComment(null)}>Cancel</button>
                      </div>
                    ) : (
                      <p style={{ margin: 0, fontSize: 13, color: "#374151" }}>{c.text}</p>
                    )}
                  </div>
                ))}
                {(comments[m._id] || []).length === 0 && (
                  <p style={{ fontSize: 12, color: "#8793a9" }}>No comments yet. Be the first to comment.</p>
                )}
              </div>
            )}

            {/* Add comment input */}
            <div style={{ display: "flex", gap: 8 }}>
              <input
                placeholder="Add a comment..."
                value={commentText[m._id] || ""}
                onChange={(e) => setCommentText((prev) => ({ ...prev, [m._id]: e.target.value }))}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleAddComment(m._id); } }}
                style={{ flex: 1, fontSize: 13, padding: "8px 12px", borderRadius: 8, border: "1px solid #e2e8f0", outline: "none" }}
              />
              <button
                className="btn-primary"
                style={{ padding: "8px 14px", flexShrink: 0 }}
                onClick={() => handleAddComment(m._id)}
              >
                <Send size={14} />
              </button>
            </div>
          </div>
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
                  <div style={{ border: "1px solid #e2e8f0", borderRadius: 8, overflow: "hidden" }}>
                    {/* Select All row */}
                    <div style={{ padding: "8px 12px", background: "#f8fafc", borderBottom: "1px solid #e2e8f0", display: "flex", alignItems: "center", gap: 8 }}>
                      <input type="checkbox" style={{ width: 14, height: 14, cursor: "pointer", flexShrink: 0 }}
                        checked={form.participants.length === allUsers.length && allUsers.length > 0}
                        onChange={(e) => setForm({ ...form, participants: e.target.checked ? allUsers.map((u) => u._id || u.id) : [] })}
                        id="all-participants" />
                      <label htmlFor="all-participants" style={{ fontSize: 12, fontWeight: 700, cursor: "pointer", color: "#2563EB", userSelect: "none" }}>👥 Select All Members</label>
                    </div>
                    {/* Member list */}
                    <div style={{ maxHeight: 150, overflowY: "auto" }}>
                      {allUsers.map((u) => {
                        const id = u._id || u.id;
                        const checked = form.participants.includes(id);
                        return (
                          <label key={id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "7px 12px", cursor: "pointer", background: checked ? "#eff6ff" : "transparent", borderBottom: "1px solid #f1f5f9", userSelect: "none" }}>
                            <input type="checkbox" style={{ width: 14, height: 14, cursor: "pointer", flexShrink: 0 }} checked={checked}
                              onChange={(e) => setForm({ ...form, participants: e.target.checked ? [...form.participants, id] : form.participants.filter((p) => p !== id) })} />
                            <span style={{ fontSize: 13, color: "#1b2948", flex: 1 }}>{u.name}</span>
                            {checked && <span style={{ fontSize: 11, color: "#2563EB", fontWeight: 700 }}>✓</span>}
                          </label>
                        );
                      })}
                    </div>
                    {form.participants.length > 0 && (
                      <div style={{ padding: "5px 12px", background: "#eff6ff", fontSize: 11, color: "#2563EB", fontWeight: 600 }}>
                        {form.participants.length} selected
                      </div>
                    )}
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
