import Icon from '../ui/Icon';
import useLanguage from '../../hooks/useLanguage';

// Small pieces shared by the doctor and lab search pages.

export function FilterSelect({ id, label, value, onChange, options }) {
  return (
    <label htmlFor={id} className="flex min-w-0 flex-col gap-1 text-xs font-medium text-slate-500 dark:text-slate-400">
      {label}
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-11 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 text-sm font-medium text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

// Two big buttons: "Nearest" / "Cheapest"
// options: [{ value, icon, label }]
export function SortToggle({ options, value, onChange }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:max-w-md">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={`inline-flex h-12 items-center justify-center gap-2 rounded-xl border-2 text-sm font-semibold transition ${
            value === option.value
              ? 'border-emerald-600 bg-emerald-600 text-white'
              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-emerald-300 dark:hover:border-emerald-700'
          }`}
        >
          <Icon name={option.icon} className="h-4 w-4" />
          {option.label}
        </button>
      ))}
    </div>
  );
}

// Mobile only: switch between the result list and the map
export function ListMapSwitch({ view, onChange }) {
  const { t } = useLanguage();
  return (
    <div className="mt-5 grid grid-cols-2 gap-1 rounded-xl bg-slate-200/70 dark:bg-slate-700/70 p-1 lg:hidden">
      {['list', 'map'].map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={view === option}
          onClick={() => onChange(option)}
          className={`h-10 rounded-lg text-sm font-semibold ${view === option ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow' : 'text-slate-600 dark:text-slate-400'}`}
        >
          {t(`search.view.${option}`)}
        </button>
      ))}
    </div>
  );
}
