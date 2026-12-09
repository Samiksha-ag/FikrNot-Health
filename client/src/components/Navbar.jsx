import { useCallback, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import Logo from './ui/Logo';
import Icon from './ui/Icon';
import { btn } from './ui/styles';
import LanguageSwitcher from './LanguageSwitcher';
import useAuth from '../hooks/useAuth';
import useLanguage from '../hooks/useLanguage';
import useClickOutside from '../hooks/useClickOutside';

// Section links on the home page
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
        className="flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white pl-1 pr-3 transition hover:bg-slate-50"
      >
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-600 text-sm font-semibold text-white">
          {initialsOf(user.name)}
        </span>
        <span className="max-w-32 truncate text-sm font-medium text-slate-700">{user.name}</span>
        <Icon name="chevronDown" className="h-4 w-4 text-slate-400" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-30 mt-2 w-60 rounded-xl border border-slate-200 bg-white p-1 shadow-lg"
        >
          <div className="border-b border-slate-100 px-3 py-2.5">
            <p className="truncate text-sm font-semibold text-slate-900">{user.name}</p>
            <p className="truncate text-xs text-slate-500">{user.email || user.phone}</p>
          </div>
          <Link
            to="/dashboard"
            role="menuitem"
            onClick={close}
            className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50"
          >
            <Icon name="layout" className="h-4 w-4 text-slate-500" />
            {t('nav.dashboard')}
          </Link>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              close();
              onLogout();
            }}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm text-red-600 hover:bg-red-50"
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
  // The assistant is for patients (guests are asked to log in first)
  const showAssistant = !user || user.role === 'patient';

  const handleLogout = () => {
    logout();
    closeMobile();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link to="/" aria-label={t('nav.home')} onClick={closeMobile}>
          <Logo />
        </Link>

        {/* Desktop */}
        <div className="hidden items-center gap-1 md:flex">
          <Link
            to="/doctors"
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50"
          >
            <Icon name="search" className="h-4 w-4" />
            {t('nav.findDoctors')}
          </Link>
          <Link
            to="/tests"
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50"
          >
            <Icon name="flask" className="h-4 w-4" />
            {t('nav.labTests')}
          </Link>
          {showAssistant && (
            <Link
              to="/assistant"
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50"
            >
              <Icon name="sparkles" className="h-4 w-4" />
              {t('nav.assistant')}
            </Link>
          )}
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              {t(link.key)}
            </a>
          ))}
        </div>

        <div className="hidden items-center gap-3 md:flex">
          <LanguageSwitcher />
          {user ? (
            <UserMenu user={user} onLogout={handleLogout} />
          ) : (
            <>
              <Link to="/login" className={`${btn.ghost} ${btn.sm}`}>
                {t('nav.login')}
              </Link>
              <Link to="/signup" className={`${btn.primary} ${btn.sm}`}>
                {t('nav.signup')}
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((o) => !o)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-menu"
          aria-label={mobileOpen ? t('nav.closeMenu') : t('nav.openMenu')}
          className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 text-slate-700 md:hidden"
        >
          <Icon name={mobileOpen ? 'x' : 'menu'} className="h-5 w-5" />
        </button>
      </nav>

      {/* Mobile menu panel */}
      {mobileOpen && (
        <div id="mobile-menu" className="border-t border-slate-200 bg-white px-4 pb-5 pt-3 md:hidden">
          {user && (
            <div className="mb-3 rounded-xl bg-slate-50 px-3 py-2.5">
              <p className="truncate font-semibold text-slate-900">{user.name}</p>
              <p className="truncate text-sm text-slate-500">{user.email || user.phone}</p>
            </div>
          )}

          <div className="flex flex-col">
            <Link
              to="/doctors"
              onClick={closeMobile}
              className="flex items-center gap-2 rounded-lg px-3 py-3 font-semibold text-emerald-700 hover:bg-emerald-50"
            >
              <Icon name="search" className="h-4 w-4" />
              {t('nav.findDoctors')}
            </Link>
            <Link
              to="/tests"
              onClick={closeMobile}
              className="flex items-center gap-2 rounded-lg px-3 py-3 font-semibold text-emerald-700 hover:bg-emerald-50"
            >
              <Icon name="flask" className="h-4 w-4" />
              {t('nav.labTests')}
            </Link>
            {showAssistant && (
              <Link
                to="/assistant"
                onClick={closeMobile}
                className="flex items-center gap-2 rounded-lg px-3 py-3 font-semibold text-emerald-700 hover:bg-emerald-50"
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
                className="rounded-lg px-3 py-3 font-medium text-slate-700 hover:bg-slate-50"
              >
                {t(link.key)}
              </a>
            ))}
            {user && (
              <Link
                to="/dashboard"
                onClick={closeMobile}
                className="rounded-lg px-3 py-3 font-medium text-slate-700 hover:bg-slate-50"
              >
                {t('nav.dashboard')}
              </Link>
            )}
          </div>

          <div className="mt-3 border-t border-slate-100 pt-4">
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
