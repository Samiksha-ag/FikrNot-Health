import { Link } from 'react-router';
import Icon from '../components/ui/Icon';
import { btn } from '../components/ui/styles';
import useLanguage from '../hooks/useLanguage';

export default function NotFound() {
  const { t } = useLanguage();

  return (
    <div className="mx-auto flex max-w-lg flex-col items-center px-4 py-24 text-center">
      <p className="text-7xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">404</p>
      <h1 className="mt-4 text-2xl font-bold text-slate-900 dark:text-slate-100">{t('notFound.title')}</h1>
      <p className="mt-2 text-slate-600 dark:text-slate-400">{t('notFound.desc')}</p>
      <Link to="/" className={`${btn.primary} ${btn.md} mt-8`}>
        <Icon name="arrowRight" className="h-5 w-5 rotate-180" />
        {t('notFound.button')}
      </Link>
    </div>
  );
}
