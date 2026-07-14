import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from './hooks/useAuth';

// Pages
import LoginPage from './pages/auth/LoginPage';
import AdminLayout from './components/admin/AdminLayout';
import AdminDashboard from './pages/admin/AdminDashboard';
import QuestionManager from './pages/admin/QuestionManager';
import TeamManager from './pages/admin/TeamManager';
import LiveResponses from './pages/admin/LiveResponses';
import Leaderboard from './pages/admin/Leaderboard';
import ParticipantDashboard from './pages/participant/ParticipantDashboard';

function ProtectedRoute({ children, requireRole }: { children: ReactNode, requireRole?: 'admin' | 'participant' }) {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (requireRole && profile?.role !== requireRole) {
    return <Navigate to={profile?.role === 'admin' ? '/admin' : '/participant'} replace />;
  }

  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        
        {/* Admin Routes */}
        <Route path="/admin" element={
          <ProtectedRoute requireRole="admin">
            <AdminLayout />
          </ProtectedRoute>
        }>
          <Route index element={<AdminDashboard />} />
          <Route path="questions" element={<QuestionManager />} />
          <Route path="teams" element={<TeamManager />} />
          <Route path="live" element={<LiveResponses />} />
          <Route path="leaderboard" element={<Leaderboard />} />
        </Route>

        {/* Participant Routes */}
        <Route path="/participant" element={
          <ProtectedRoute requireRole="participant">
            <ParticipantDashboard />
          </ProtectedRoute>
        } />

        {/* Root Redirect */}
        <Route path="/" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
