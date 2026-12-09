import Icon from './ui/Icon';
import useLanguage from '../hooks/useLanguage';

const STYLES = {
  verified: { box: 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300', icon: 'shieldCheck' },
  pending: { box: 'bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300', icon: 'clock' },
  rejected: { box: 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-400', icon: 'xCircle' },
  suspended: { box: 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300', icon: 'alert' },
  notApplied: { box: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400', icon: 'fileCheck' },
};

// Coloured pill for a verification status. "verified" doubles as the public Verified badge.
export default function StatusBadge({ status, size = 'md' }) {
  const { t } = useLanguage();
  const style = STYLES[status] || STYLES.notApplied;
  const sizing = size === 'lg' ? 'px-3.5 py-1.5 text-sm' : 'px-2.5 py-1 text-xs';

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full font-semibold ${style.box} ${sizing}`}>
      <Icon name={style.icon} className={size === 'lg' ? 'h-4 w-4' : 'h-3.5 w-3.5'} />
      {t(`badge.${status in STYLES ? status : 'notApplied'}`)}
    </span>
  );
}
