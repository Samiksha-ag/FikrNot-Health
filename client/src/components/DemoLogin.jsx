import { useEffect, useState } from 'react';
import api, { getErrorMessage } from '../api/client';
import Alert from './ui/Alert';
import Icon from './ui/Icon';
import Spinner from './ui/Spinner';
import useAuth from '../hooks/useAuth';
import useLanguage from '../hooks/useLanguage';

// "Try a demo" buttons: one click into any role, no password. Shown only when the server
// has demo login switched on (DEMO_LOGIN=on). Demo accounts only ever see demo data.
const ROLES = [
  { role: 'patient', icon: 'user', goTo: '/dashboard' },
  { role: 'doctor', icon: 'stethoscope', goTo: '/doctor/appointments' },
  { role: 'lab', icon: 'flask', goTo: '/lab/bookings' },
  { role: 'pharmacy', icon: 'pill', goTo: '/pharmacy/orders' },
  { role: 'admin', icon: 'shieldCheck', goTo: '/admin' },
];

// onStart(path) tells the login page where to go once the demo account is logged in
export default function DemoLogin({ onStart }) {
  const { demoLogin } = useAuth();
  const { t } = useLanguage();
  const [enabled, setEnabled] = useState(false);
  const [busyRole, setBusyRole] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api
      .get('/auth/demo-status')
      .then(({ data }) => active && setEnabled(Boolean(data.enabled)))
      .catch(() => {}); // no demo buttons if the server cannot be reached
    return () => {
      active = false;
    };
  }, []);

  if (!enabled) return null;

  const tryRole = async ({ role, goTo }) => {
    setBusyRole(role);
    setError('');
    try {
      onStart(goTo);
      await demoLogin(role); // the login page then redirects to goTo
    } catch (err) {
      onStart(null);
      setError(getErrorMessage(err, t));
      setBusyRole(null);
    }
  };

  return (
    <section aria-labelledby="demo-title" className="mb-6 rounded-3xl border border-dashed border-amber-300 dark:border-amber-700 bg-amber-50/60 dark:bg-amber-950/20 p-6">
      <h2 id="demo-title" className="flex items-center gap-2 font-semibold text-slate-900 dark:text-slate-100">
        <Icon name="play" className="h-4 w-4 text-amber-600 dark:text-amber-400" />
        {t('demoLogin.title')}
      </h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{t('demoLogin.subtitle')}</p>

      <div className="mt-4 grid grid-cols-2 gap-3">
        {ROLES.map((item) => (
          <button
            key={item.role}
            type="button"
            data-demo-role={item.role}
            disabled={Boolean(busyRole)}
            onClick={() => tryRole(item)}
            className="flex min-h-16 items-center gap-3 rounded-2xl last:odd:col-span-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 text-left transition hover:border-amber-400 dark:hover:border-amber-600 disabled:opacity-60"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300">
              {busyRole === item.role ? <Spinner className="h-5 w-5" /> : <Icon name={item.icon} className="h-5 w-5" />}
            </span>
            <span>
              <span className="block text-sm font-semibold text-slate-900 dark:text-slate-100">{t(`demoLogin.roles.${item.role}.label`)}</span>
              <span className="block text-xs text-slate-500 dark:text-slate-400">{t(`demoLogin.roles.${item.role}.desc`)}</span>
            </span>
          </button>
        ))}
      </div>

      {error && (
        <div className="mt-4">
          <Alert>{error}</Alert>
        </div>
      )}
      <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">{t('demoLogin.note')}</p>
    </section>
  );
}
