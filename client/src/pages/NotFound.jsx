import { Link } from 'react-router';

export default function NotFound() {
  return (
    <div className="rounded-2xl bg-white p-6 text-center shadow-sm">
      <h1 className="text-2xl font-bold">Page not found</h1>
      <p lang="hi" className="mt-1 text-slate-600">
        यह पेज नहीं मिला
      </p>
      <Link
        to="/"
        className="mt-5 inline-flex min-h-12 items-center rounded-xl bg-emerald-700 px-5 font-semibold text-white"
      >
        Go home / होम पर जाएं
      </Link>
    </div>
  );
}
