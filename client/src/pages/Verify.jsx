import { Link } from 'react-router';
import OtpCard from '../components/OtpCard';
import Icon from '../components/ui/Icon';
import { btn } from '../components/ui/styles';
import useAuth from '../hooks/useAuth';
import useLanguage from '../hooks/useLanguage';
import { isFullyVerified } from '../utils/verification';

export default function Verify() {
  const { user, updateUser } = useAuth();
  const { t } = useLanguage();
  const done = isFullyVerified(user);

  return (
    <div className="bg-slate-50 dark:bg-slate-950">
      <div className="mx-auto max-w-xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-emerald-600 text-white shadow-md shadow-emerald-600/25">
            <Icon name="shieldCheck" className="h-7 w-7" />
          </span>
          <h1 className="mt-5 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
            {t('verify.title')}
          </h1>
          <p className="mt-2 text-slate-600 dark:text-slate-400">{t('verify.subtitle')}</p>
        </div>

        <div className="mt-8 space-y-4">
          <OtpCard
            channel="phone"
            target={user.phone}
            required
            verified={user.phoneVerified}
            onVerified={updateUser}
          />
          {user.email && (
            <OtpCard
              channel="email"
              target={user.email}
              required={user.role !== 'patient'}
              verified={user.emailVerified}
              onVerified={updateUser}
            />
          )}
        </div>

        {done ? (
          <div className="mt-6 rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 p-5 text-center">
            <p className="font-semibold text-emerald-800 dark:text-emerald-300">{t('verify.allDone')}</p>
            <p className="mt-1 text-sm text-emerald-700 dark:text-emerald-400">{t('verify.allDoneDesc')}</p>
            <Link to="/dashboard" className={`${btn.primary} ${btn.md} mt-4`}>
              {t('verify.continue')}
              <Icon name="arrowRight" className="h-5 w-5" />
            </Link>
          </div>
        ) : (
          <div className="mt-6 text-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">{t('verify.why')}</p>
            <Link to="/dashboard" className="mt-3 inline-block text-sm font-semibold text-slate-600 dark:text-slate-400 hover:underline">
              {t('verify.skip')}
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
