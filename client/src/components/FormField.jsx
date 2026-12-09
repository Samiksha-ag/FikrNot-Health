// A labelled input with an optional hint, error message and a slot on the right
// (used for the show/hide password button).
export default function FormField({ id, label, optionalLabel, hint, error, trailing, ...inputProps }) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="flex items-baseline justify-between text-sm font-medium text-slate-700 dark:text-slate-300">
        <span>{label}</span>
        {optionalLabel && <span className="text-xs font-normal text-slate-400">{optionalLabel}</span>}
      </label>

      <div className="relative">
        <input
          id={id}
          name={id}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={`block h-12 w-full rounded-xl border bg-white dark:bg-slate-900 px-4 text-base text-slate-900 dark:text-slate-100 shadow-xs outline-none transition placeholder:text-slate-400 focus:ring-4 ${
            trailing ? 'pr-12' : ''
          } ${
            error
              ? 'border-red-400 focus:border-red-500 focus:ring-red-500/15'
              : 'border-slate-300 dark:border-slate-600 focus:border-emerald-500 focus:ring-emerald-500/15'
          }`}
          {...inputProps}
        />
        {trailing && <div className="absolute inset-y-0 right-0 flex items-center pr-1.5">{trailing}</div>}
      </div>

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
