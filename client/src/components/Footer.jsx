import { Link } from 'react-router';
import Logo from './ui/Logo';
import Icon from './ui/Icon';
import useLanguage from '../hooks/useLanguage';

export default function Footer() {
  const { t } = useLanguage();
  const year = new Date().getFullYear();

  return (
    <footer className="bg-slate-900 text-slate-300">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-3">
        <div className="md:col-span-2">
          <Link to="/" aria-label={t('nav.home')}>
            <Logo light />
          </Link>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-400">{t('footer.about')}</p>
        </div>

        <div>
          <h2 className="text-sm font-semibold text-white">{t('footer.product')}</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <a href="/#features" className="hover:text-white">
                {t('nav.features')}
              </a>
            </li>
            <li>
              <a href="/#how-it-works" className="hover:text-white">
                {t('nav.howItWorks')}
              </a>
            </li>
            <li>
              <a href="/#safety" className="hover:text-white">
                {t('nav.safety')}
              </a>
            </li>
            <li>
              <Link to="/feedback" className="hover:text-white">
                {t('footer.feedback')}
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-800">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-xs text-slate-400 sm:px-6 md:flex-row md:items-center md:justify-between">
          <p className="flex items-start gap-2">
            <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            {t('footer.disclaimer')}
          </p>
          <p className="shrink-0">{t('footer.rights', { year })}</p>
        </div>
      </div>
    </footer>
  );
}
