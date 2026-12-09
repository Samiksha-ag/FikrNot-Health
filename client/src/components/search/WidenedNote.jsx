import Icon from '../ui/Icon';
import useLanguage from '../../hooks/useLanguage';
import { DEFAULT_RADIUS } from '../../constants/search';

// Shown when nothing was found nearby and the server searched a wider area by itself
export default function WidenedNote({ km }) {
  const { t } = useLanguage();
  return (
    <p
      className="flex items-start gap-2 rounded-xl border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 px-4 py-3 text-sm text-sky-900 dark:text-sky-200"
      data-widened={km}
    >
      <Icon name="info" className="mt-0.5 h-4 w-4 shrink-0" />
      {t('search.widened', { from: DEFAULT_RADIUS, km })}
    </p>
  );
}
