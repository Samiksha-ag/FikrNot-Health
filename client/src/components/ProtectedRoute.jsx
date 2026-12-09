import { Navigate, Outlet, useLocation } from 'react-router';
import Spinner from './ui/Spinner';
import useAuth from '../hooks/useAuth';
import useLanguage from '../hooks/useLanguage';

// Wrap routes that need login. Optionally limit to some roles:
// <Route element={<ProtectedRoute roles={['admin']} />}> ... </Route>
export default function ProtectedRoute({ roles }) {
  const { user, loading } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-3 py-24 text-slate-500 dark:text-slate-400">
        <Spinner />
        {t('common.loading')}
      </div>
    );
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
