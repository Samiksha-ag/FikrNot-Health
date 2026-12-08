import Icon from './ui/Icon';
import useLanguage from '../hooks/useLanguage';

const STYLES = {
  requested: { box: 'bg-amber-100 text-amber-800', icon: 'clock' },
  accepted: { box: 'bg-emerald-100 text-emerald-800', icon: 'checkCircle' },
  completed: { box: 'bg-slate-100 text-slate-700', icon: 'check' },
  cancelled: { box: 'bg-red-50 text-red-700', icon: 'xCircle' },
  referred: { box: 'bg-red-100 text-red-800', icon: 'alert' },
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
