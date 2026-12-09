import Icon from './ui/Icon';
import useAuth from '../hooks/useAuth';
import useLanguage from '../hooks/useLanguage';

// Shown on every page while someone uses a one-click demo account,
// so nobody types real health details into a shared demo.
export default function DemoAccountBar() {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  if (!user?.isDemo) return null;

  return (
    <div className="border-b border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 py-1.5 text-center text-sm">
        <span className="inline-flex items-center gap-1.5 font-medium">
          <Icon name="info" className="h-4 w-4 shrink-0" />
          {t(user.role === 'patient' ? 'demoLogin.bar.patient' : 'demoLogin.bar.shared')}
        </span>
        <button type="button" onClick={logout} className="font-semibold underline underline-offset-2 hover:no-underline">
          {t('demoLogin.bar.exit')}
        </button>
      </div>
    </div>
  );
}
