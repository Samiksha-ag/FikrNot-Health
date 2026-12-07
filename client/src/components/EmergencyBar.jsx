import Icon from './ui/Icon';
import useLanguage from '../hooks/useLanguage';

// Safety: emergency help is always one tap away, on every page
export default function EmergencyBar() {
  const { t } = useLanguage();
  return (
    <div className="bg-red-600 text-white">
      <a
        href="tel:108"
        className="mx-auto flex max-w-6xl items-center justify-center gap-2 px-4 py-1.5 text-sm font-medium hover:underline"
      >
        <Icon name="phone" className="h-4 w-4" />
        {t('emergency')}
      </a>
    </div>
  );
}
