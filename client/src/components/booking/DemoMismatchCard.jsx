import { useState } from 'react';
import { Link } from 'react-router';
import { getErrorMessage } from '../../api/client';
import Alert from '../ui/Alert';
import Icon from '../ui/Icon';
import Spinner from '../ui/Spinner';
import { btn, card } from '../ui/styles';
import useAuth from '../../hooks/useAuth';
import useLanguage from '../../hooks/useLanguage';

// Demo and real data never mix (the server enforces this too):
// - a real patient cannot book a demo doctor or lab: we offer a one-click demo patient instead
// - a demo patient cannot book a real doctor or lab
export default function DemoMismatchCard({ kind, providerIsDemo }) {
  const { demoLogin } = useAuth();
  const { t } = useLanguage();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const switchToDemo = async () => {
    setBusy(true);
    setError('');
    try {
      await demoLogin('patient'); // the page re-renders as the new demo patient
    } catch (err) {
      setError(getErrorMessage(err, t));
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <div className={`${card} p-8 text-center`}>
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300">
          <Icon name="info" className="h-7 w-7" />
        </span>
        <h1 className="mt-4 text-xl font-bold text-slate-900 dark:text-slate-100">
          {t(providerIsDemo ? `demoLogin.mismatch.demoProvider.${kind}` : 'demoLogin.mismatch.demoPatient.title')}
        </h1>
        <p className="mt-2 text-slate-600 dark:text-slate-400">
          {t(providerIsDemo ? 'demoLogin.mismatch.demoProvider.desc' : 'demoLogin.mismatch.demoPatient.desc')}
        </p>

        {error && (
          <div className="mt-4 text-left">
            <Alert>{error}</Alert>
          </div>
        )}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          {providerIsDemo && (
            <button type="button" onClick={switchToDemo} disabled={busy} className={`${btn.primary} ${btn.md}`}>
              {busy ? <Spinner className="h-5 w-5" /> : <Icon name="play" className="h-4 w-4" />}
              {t('demoLogin.mismatch.tryDemo')}
            </button>
          )}
          <Link to={kind === 'lab' ? '/tests' : '/doctors'} className={`${btn.secondary} ${btn.md}`}>
            {t('demoLogin.mismatch.backToSearch')}
          </Link>
        </div>
      </div>
    </div>
  );
}
