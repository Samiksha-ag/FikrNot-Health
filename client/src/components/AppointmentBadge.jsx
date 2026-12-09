import Icon from './ui/Icon';
import useLanguage from '../hooks/useLanguage';

const STYLES = {
  requested: { box: 'bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300', icon: 'clock' },
  accepted: { box: 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300', icon: 'checkCircle' },
  completed: { box: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300', icon: 'check' },
  cancelled: { box: 'bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400', icon: 'xCircle' },
  referred: { box: 'bg-red-100 dark:bg-red-900/40 text-red-800 dark:text-red-300', icon: 'alert' },
};

// Status pill for a visit or lab booking. A referred visit shows "Referred to hospital" instead of "Done".
export default function AppointmentBadge({ appointment }) {
  const { t } = useLanguage();
  const key = appointment.referredToHospital ? 'referred' : appointment.status;
  const style = STYLES[key] || STYLES.requested;
  // A lab booking waits for the lab, not the doctor
  const label = key === 'requested' && appointment.type === 'lab' ? 'requestedLab' : key;

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${style.box}`}>
      <Icon name={style.icon} className="h-3.5 w-3.5" />
      {t(`apptStatus.${label}`)}
    </span>
  );
}
