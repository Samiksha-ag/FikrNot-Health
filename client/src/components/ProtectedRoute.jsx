import { Navigate, Outlet, useLocation } from 'react-router';
import Icon from './ui/Icon';
import Spinner from './ui/Spinner';
import { btn } from './ui/styles';
import useAuth from '../hooks/useAuth';
import useLanguage from '../hooks/useLanguage';

// Wrap routes that need login. Optionally limit to some roles:
// <Route element={<ProtectedRoute roles={['admin']} />}> ... </Route>
export default function ProtectedRoute({ roles }) {
  const { user, loading, offline, retrySession } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 py-24 text-center text-slate-500 dark:text-slate-400">
        <span className="flex items-center gap-3">
          <Spinner />
          {t('common.loading')}
        </span>
        <span className="max-w-xs text-sm">{t('auth.session.waking')}</span>
      </div>
    );
  }

  // We have a saved login but couldn't reach the server to check it.
  // Don't send the person to the login page: they are not logged out.
  if (!user && offline) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center px-4 py-20 text-center" data-session-offline>
        <span className="grid h-14 w-14 place-items-center rounded-2xl bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300">
          <Icon name="refresh" className="h-7 w-7" />
        </span>
        <h1 className="mt-4 text-xl font-bold text-slate-900 dark:text-slate-100">{t('auth.session.offlineTitle')}</h1>
        <p className="mt-2 text-slate-600 dark:text-slate-400">{t('auth.session.offlineText')}</p>
        <button type="button" onClick={retrySession} className={`${btn.primary} ${btn.md} mt-6`}>
          {t('auth.session.retry')}
        </button>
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
