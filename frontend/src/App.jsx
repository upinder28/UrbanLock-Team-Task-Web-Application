import { Routes, Route, Navigate } from "react-router-dom";
import ScrollToTop from "./components/ScrollToTop";
import AppLayout from "./layouts/AppLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import LoginPage from "./pages/LoginPage";
import SignupPage from "./pages/SignupPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import DashboardPage from "./pages/DashboardPage";
import MembersPage from "./pages/MembersPage";
import MemberDashboardPage from "./pages/MemberDashboardPage";
import ActivityPage from "./pages/ActivityPage";
import SubAdminsPage from "./pages/SubAdminsPage";
import TasksPage from "./pages/TasksPage";
import KanbanPage from "./pages/KanbanPage";
import CalendarPage from "./pages/CalendarPage";
import GanttPage from "./pages/GanttPage";
import MeetingsPage from "./pages/MeetingsPage";
import CommentsPage from "./pages/CommentsPage";
import ContentPage from "./pages/ContentPage";
import SettingsPage from "./pages/SettingsPage";
import TeamsPage from "./pages/TeamsPage";
import { useAuth } from "./context/AuthContext";
import { usePushNotifications } from "./hooks/usePushNotifications";

function PushSetup() {
  const { user } = useAuth();
  usePushNotifications(user);
  return null;
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <PushSetup />
      <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />


      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/tasks" element={<TasksPage />} />
          <Route path="/kanban" element={<KanbanPage />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/meetings" element={<MeetingsPage />} />
          <Route path="/comments" element={<CommentsPage />} />
          <Route path="/content" element={<ContentPage />} />
          <Route path="/settings" element={<SettingsPage />} />

          {/* All logged-in users can view members and member dashboards */}
          <Route path="/members" element={<MembersPage />} />
          <Route path="/members/:userId" element={<MemberDashboardPage />} />
          <Route path="/activity" element={<ActivityPage />} />

          <Route element={<ProtectedRoute roles={["main_admin", "sub_admin"]} />}>
            <Route path="/teams" element={<TeamsPage />} />
            <Route path="/gantt" element={<GanttPage />} />
          </Route>

          <Route element={<ProtectedRoute roles={["main_admin"]} />}>
            <Route path="/sub-admins" element={<SubAdminsPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
