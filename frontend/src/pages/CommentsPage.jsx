import { useState, useEffect } from "react";
import { Send, Trash2, Reply, MessageSquare } from "lucide-react";
import { format } from "date-fns";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { toast } from "react-toastify";

export default function CommentsPage() {
  const { user } = useAuth();
  const [comments, setComments] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState("");
  const [taskFilter, setTaskFilter] = useState("");
  const [replyTo, setReplyTo] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const fetchComments = async () => {
    try {
      const params = {};
      if (taskFilter) params.task = taskFilter;
      const { data } = await api.get("/comments", { params });
      if (data.success) setComments(data.comments);
    } catch { toast.error("Failed to load comments."); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    api.get("/tasks", { params: { limit: 200 } }).then(({ data }) => {
      if (data.success) setTasks(data.tasks);
    });
  }, []);

  useEffect(() => { fetchComments(); }, [taskFilter]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setSaving(true);
    try {
      const payload = { text: text.trim() };
      if (taskFilter) payload.task = taskFilter;
      if (replyTo) payload.parentComment = replyTo._id;
      const { data } = await api.post("/comments", payload);
      if (data.success) {
        toast.success("Comment added.");
        setText("");
        setReplyTo(null);
        fetchComments();
      }
    } catch (err) { toast.error(err.response?.data?.message || "Failed."); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/comments/${id}`);
      toast.success("Comment deleted.");
      fetchComments();
      setDeleteConfirm(null);
    } catch (err) { toast.error(err.response?.data?.message || "Failed."); }
  };

  const topLevel = comments.filter((c) => !c.parentComment);
  const getReplies = (id) => comments.filter((c) => c.parentComment?._id === id || c.parentComment === id);

  const Avatar = ({ u, size = 36 }) => (
    u?.profileImage
      ? <img src={`http://localhost:5000${u.profileImage}`} alt="" style={{ width: size, height: size, borderRadius: "50%", objectFit: "cover", flexShrink: 0 }} />
      : <div style={{ width: size, height: size, borderRadius: "50%", background: u?.color || "#3B82F6", display: "grid", placeItems: "center", fontSize: size * 0.3, fontWeight: 700, color: "white", flexShrink: 0 }}>
          {u?.name?.slice(0, 2).toUpperCase() || "?"}
        </div>
  );

  const CommentItem = ({ c, isReply = false }) => {
    const replies = getReplies(c._id);
    const canDelete = user?.role !== "member" || String(c.author?._id) === String(user?.id);
    return (
      <div style={{ marginLeft: isReply ? 44 : 0 }}>
        <div className="comment-card">
          <Avatar u={c.author} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
              <span style={{ fontWeight: 700, fontSize: 13, color: "#1b2948" }}>{c.author?.name || "Unknown"}</span>
              <span style={{ fontSize: 11, color: "#8793a9" }}>{format(new Date(c.createdAt), "MMM d, yyyy · h:mm a")}</span>
              {c.task && <span className="badge badge-blue" style={{ fontSize: 10 }}>{tasks.find((t) => t._id === (c.task?._id || c.task))?.title || "Task"}</span>}
            </div>
            <p style={{ margin: 0, fontSize: 13, color: "#374151", lineHeight: 1.6 }}>{c.text}</p>
            <div style={{ display: "flex", gap: 12, marginTop: 8 }}>
              {!isReply && (
                <button onClick={() => setReplyTo(replyTo?._id === c._id ? null : c)} style={{ fontSize: 11, color: "#2563EB", background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 4 }}>
                  <Reply size={13} /> Reply
                </button>
              )}
              {canDelete && (
                <button onClick={() => setDeleteConfirm(c)} style={{ fontSize: 11, color: "#dc2626", background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 4 }}>
                  <Trash2 size={13} /> Delete
                </button>
              )}
            </div>
          </div>
        </div>
        {replies.map((r) => <CommentItem key={r._id} c={r} isReply />)}
      </div>
    );
  };

  if (loading) return <div className="page-loading"><div className="spinner" /></div>;

  return (
    <>
      <div className="page-heading">
        <div><h1>Comments</h1><p>Discussions and replies on tasks.</p></div>
      </div>

      <div className="panel" style={{ marginBottom: 20 }}>
        <div style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 16 }}>
          <MessageSquare size={18} color="#2563EB" />
          <select className="filter-select" value={taskFilter} onChange={(e) => setTaskFilter(e.target.value)}>
            <option value="">All Comments</option>
            {tasks.map((t) => <option key={t._id} value={t._id}>{t.title}</option>)}
          </select>
        </div>

        {replyTo && (
          <div style={{ padding: "10px 14px", background: "#eef4ff", borderRadius: 8, marginBottom: 12, fontSize: 12, color: "#2563EB", display: "flex", justifyContent: "space-between" }}>
            <span>Replying to <strong>{replyTo.author?.name}</strong>: "{replyTo.text.slice(0, 60)}..."</span>
            <button onClick={() => setReplyTo(null)} style={{ background: "none", border: "none", color: "#dc2626", cursor: "pointer", fontSize: 12 }}>Cancel</button>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: "flex", gap: 12, alignItems: "flex-end" }}>
          <Avatar u={user} />
          <div style={{ flex: 1 }}>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={replyTo ? "Write a reply..." : "Write a comment..."}
              rows={2}
              style={{ width: "100%", padding: "10px 14px", border: "1px solid #e2e8f0", borderRadius: 10, fontSize: 13, resize: "vertical", fontFamily: "inherit", outline: "none" }}
            />
          </div>
          <button type="submit" className="btn-primary" disabled={saving || !text.trim()} style={{ display: "flex", alignItems: "center", gap: 6, height: 42 }}>
            <Send size={15} /> {saving ? "Sending..." : "Send"}
          </button>
        </form>
      </div>

      <div className="panel">
        {topLevel.length === 0 ? (
          <div className="empty-state"><MessageSquare size={32} /><p>No comments yet. Start the discussion!</p></div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {topLevel.map((c) => <CommentItem key={c._id} c={c} />)}
          </div>
        )}
      </div>
      {deleteConfirm && (
        <div className="modal-overlay" onClick={() => setDeleteConfirm(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Delete Comment</h3>
            <p style={{ color: "#66738d", fontSize: 13, margin: "12px 0 20px" }}>Are you sure you want to delete this comment?</p>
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
