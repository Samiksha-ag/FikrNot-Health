import { Link, Outlet } from 'react-router';
import useAuth from '../hooks/useAuth';

// Shared frame for every page: header, page content, emergency footer
export default function Layout() {
  const { user, logout } = useAuth();

  return (
    <div className="flex min-h-svh flex-col">
      <header className="sticky top-0 z-10 bg-emerald-700 text-white shadow">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3 px-4 py-3">
          <Link to="/" className="flex flex-col leading-tight">
            <span className="text-2xl font-bold">FikrNot</span>
            <span className="text-xs text-emerald-100">pakka doctor, paas mein</span>
          </Link>

          {user ? (
            <div className="flex items-center gap-2">
              <Link to="/dashboard" className="max-w-28 truncate text-sm font-medium underline">
                {user.name}
              </Link>
              <button
                type="button"
                onClick={logout}
                className="min-h-11 rounded-lg bg-white/15 px-3 text-sm font-semibold hover:bg-white/25"
              >
                Logout
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="flex min-h-11 items-center rounded-lg bg-white px-4 font-semibold text-emerald-800"
            >
              Login
            </Link>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-xl flex-1 px-4 py-6">
        <Outlet />
      </main>

      {/* Safety: emergency help is always one tap away */}
      <footer className="bg-red-50 text-red-800">
        <a
          href="tel:108"
          className="mx-auto flex max-w-xl items-center justify-center gap-2 px-4 py-3 text-center font-semibold"
        >
          <span aria-hidden="true">🚑</span>
          <span>
            Emergency? Call 108 <span lang="hi">· आपातकाल? 108 पर कॉल करें</span>
          </span>
        </a>
      </footer>
    </div>
  );
}
