// A labelled multi-line text box that looks like FormField
export default function TextAreaField({ id, label, hint, error, rows = 3, ...textareaProps }) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-slate-700 dark:text-slate-300">
        {label}
      </label>
      <textarea
        id={id}
        name={id}
        rows={rows}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className={`block w-full rounded-xl border bg-white dark:bg-slate-900 px-4 py-3 text-base text-slate-900 dark:text-slate-100 shadow-xs outline-none transition placeholder:text-slate-400 focus:ring-4 ${
          error
            ? 'border-red-400 focus:border-red-500 focus:ring-red-500/15'
            : 'border-slate-300 dark:border-slate-600 focus:border-emerald-500 focus:ring-emerald-500/15'
        }`}
        {...textareaProps}
      />
      {hint && !error && (
        <p id={`${id}-hint`} className="text-sm text-slate-500 dark:text-slate-400">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-sm font-medium text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
