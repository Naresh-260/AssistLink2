import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';

import Landing           from './pages/Landing';
import Auth              from './pages/Auth';
import DashboardRecipient from './pages/DashboardRecipient';
import DashboardCaregiver from './pages/DashboardCaregiver';
import Booking           from './pages/Booking';
import LiveTracking      from './pages/LiveTracking';

// ── Loading screen ──
const Loader = () => (
  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: '#080808', flexDirection: 'column', gap: '1rem' }}>
    <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: '2rem', letterSpacing: '.08em', color: '#fff' }}>
      Assist<span style={{ color: '#FF6B00' }}>Link</span>
    </div>
    <div style={{ width: 40, height: 40, border: '3px solid rgba(255,107,0,0.2)', borderTop: '3px solid #FF6B00', borderRadius: '50%', animation: 'spin .8s linear infinite' }} />
    <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
  </div>
);

// ── Route: redirect to correct dashboard based on role ──
const DashboardRoute = () => {
  const { user } = useAuth();
  if (user?.role === 'caregiver') return <DashboardCaregiver />;
  return <DashboardRecipient />;
};

// ── Protected route: must be logged in ──
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <Loader />;
  return user ? children : <Navigate to="/auth" replace />;
};

// ── Public route: redirect to dashboard if already logged in ──
const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <Loader />;
  return !user ? children : <Navigate to="/dashboard" replace />;
};

const AppRoutes = () => (
  <Routes>
    <Route path="/"          element={<Landing />} />
    <Route path="/auth"      element={<PublicRoute><Auth /></PublicRoute>} />
    <Route path="/dashboard" element={<ProtectedRoute><DashboardRoute /></ProtectedRoute>} />
    <Route path="/booking"   element={<ProtectedRoute><Booking /></ProtectedRoute>} />
    <Route path="/tracking/:bookingId" element={<ProtectedRoute><LiveTracking /></ProtectedRoute>} />
    <Route path="*"          element={<Navigate to="/" replace />} />
  </Routes>
);

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}