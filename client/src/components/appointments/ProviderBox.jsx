import { Link } from 'react-router';
import Icon from '../ui/Icon';
import useLanguage from '../../hooks/useLanguage';

// Who the patient is seeing: a doctor at a clinic, or a test at a lab.
// Used on My appointments, the rating page and the report-a-problem page.
export default function ProviderBox({ appointment: a }) {
  const { t } = useLanguage();
  if (a.type === 'lab') {
    return (
      <div className="mt-4 rounded-xl bg-slate-50 dark:bg-slate-950 p-4 text-sm">
        <p className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-100">
          <Icon name="flask" className="h-4 w-4 text-sky-600 dark:text-sky-400" />
          {a.test?.name} · ₹{a.price}
        </p>
        {a.lab && (
          <Link to={`/labs/${a.lab.id}`} className="mt-1 block text-slate-700 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-400">
            {a.lab.name}, {a.lab.address}
          </Link>
        )}
        <p className="mt-1 text-slate-500 dark:text-slate-400">
          {a.homeCollection ? t('appointments.homeCollectionAt', { address: a.collectionAddress }) : t('appointments.atLab')}
        </p>
      </div>
    );
  }
  return (
    <div className="mt-4 rounded-xl bg-slate-50 dark:bg-slate-950 p-4 text-sm">
      <Link to={`/doctors/${a.doctor.id}`} className="font-semibold text-slate-900 dark:text-slate-100 hover:text-emerald-700 dark:hover:text-emerald-400">
        Dr. {a.doctor.name}
      </Link>
      <p className="text-slate-600 dark:text-slate-400">
        {t(`specialties.${a.doctor.specialty}`)} · ₹{a.doctor.fee}
      </p>
      {a.clinic && (
        <p className="mt-1 text-slate-500 dark:text-slate-400">
          {a.clinic.name}, {a.clinic.address}
        </p>
      )}
    </div>
  );
}
