import Icon from './ui/Icon';
import useLanguage from '../hooks/useLanguage';

// Two-column frame for Login / Signup: brand panel on the left (desktop), form on the right
export default function AuthShell({ children }) {
  const { t } = useLanguage();
  const points = t('auth.side.points');

  return (
    <div className="bg-slate-50 dark:bg-slate-950">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-2 lg:py-16">
        <aside className="relative hidden overflow-hidden rounded-3xl bg-linear-to-br from-emerald-600 to-teal-700 p-10 text-white lg:flex lg:flex-col lg:justify-between">
          <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-white/10" />
          <div className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-white/5" />

          <div className="relative">
            <h2 className="text-3xl font-bold tracking-tight">{t('auth.side.title')}</h2>
            <p className="mt-3 max-w-sm text-emerald-50/90">{t('auth.side.subtitle')}</p>
            <ul className="mt-10 space-y-5">
              {points.map((point) => (
                <li key={point} className="flex items-center gap-3">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/20">
                    <Icon name="check" className="h-4 w-4" />
                  </span>
                  <span className="font-medium">{point}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="relative mt-12 flex items-center gap-3 rounded-2xl bg-white/10 p-4 text-sm backdrop-blur">
            <Icon name="shieldCheck" className="h-8 w-8 shrink-0" />
            <p>{t('auth.note')}</p>
          </div>
        </aside>

        <div className="flex items-start justify-center lg:items-center">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </div>
    </div>
  );
}
