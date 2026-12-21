import { useState, useEffect, useRef } from "react";
import { Upload, Trash2, Download, FileText, Image, File, X, Search } from "lucide-react";
import { format } from "date-fns";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { toast } from "react-toastify";

const getFileIcon = (type) => {
  if (type?.startsWith("image/")) return <Image size={20} color="#8B5CF6" />;
  if (type?.includes("pdf")) return <FileText size={20} color="#DC2626" />;
  return <File size={20} color="#2563EB" />;
};

const formatSize = (bytes) => {
  if (!bytes) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export default function ContentPage() {
  const { user } = useAuth();
  const [contents, setContents] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", task: "", team: "" });
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const fileRef = useRef();

  const fetchContents = async () => {
    try {
      const params = {};
      if (search) params.search = search;
      const { data } = await api.get("/content", { params });
      if (data.success) setContents(data.contents);
    } catch { toast.error("Failed to load content."); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    Promise.all([api.get("/tasks", { params: { limit: 200 } }), api.get("/teams")]).then(([t, tm]) => {
      if (t.data.success) setTasks(t.data.tasks);
      if (tm.data.success) setTeams(tm.data.teams);
    });
  }, []);

  useEffect(() => { fetchContents(); }, [search]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return toast.error("Please select a file.");
    if (!form.title.trim()) return toast.error("Title is required.");
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("title", form.title.trim());
      fd.append("description", form.description.trim());
      if (form.task) fd.append("task", form.task);
      if (form.team) fd.append("team", form.team);
      const { data } = await api.post("/content", fd, { headers: { "Content-Type": "multipart/form-data" } });
      if (data.success) {
        toast.success("Content uploaded.");
        setModal(false);
        setForm({ title: "", description: "", task: "", team: "" });
        setFile(null);
        fetchContents();
      }
    } catch (err) { toast.error(err.response?.data?.message || "Upload failed."); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/content/${id}`);
      toast.success("Content deleted.");
      fetchContents();
      setDeleteConfirm(null);
    } catch (err) { toast.error(err.response?.data?.message || "Failed."); }
  };

  if (loading) return <div className="page-loading"><div className="spinner" /></div>;

  return (
    <>
      <div className="page-heading">
        <div><h1>Content & Proof</h1><p>Upload and manage documents, images, and files.</p></div>
        <button className="btn-primary" onClick={() => setModal(true)}><Upload size={17} /> Upload Content</button>
      </div>

      <div className="panel">
        <div className="table-toolbar">
          <div className="search-box">
            <Search size={17} />
            <input placeholder="Search content..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>

        {contents.length === 0 ? (
          <div className="empty-state"><Upload size={32} /><p>No content uploaded yet.</p></div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr><th>File</th><th>Uploaded By</th><th>Task</th><th>Team</th><th>Size</th><th>Date</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {contents.map((c) => (
                  <tr key={c._id}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        {getFileIcon(c.fileType)}
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 13, color: "#1b2948" }}>{c.title}</div>
                          <div style={{ fontSize: 11, color: "#8793a9" }}>{c.fileName}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ fontSize: 13, color: "#66738d" }}>{c.uploadedBy?.name || "—"}</td>
                    <td style={{ fontSize: 12, color: "#66738d" }}>{c.task?.title || "—"}</td>
                    <td style={{ fontSize: 12, color: "#66738d" }}>{c.team?.name || "—"}</td>
                    <td style={{ fontSize: 12, color: "#66738d" }}>{formatSize(c.fileSize)}</td>
                    <td style={{ fontSize: 12, color: "#66738d" }}>{format(new Date(c.createdAt), "MMM d, yyyy")}</td>
                    <td>
                      <div style={{ display: "flex", gap: 6 }}>
                        <a href={`http://localhost:5000${c.fileUrl}`} target="_blank" rel="noreferrer" className="icon-btn blue" title="Download/View">
                          <Download size={15} />
                        </a>
                        {(user?.role !== "member" || String(c.uploadedBy?._id) === String(user?.id)) && (
                          <button className="icon-btn red" onClick={() => setDeleteConfirm(c)} title="Delete"><Trash2 size={15} /></button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modal && (
        <div className="modal-overlay" onClick={() => setModal(false)}>
          <div className="modal modal-lg" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <h3>Upload Content</h3>
              <button className="icon-btn" onClick={() => setModal(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleUpload} className="auth-form">
              <div
                className="upload-area"
                onClick={() => fileRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); setFile(e.dataTransfer.files[0]); }}
              >
                <Upload size={28} color="#2563EB" />
                <p style={{ margin: "8px 0 4px", fontWeight: 600, color: "#1b2948" }}>{file ? file.name : "Click or drag file here"}</p>
                <p style={{ margin: 0, fontSize: 12, color: "#8793a9" }}>PDF, DOC, DOCX, TXT, JPG, PNG, WEBP — max 10MB</p>
                <input ref={fileRef} type="file" style={{ display: "none" }} onChange={(e) => setFile(e.target.files[0])} accept=".pdf,.doc,.docx,.txt,.jpg,.jpeg,.png,.webp" />
              </div>
              <div className="form-group">
                <label>Title *</label>
                <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Related Task</label>
                  <select value={form.task} onChange={(e) => setForm({ ...form, task: e.target.value })} className="filter-select" style={{ width: "100%" }}>
                    <option value="">None</option>
                    {tasks.map((t) => <option key={t._id} value={t._id}>{t.title}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Related Team</label>
                  <select value={form.team} onChange={(e) => setForm({ ...form, team: e.target.value })} className="filter-select" style={{ width: "100%" }}>
                    <option value="">None</option>
                    {teams.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
                  </select>
                </div>
              </div>
              <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
                <button type="submit" className="btn-primary" disabled={saving}>{saving ? "Uploading..." : "Upload"}</button>
                <button type="button" className="btn-secondary" onClick={() => setModal(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteConfirm && (
        <div className="modal-overlay" onClick={() => setDeleteConfirm(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Delete Content</h3>
            <p style={{ color: "#66738d", fontSize: 13, margin: "12px 0 20px" }}>Delete <strong>{deleteConfirm.title}</strong>?</p>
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
