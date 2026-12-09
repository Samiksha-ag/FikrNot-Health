// FikrNot logo: a medical cross in a rounded square + wordmark
export default function Logo({ light = false }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-600 text-white shadow-md shadow-emerald-600/25">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
          <path d="M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z" />
        </svg>
      </span>
      <span
        className={`text-xl font-bold tracking-tight ${light ? 'text-white' : 'text-slate-900 dark:text-slate-100'}`}
      >
        Fikr<span className={light ? 'text-emerald-300' : 'text-emerald-600 dark:text-emerald-400'}>Not</span>
      </span>
    </span>
  );
}
