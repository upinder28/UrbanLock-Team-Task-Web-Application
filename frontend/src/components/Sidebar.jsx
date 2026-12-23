import { NavLink } from "react-router-dom";
import { Home, Users, CheckSquare, LayoutGrid, CalendarDays, ChartNoAxesColumn, Video, MessageSquare, Image, Settings, UserCog, UsersRound } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const allMenuItems = [
  { name: "Overview", path: "/", icon: Home, roles: ["main_admin", "sub_admin", "member"] },
  { name: "Team Members", path: "/members", icon: Users, roles: ["main_admin", "sub_admin", "member"] },
  { name: "Sub-Admins", path: "/sub-admins", icon: UserCog, roles: ["main_admin"] },
  { name: "Teams", path: "/teams", icon: UsersRound, roles: ["main_admin", "sub_admin"] },
  { name: "Tasks", path: "/tasks", icon: CheckSquare, roles: ["main_admin", "sub_admin", "member"] },
  { name: "Workflow", path: "/kanban", icon: LayoutGrid, roles: ["main_admin", "sub_admin", "member"] },
  { name: "Calendar", path: "/calendar", icon: CalendarDays, roles: ["main_admin", "sub_admin", "member"] },
  { name: "Timeline", path: "/gantt", icon: ChartNoAxesColumn, roles: ["main_admin", "sub_admin"] },
  { name: "Meetings", path: "/meetings", icon: Video, roles: ["main_admin", "sub_admin", "member"] },
  { name: "Discussions", path: "/comments", icon: MessageSquare, roles: ["main_admin", "sub_admin", "member"] },
  { name: "Content & Proof", path: "/content", icon: Image, roles: ["main_admin", "sub_admin", "member"] },
  { name: "Settings", path: "/settings", icon: Settings, roles: ["main_admin", "sub_admin", "member"] },
];

export default function Sidebar({ open, onClose }) {
  const { user } = useAuth();
  const menuItems = allMenuItems.filter((item) => item.roles.includes(user?.role));

  return (
    <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
      <div className="sidebar-menu">
        <p className="sidebar-label">MAIN MENU</p>
        {menuItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/"}
              className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}
              onClick={onClose}
            >
              <Icon size={21} strokeWidth={2.3} />
              <span>{item.name}</span>
            </NavLink>
          );
        })}
      </div>
    </aside>
  );
}
