import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import LoginPage from './pages/LoginPage.jsx';
import ScraperDashboard from './pages/ScraperDashboard.jsx';
import LeadsList from './pages/LeadsList.jsx';
import LeadProfile from './pages/LeadProfile.jsx';
import AgentsPage from './pages/AgentsPage.jsx';
import HistoryPage from './pages/HistoryPage.jsx';
import RemindersPage from './pages/RemindersPage.jsx';

import AgentDashboard from './pages/AgentDashboard.jsx';
import { useAuth } from './context/AuthContext.jsx';

const Home = () => {
  const { user } = useAuth();
  if (user?.role === 'admin') return <ScraperDashboard />;
  return <AgentDashboard />;
};

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<LoginPage />} />
          
          {/* Protected Routes */}
          <Route path="/" element={
            <ProtectedRoute>
              <Home />
            </ProtectedRoute>
          } />
          
          <Route path="/leads" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <LeadsList />
            </ProtectedRoute>
          } />
          
          <Route path="/lead/:id" element={
            <ProtectedRoute>
              <LeadProfile />
            </ProtectedRoute>
          } />
          
          <Route path="/agents" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AgentsPage />
            </ProtectedRoute>
          } />
          
          <Route path="/history" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <HistoryPage />
            </ProtectedRoute>
          } />
          
          <Route path="/reminders" element={
            <ProtectedRoute>
              <RemindersPage />
            </ProtectedRoute>
          } />

          {/* Catch all redirect to home */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
