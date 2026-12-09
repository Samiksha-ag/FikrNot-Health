import { useCallback, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import Logo from './ui/Logo';
import Icon from './ui/Icon';
import { btn } from './ui/styles';
import LanguageSwitcher from './LanguageSwitcher';
import ThemeToggle from './ThemeToggle';
import useAuth from '../hooks/useAuth';
import useLanguage from '../hooks/useLanguage';
import useClickOutside from '../hooks/useClickOutside';

// Section links on the home page (phone menu only; the desktop bar has no room, and the footer has them too)
const NAV_LINKS = [
  { href: '/#features', key: 'nav.features' },
  { href: '/#how-it-works', key: 'nav.howItWorks' },
  { href: '/#safety', key: 'nav.safety' },
];

const initialsOf = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

// Avatar button with a small dropdown (Dashboard / Log out)
function UserMenu({ user, onLogout }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const close = useCallback(() => setOpen(false), []);
  useClickOutside(ref, close, open);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t('nav.account')}
        className="flex h-10 items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-1 pr-3 transition hover:bg-slate-50 dark:hover:bg-slate-800"
      >
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-600 text-sm font-semibold text-white">
          {initialsOf(user.name)}
        </span>
        <span className="max-w-32 truncate text-sm font-medium text-slate-700 dark:text-slate-300">{user.name}</span>
        <Icon name="chevronDown" className="h-4 w-4 text-slate-400" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-30 mt-2 w-60 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1 shadow-lg"
        >
          <div className="border-b border-slate-100 dark:border-slate-800 px-3 py-2.5">
            <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">{user.name}</p>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">{user.email || user.phone}</p>
          </div>
          <Link
            to="/dashboard"
            role="menuitem"
            onClick={close}
            className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Icon name="layout" className="h-4 w-4 text-slate-500 dark:text-slate-400" />
            {t('nav.dashboard')}
          </Link>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              close();
              onLogout();
            }}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
          >
            <Icon name="logOut" className="h-4 w-4" />
            {t('nav.logout')}
          </button>
        </div>
      )}
    </div>
  );
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const closeMobile = () => setMobileOpen(false);
  // The assistant and medicine orders are for patients (guests are asked to log in first)
  const showAssistant = !user || user.role === 'patient';

  const handleLogout = () => {
    logout();
    closeMobile();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-900/90 backdrop-blur">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link to="/" aria-label={t('nav.home')} onClick={closeMobile}>
          <Logo />
        </Link>

        {/* Desktop */}
        <div className="hidden items-center gap-1 lg:flex">
          <Link
            to="/doctors"
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold text-emerald-700 dark:text-emerald-400 transition hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
          >
            <Icon name="search" className="h-4 w-4" />
            {t('nav.findDoctors')}
          </Link>
          <Link
            to="/tests"
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold text-emerald-700 dark:text-emerald-400 transition hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
          >
            <Icon name="flask" className="h-4 w-4" />
            {t('nav.labTests')}
          </Link>
          {showAssistant && (
            <Link
              to="/medicines"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold text-emerald-700 dark:text-emerald-400 transition hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
            >
              <Icon name="pill" className="h-4 w-4" />
              {t('nav.medicines')}
            </Link>
          )}
          {showAssistant && (
            <Link
              to="/assistant"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold text-emerald-700 dark:text-emerald-400 transition hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
            >
              <Icon name="sparkles" className="h-4 w-4" />
              {t('nav.assistant')}
            </Link>
          )}
        </div>

        <div className="hidden items-center gap-3 lg:flex">
          <ThemeToggle />
          <LanguageSwitcher />
          {user ? (
            <UserMenu user={user} onLogout={handleLogout} />
          ) : (
            <>
              <Link to="/login" className={`${btn.ghost} ${btn.sm} whitespace-nowrap`}>
                {t('nav.login')}
              </Link>
              <Link to="/signup" className={`${btn.primary} ${btn.sm} whitespace-nowrap`}>
                {t('nav.signup')}
              </Link>
            </>
          )}
        </div>

        {/* Mobile: light/dark button stays visible next to the menu button */}
        <div className="flex items-center gap-2 lg:hidden">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-menu"
            aria-label={mobileOpen ? t('nav.closeMenu') : t('nav.openMenu')}
            className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
          >
            <Icon name={mobileOpen ? 'x' : 'menu'} className="h-5 w-5" />
          </button>
        </div>
      </nav>

      {/* Mobile menu panel */}
      {mobileOpen && (
        <div id="mobile-menu" className="border-t border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 pb-5 pt-3 lg:hidden">
          {user && (
            <div className="mb-3 rounded-xl bg-slate-50 dark:bg-slate-950 px-3 py-2.5">
              <p className="truncate font-semibold text-slate-900 dark:text-slate-100">{user.name}</p>
              <p className="truncate text-sm text-slate-500 dark:text-slate-400">{user.email || user.phone}</p>
            </div>
          )}

          <div className="flex flex-col">
            <Link
              to="/doctors"
              onClick={closeMobile}
              className="flex items-center gap-2 rounded-lg px-3 py-3 font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
            >
              <Icon name="search" className="h-4 w-4" />
              {t('nav.findDoctors')}
            </Link>
            <Link
              to="/tests"
              onClick={closeMobile}
              className="flex items-center gap-2 rounded-lg px-3 py-3 font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
            >
              <Icon name="flask" className="h-4 w-4" />
              {t('nav.labTests')}
            </Link>
            {showAssistant && (
              <Link
                to="/medicines"
                onClick={closeMobile}
                className="flex items-center gap-2 rounded-lg px-3 py-3 font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
              >
                <Icon name="pill" className="h-4 w-4" />
                {t('nav.medicines')}
              </Link>
            )}
            {showAssistant && (
              <Link
                to="/assistant"
                onClick={closeMobile}
                className="flex items-center gap-2 rounded-lg px-3 py-3 font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
              >
                <Icon name="sparkles" className="h-4 w-4" />
                {t('nav.assistant')}
              </Link>
            )}
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={closeMobile}
                className="rounded-lg px-3 py-3 font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                {t(link.key)}
              </a>
            ))}
            {user && (
              <Link
                to="/dashboard"
                onClick={closeMobile}
                className="rounded-lg px-3 py-3 font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                {t('nav.dashboard')}
              </Link>
            )}
          </div>

          <div className="mt-3 border-t border-slate-100 dark:border-slate-800 pt-4">
            <LanguageSwitcher align="left" />
          </div>

          <div className="mt-4 flex flex-col gap-2">
            {user ? (
              <button type="button" onClick={handleLogout} className={`${btn.secondary} ${btn.md}`}>
                <Icon name="logOut" className="h-4 w-4" />
                {t('nav.logout')}
              </button>
            ) : (
              <>
                <Link to="/signup" onClick={closeMobile} className={`${btn.primary} ${btn.md}`}>
                  {t('nav.signup')}
                </Link>
                <Link to="/login" onClick={closeMobile} className={`${btn.secondary} ${btn.md}`}>
                  {t('nav.login')}
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
