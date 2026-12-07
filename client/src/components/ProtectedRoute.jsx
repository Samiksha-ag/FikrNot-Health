import { Navigate, Outlet, useLocation } from 'react-router';
import useAuth from '../hooks/useAuth';

// Wrap routes that need login. Optionally limit to some roles:
// <Route element={<ProtectedRoute roles={['admin']} />}> ... </Route>
export default function ProtectedRoute({ roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <p className="py-10 text-center text-slate-500">Loading… / लोड हो रहा है…</p>;
  }

  // Not logged in: go to login, and remember where we wanted to go
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  // Logged in but wrong role
  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}
