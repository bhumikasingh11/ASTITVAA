import { Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import MainLayout from "./layouts/MainLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminRoute from "./components/AdminRoute";

import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Explore from "./pages/Explore";
import PublicProfile from "./pages/PublicProfile";
import Saathi from "./pages/Saathi";
import SaathiHistory from "./pages/SaathiHistory";
import SaathiHistoryDetail from "./pages/SaathiHistoryDetail";
import Community from "./pages/Community";
import CommunityDetail from "./pages/CommunityDetail";
import MyAstitva from "./pages/MyAstitva";
import IdentityTab from "./pages/astitva/IdentityTab";
import StoryTab from "./pages/astitva/StoryTab";
import SkillsTab from "./pages/astitva/SkillsTab";
import ExperienceTab from "./pages/astitva/ExperienceTab";
import IdTab from "./pages/astitva/IdTab";
import NotFound from "./pages/NotFound";
import MoneyPlanner from "./pages/MoneyPlanner";
import KnowYourRights from "./pages/KnowYourRights";
import MyCases from "./pages/MyCases";
import NewCase from "./pages/NewCase";
import CaseDetail from "./pages/CaseDetail";
import FindHelp from "./pages/FindHelp";
import SOS from "./pages/SOS";
import AdminDashboard from "./pages/AdminDashboard";

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/explore" element={<Explore />} />
          <Route path="/explore/:publicId" element={<PublicProfile />} />
          <Route path="/community" element={<Community />} />
          <Route path="/community/:id" element={<CommunityDetail />} />
          <Route path="/saathi" element={<Saathi />} />
          <Route path="/find-help" element={<FindHelp />} />
          <Route path="/sos" element={<SOS />} />
          <Route path="/money-planner" element={<MoneyPlanner />} />
          <Route path="/know-your-rights" element={<KnowYourRights />} />

          <Route
            path="/saathi/history"
            element={
              <ProtectedRoute>
                <SaathiHistory />
              </ProtectedRoute>
            }
          />
          <Route
            path="/saathi/history/:id"
            element={
              <ProtectedRoute>
                <SaathiHistoryDetail />
              </ProtectedRoute>
            }
          />

          <Route
            path="/my-cases"
            element={
              <ProtectedRoute>
                <MyCases />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-cases/new"
            element={
              <ProtectedRoute>
                <NewCase />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-cases/:id"
            element={
              <ProtectedRoute>
                <CaseDetail />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin"
            element={
              <AdminRoute>
                <AdminDashboard />
              </AdminRoute>
            }
          />

          <Route
            path="/my-astitva"
            element={
              <ProtectedRoute>
                <MyAstitva />
              </ProtectedRoute>
            }
          >
            <Route index element={<IdentityTab />} />
            <Route path="story" element={<StoryTab />} />
            <Route path="skills" element={<SkillsTab />} />
            <Route path="experience" element={<ExperienceTab />} />
            <Route path="id" element={<IdTab />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </AuthProvider>
  );
}
