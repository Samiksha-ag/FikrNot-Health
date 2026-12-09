import { Link, matchPath, useLocation } from 'react-router';
import Icon from './ui/Icon';
import useAuth from '../hooks/useAuth';
import useLanguage from '../hooks/useLanguage';

// Pages where the button would get in the way (forms, booking steps, the assistant itself)
const HIDDEN_ON = ['/assistant', '/login', '/signup', '/verify', '/book/*', '/book-lab/*', '/rate/*', '/report/*'];
// Pages with a sticky "Book" bar at the bottom on phones: lift the button above it
const ABOVE_BOOK_BAR = ['/doctors/:id', '/labs/:id'];

const matchesAny = (patterns, pathname) => patterns.some((pattern) => matchPath(pattern, pathname));

// Round ✨ button in the bottom-right corner that opens the AI assistant.
// Shown to guests (they are asked to log in first) and patients; doctors, labs and admins don't use it.
export default function FloatingAssistant() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { pathname } = useLocation();

  if (user && user.role !== 'patient') return null;
  if (matchesAny(HIDDEN_ON, pathname)) return null;

  const lift = matchesAny(ABOVE_BOOK_BAR, pathname) ? 'bottom-24 lg:bottom-6' : 'bottom-5 sm:bottom-6';

  return (
    <Link
      to="/assistant"
      aria-label={t('assistant.ask')}
      title={t('assistant.ask')}
      className={`fixed right-4 z-20 inline-flex h-14 items-center gap-2 rounded-full bg-emerald-600 px-4 font-semibold text-white shadow-lg shadow-emerald-600/30 transition hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-500/30 sm:right-6 sm:px-5 ${lift}`}
    >
      <Icon name="sparkles" className="h-6 w-6" />
      <span className="hidden sm:inline">{t('assistant.ask')}</span>
    </Link>
  );
}
