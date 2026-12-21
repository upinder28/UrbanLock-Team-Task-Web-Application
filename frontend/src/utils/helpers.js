export const formatFileSize = (bytes) => {
  if (!bytes) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export const getInitials = (name = "") =>
  name.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2) || "?";

export const isOverdue = (dueDate, status) =>
  dueDate && new Date(dueDate) < new Date() && !["resolved", "closed"].includes(status);

export const roleLabel = (role) =>
  ({ main_admin: "Main Admin", sub_admin: "Sub Admin", member: "Member" }[role] || role);
