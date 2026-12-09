import { useEffect, useState } from 'react';
import api from '../api/client';
import Icon from './ui/Icon';
import useLanguage from '../hooks/useLanguage';

// Honest "pilot status" under the hero: how many REAL verified doctors and labs exist,
// and whether what visitors see is sample (Demo) data. Hidden until the numbers load.
export default function PilotStatus() {
  const { t } = useLanguage();
  const [stats, setStats] = useState(null);

  useEffect(() => {
    let active = true;
    api
      .get('/stats/public')
      .then(({ data }) => active && setStats(data))
      .catch(() => {}); // optional line: hide it if the API is asleep or down
    return () => {
      active = false;
    };
  }, []);

  if (!stats) return null;

  const real = stats.verifiedDoctors + stats.verifiedLabs;
  const demo = stats.demoDoctors + stats.demoLabs;
  let key = 'live';
  if (real === 0) key = 'demoOnly';
  else if (demo > 0) key = 'mixed';

  return (
    <p
      data-pilot-status={key}
      className={`mt-6 flex max-w-xl items-start gap-2 rounded-xl border px-4 py-3 text-sm ${
        key === 'live'
          ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
          : 'border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200'
      }`}
    >
      <Icon name="info" className="mt-0.5 h-4 w-4 shrink-0" />
      <span>
        <strong>{t('home.pilot.label')}</strong>{' '}
        {t(`home.pilot.${key}`, {
          doctors: stats.verifiedDoctors,
          labs: stats.verifiedLabs,
          demoDoctors: stats.demoDoctors,
          demoLabs: stats.demoLabs,
        })}
      </span>
    </p>
  );
}
