import { useState, useEffect } from "react";
import { Search, UserCheck, UserX, X, Check, Eye } from "lucide-react";
import { format } from "date-fns";
import { useNavigate } from "react-router-dom";
import api, { imgUrl } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { toast } from "react-toastify";
import { getSocket } from "../hooks/useSocket";

const ROLE_LABELS = { main_admin: "Main Admin", sub_admin: "Sub Admin", member: "Member" };

export default function MembersPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState("members");
  const [approveModal, setApproveModal] = useState(null);
  const [approveRole, setApproveRole] = useState("member");

  const isAdmin = user?.role === "main_admin";
  const isSubAdmin = user?.role === "sub_admin";
  const canManage = isAdmin || isSubAdmin;

  const fetchUsers = async () => {
    try {
      if (isAdmin || isSubAdmin) {
        const { data } = await api.get("/auth/users");
        if (data.success) setUsers(data.users.filter((u) => u.role !== "main_admin"));
      } else {
        const { data } = await api.get("/users/members");
        if (data.success) setUsers(data.users);
      }
    } catch { toast.error("Failed to load users."); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    fetchUsers();
    const socket = getSocket();
    if (socket) {
      socket.on("new_signup_request", fetchUsers);
      return () => socket.off("new_signup_request", fetchUsers);
    }
  }, []);

  const approvedMembers = users.filter((u) => u.approvalStatus === "approved" && u.isActive !== false);
  const pendingUsers = users.filter((u) => u.approvalStatus === "pending");
  const rejectedUsers = users.filter((u) => u.approvalStatus === "rejected");

  const filterList = (list) => {
    const q = search.toLowerCase();
    return !q ? list : list.filter((u) => u.name?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q));
  };

  const handleApprove = async (id, status) => {
    try {
      const { data } = await api.patch(`/auth/approve/${id}`, { status, role: status === "approved" ? approveRole : undefined });
      if (data.success) {
        toast.success(`User ${status}.`);
        setApproveModal(null);
        fetchUsers();
      }
    } catch (err) { toast.error(err.response?.data?.message || "Failed."); }
  };

  const handleToggleActive = async (u) => {
    try {
      const { data } = await api.patch(`/users/${u._id || u.id}/toggle-active`);
      if (data.success) { toast.success("User status updated."); fetchUsers(); }
    } catch (err) { toast.error(err.response?.data?.message || "Failed."); }
  };

  if (loading) return <div className="page-loading"><div className="spinner" /></div>;

  const MemberCard = ({ u }) => {
    const uid = u._id || u.id;
    return (
      <div
        style={{
          background: "var(--card-bg, #f8faff)",
          border: "1px solid var(--card-border, #e9eef8)",
          borderRadius: 14,
          padding: "18px 20px",
          display: "flex",
          alignItems: "center",
          gap: 14,
          cursor: "pointer",
          transition: "box-shadow .15s",
        }}
        onClick={() => navigate(`/members/${uid}`)}
        onMouseEnter={(e) => e.currentTarget.style.boxShadow = "0 4px 16px rgba(20,38,79,.10)"}
        onMouseLeave={(e) => e.currentTarget.style.boxShadow = "none"}
      >
        {u.profileImage ? (
          <img src={`imgUrl(u.profileImage)`} alt="" style={{ width: 46, height: 46, borderRadius: "50%", objectFit: "cover", flexShrink: 0 }} />
        ) : (
          <div style={{ width: 46, height: 46, borderRadius: "50%", background: u.color || "#3B82F6", display: "grid", placeItems: "center", fontSize: 16, fontWeight: 700, color: "white", flexShrink: 0 }}>
            {u.name?.slice(0, 2).toUpperCase()}
          </div>
        )}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 700, fontSize: 14, color: "#1b2948", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{u.name}</div>
          <div style={{ fontSize: 12, color: "#8793a9", marginTop: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{u.email}</div>
          <div style={{ display: "flex", gap: 6, marginTop: 6, flexWrap: "wrap" }}>
            <span className="badge badge-blue">{ROLE_LABELS[u.role]}</span>
            <span className={`badge ${u.isActive ? "badge-green" : "badge-gray"}`}>{u.isActive ? "Active" : "Inactive"}</span>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, alignItems: "flex-end", flexShrink: 0 }}>
          <button
            className="icon-btn blue"
            title="View Dashboard"
            onClick={(e) => { e.stopPropagation(); navigate(`/members/${uid}`); }}
          >
            <Eye size={15} />
          </button>
          {isAdmin && (
            <button
              className={`icon-btn ${u.isActive ? "red" : "green"}`}
              title={u.isActive ? "Deactivate" : "Activate"}
              onClick={(e) => { e.stopPropagation(); handleToggleActive(u); }}
            >
              {u.isActive ? <X size={15} /> : <Check size={15} />}
            </button>
          )}
        </div>
      </div>
    );
  };

  const MemberRow = ({ u }) => {
    const uid = u._id || u.id;
    return (
      <tr style={{ cursor: "pointer" }} onClick={() => navigate(`/members/${uid}`)}>
        <td>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {u.profileImage ? (
              <img src={`imgUrl(u.profileImage)`} alt="" className="table-avatar" />
            ) : (
              <div className="table-avatar-initials" style={{ background: u.color || "#3B82F6" }}>
                {u.name?.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div>
              <div style={{ fontWeight: 600, color: "#1b2948", fontSize: 13 }}>{u.name}</div>
              <div style={{ fontSize: 11, color: "#8793a9" }}>{u.email}</div>
            </div>
          </div>
        </td>
        <td><span className="badge badge-blue">{ROLE_LABELS[u.role]}</span></td>
        <td><span className={`badge ${u.isActive ? "badge-green" : "badge-gray"}`}>{u.isActive ? "Active" : "Inactive"}</span></td>
        <td style={{ color: "#66738d", fontSize: 12 }}>{u.createdAt ? format(new Date(u.createdAt), "MMM d, yyyy") : "—"}</td>
        <td onClick={(e) => e.stopPropagation()}>
          <div style={{ display: "flex", gap: 6 }}>
            <button className="icon-btn blue" title="View Dashboard" onClick={() => navigate(`/members/${uid}`)}>
              <Eye size={15} />
            </button>
            {isAdmin && (
              <button
                className={`icon-btn ${u.isActive ? "red" : "green"}`}
                title={u.isActive ? "Deactivate" : "Activate"}
                onClick={() => handleToggleActive(u)}
              >
                {u.isActive ? <X size={15} /> : <Check size={15} />}
              </button>
            )}
          </div>
        </td>
      </tr>
    );
  };

  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Team Members</h1>
          <p>{isAdmin ? "Manage your team and approval requests." : "View your teammates."}</p>
        </div>
      </div>

      {/* Tabs — only admin/sub_admin see pending/rejected */}
      <div style={{ display: "flex", gap: 4, marginBottom: 20, borderBottom: "2px solid #e2e8f0" }}>
        {[
          { key: "members", label: "Team Members", count: approvedMembers.length },
          ...(canManage ? [
            { key: "pending", label: "Pending Requests", count: pendingUsers.length, highlight: pendingUsers.length > 0 },
            { key: "rejected", label: "Rejected", count: rejectedUsers.length },
          ] : [])
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            style={{
              padding: "10px 18px", border: "none", background: "none", cursor: "pointer",
              fontSize: 13, fontWeight: 600,
              color: tab === t.key ? "#2563EB" : "#66738d",
              borderBottom: tab === t.key ? "2px solid #2563EB" : "2px solid transparent",
              marginBottom: -2, display: "flex", alignItems: "center", gap: 8
            }}
          >
            {t.label}
            <span style={{
              background: t.highlight ? "#ef3348" : "#e2e8f0",
              color: t.highlight ? "white" : "#475569",
              borderRadius: 20, padding: "1px 8px", fontSize: 11, fontWeight: 700
            }}>{t.count}</span>
          </button>
        ))}
      </div>

      <div className="panel">
        <div className="table-toolbar">
          <div className="search-box">
            <Search size={17} />
            <input placeholder="Search by name or email..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>

        {tab === "members" && (
          <>
            {/* Card grid for smaller screens / clean view */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 12, marginBottom: 16 }} className="members-card-grid">
              {filterList(approvedMembers).length === 0 ? (
                <p style={{ color: "#8793a9", fontSize: 13 }}>No members found.</p>
              ) : filterList(approvedMembers).map((u) => <MemberCard key={u._id || u.id} u={u} />)}
            </div>
          </>
        )}

        {tab === "pending" && canManage && (
          <div className="table-wrapper">
            {filterList(pendingUsers).length === 0 ? (
              <div className="empty-state"><p>No pending requests.</p></div>
            ) : (
              <table className="data-table">
                <thead>
                  <tr><th>Member</th><th>Requested On</th>{isAdmin && <th>Actions</th>}</tr>
                </thead>
                <tbody>
                  {filterList(pendingUsers).map((u) => (
                    <tr key={u._id || u.id}>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <div className="table-avatar-initials" style={{ background: u.color || "#3B82F6" }}>
                            {u.name?.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <div style={{ fontWeight: 600, color: "#1b2948", fontSize: 13 }}>{u.name}</div>
                            <div style={{ fontSize: 11, color: "#8793a9" }}>{u.email}</div>
                          </div>
                        </div>
                      </td>
                      <td style={{ color: "#66738d", fontSize: 12 }}>{u.createdAt ? format(new Date(u.createdAt), "MMM d, yyyy · h:mm a") : "—"}</td>
                      {isAdmin && (
                        <td>
                          <div style={{ display: "flex", gap: 6 }}>
                            <button className="icon-btn green" title="Approve" onClick={() => { setApproveModal(u); setApproveRole("member"); }}>
                              <UserCheck size={15} />
                            </button>
                            <button className="icon-btn red" title="Reject" onClick={() => handleApprove(u._id || u.id, "rejected")}>
                              <UserX size={15} />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {tab === "rejected" && canManage && (
          <div className="table-wrapper">
            {filterList(rejectedUsers).length === 0 ? (
              <div className="empty-state"><p>No rejected users.</p></div>
            ) : (
              <table className="data-table">
                <thead>
                  <tr><th>Member</th><th>Rejected On</th></tr>
                </thead>
                <tbody>
                  {filterList(rejectedUsers).map((u) => (
                    <tr key={u._id || u.id}>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <div className="table-avatar-initials" style={{ background: "#94a3b8" }}>
                            {u.name?.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <div style={{ fontWeight: 600, color: "#1b2948", fontSize: 13 }}>{u.name}</div>
                            <div style={{ fontSize: 11, color: "#8793a9" }}>{u.email}</div>
                          </div>
                        </div>
                      </td>
                      <td style={{ color: "#66738d", fontSize: 12 }}>{u.createdAt ? format(new Date(u.createdAt), "MMM d, yyyy") : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>

      {approveModal && (
        <div className="modal-overlay">
          <div className="modal">
            <h3>Approve Member</h3>
            <p style={{ color: "#66738d", fontSize: 13, marginBottom: 16 }}>Approving <strong>{approveModal.name}</strong></p>
            <div className="form-group">
              <label>Assign Role</label>
              <select value={approveRole} onChange={(e) => setApproveRole(e.target.value)} className="filter-select" style={{ width: "100%" }}>
                <option value="member">Member</option>
                <option value="sub_admin">Sub Admin</option>
              </select>
            </div>
            <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
              <button className="btn-primary" onClick={() => handleApprove(approveModal._id || approveModal.id, "approved")}>Approve</button>
              <button className="btn-secondary" onClick={() => setApproveModal(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
