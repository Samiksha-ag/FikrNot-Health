import Icon from './ui/Icon';
import useLanguage from '../hooks/useLanguage';

// Amber pill shown INSTEAD of "Verified" on sample doctors and labs (made by the demo seed script).
// A demo provider was never verified, so the app never calls it verified.
export default function DemoBadge({ size = 'md' }) {
  const { t } = useLanguage();
  const sizing = size === 'lg' ? 'px-3 py-1.5 text-sm' : 'px-2.5 py-1 text-xs';
  return (
    <span
      title={t('demoData.badgeTitle')}
      className={`inline-flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-900/40 font-semibold text-amber-800 dark:text-amber-300 ${sizing}`}
    >
      <Icon name="info" className="h-3.5 w-3.5" />
      {t('demoData.badge')}
    </span>
  );
}

// Shown above search results when some of them are demo data, so "verified" is never claimed for them
export function DemoResultsNote({ results }) {
  const { t } = useLanguage();
  const count = results.filter((item) => item.isDemo).length;
  if (!count) return null;
  return (
    <p className="flex gap-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-sm text-amber-900 dark:text-amber-200">
      <Icon name="info" className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
      <span>{t(count === 1 ? 'demoData.resultsNoteOne' : 'demoData.resultsNote', { count })}</span>
    </p>
  );
}

// Shown on a demo profile in place of "What FikrNot verified"
export function DemoNotice({ kind }) {
  const { t } = useLanguage();
  return (
    <section className="rounded-2xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-6">
      <h2 className="flex items-center gap-2 font-semibold text-amber-900 dark:text-amber-200">
        <Icon name="info" className="h-5 w-5" />
        {t('demoData.title')}
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-amber-900 dark:text-amber-200">{t(`demoData.${kind}`)}</p>
    </section>
  );
}
