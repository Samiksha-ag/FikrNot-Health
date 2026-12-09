import { Link } from 'react-router';
import Icon from '../ui/Icon';
import { btn, card } from '../ui/styles';
import useLanguage from '../../hooks/useLanguage';
import { WEEK_DAYS } from '../../constants/doctor';

// Building blocks shared by the doctor and lab application forms.

export function SectionTitle({ title, desc }) {
  return (
    <div className="mb-6">
      <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">{title}</h2>
      {desc && <p className="mt-1 text-slate-600 dark:text-slate-400">{desc}</p>}
    </div>
  );
}

// Numbered circles at the top of a multi-step form
export function Stepper({ names, icons, step }) {
  return (
    <ol className="mt-6 grid gap-2" style={{ gridTemplateColumns: `repeat(${names.length}, minmax(0, 1fr))` }}>
      {names.map((name, index) => {
        const done = index < step;
        const current = index === step;
        return (
          <li key={name} className="flex flex-col items-center gap-1.5 text-center">
            <span
              className={`grid h-10 w-10 place-items-center rounded-full border-2 transition ${
                done
                  ? 'border-emerald-600 bg-emerald-600 text-white'
                  : current
                    ? 'border-emerald-600 bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400'
                    : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-400'
              }`}
            >
              <Icon name={done ? 'check' : icons[index]} className="h-5 w-5" />
            </span>
            <span className={`text-xs font-semibold sm:text-sm ${current ? 'text-slate-900 dark:text-slate-100' : 'text-slate-500 dark:text-slate-400'}`}>{name}</span>
          </li>
        );
      })}
    </ol>
  );
}

// Summary box on the "check and submit" step
export function ReviewBlock({ title, onEdit, editLabel, rows }) {
  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
        <button type="button" onClick={onEdit} className="text-sm font-semibold text-emerald-700 dark:text-emerald-400 hover:underline">
          {editLabel}
        </button>
      </div>
      <dl className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 py-2">
            <dt className="text-slate-500 dark:text-slate-400">{label}</dt>
            <dd className="text-right font-medium text-slate-900 dark:text-slate-100">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

// Opening days and times: one row per day or shift, e.g. Mon 10:00–13:00
export function TimingsEditor({ label, timings, onChange, error, defaultRow = { open: '10:00', close: '13:00' } }) {
  const { t } = useLanguage();

  const updateRow = (index, field, value) => onChange(timings.map((row, i) => (i === index ? { ...row, [field]: value } : row)));
  const addRow = () => {
    const usedDays = timings.map((row) => row.day);
    const nextDay = WEEK_DAYS.find((day) => !usedDays.includes(day)) || 'Mon';
    const last = timings[timings.length - 1];
    onChange([...timings, { day: nextDay, open: last?.open || defaultRow.open, close: last?.close || defaultRow.close }]);
  };
  const removeRow = (index) => onChange(timings.filter((_, i) => i !== index));

  return (
    <fieldset className="space-y-3">
      <legend className="text-sm font-medium text-slate-700 dark:text-slate-300">{label}</legend>
      {timings.map((row, index) => (
        <div key={index} className="flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-1 text-xs text-slate-500 dark:text-slate-400">
            {t('apply.clinic.day')}
            <select
              value={row.day}
              onChange={(e) => updateRow(index, 'day', e.target.value)}
              className="h-11 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 text-sm text-slate-900 dark:text-slate-100"
            >
              {WEEK_DAYS.map((day) => (
                <option key={day} value={day}>
                  {t(`days.${day}`)}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs text-slate-500 dark:text-slate-400">
            {t('apply.clinic.open')}
            <input
              type="time"
              value={row.open}
              onChange={(e) => updateRow(index, 'open', e.target.value)}
              className="h-11 rounded-lg border border-slate-300 dark:border-slate-600 px-3 text-sm text-slate-900 dark:text-slate-100"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs text-slate-500 dark:text-slate-400">
            {t('apply.clinic.close')}
            <input
              type="time"
              value={row.close}
              onChange={(e) => updateRow(index, 'close', e.target.value)}
              className="h-11 rounded-lg border border-slate-300 dark:border-slate-600 px-3 text-sm text-slate-900 dark:text-slate-100"
            />
          </label>
          {timings.length > 1 && (
            <button
              type="button"
              onClick={() => removeRow(index)}
              aria-label={t('apply.clinic.removeTiming')}
              className="grid h-11 w-11 place-items-center rounded-lg text-slate-500 dark:text-slate-400 hover:bg-red-50 dark:hover:bg-red-950/40 hover:text-red-600 dark:hover:text-red-400"
            >
              <Icon name="trash" className="h-5 w-5" />
            </button>
          )}
        </div>
      ))}
      {timings.length < 14 && (
        <button type="button" onClick={addRow} className={`${btn.ghost} ${btn.sm} text-emerald-700 dark:text-emerald-400`}>
          <Icon name="plus" className="h-4 w-4" />
          {t('apply.clinic.addTiming')}
        </button>
      )}
      {error && <p className="text-sm font-medium text-red-600 dark:text-red-400">{error}</p>}
    </fieldset>
  );
}

export function UploadProgress({ progress }) {
  const { t } = useLanguage();
  return (
    <div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <div className="h-full bg-emerald-500 transition-all" style={{ width: `${progress}%` }} />
      </div>
      <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">{progress < 100 ? t('apply.uploading', { progress }) : t('apply.saving')}</p>
    </div>
  );
}

// Shown instead of the form until the mobile number and email are verified
export function VerifyFirstCard({ desc }) {
  const { t } = useLanguage();
  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <div className={`${card} p-8 text-center`}>
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300">
          <Icon name="shieldCheck" className="h-7 w-7" />
        </span>
        <h1 className="mt-4 text-2xl font-bold text-slate-900 dark:text-slate-100">{t('apply.verifyFirst.title')}</h1>
        <p className="mt-2 text-slate-600 dark:text-slate-400">{desc}</p>
        <Link to="/verify" className={`${btn.primary} ${btn.md} mt-6`}>
          {t('apply.verifyFirst.button')}
        </Link>
      </div>
    </div>
  );
}

// Consent checkbox at the end of an application
export function ConsentBox({ checked, onChange, text, error }) {
  return (
    <>
      <label
        className={`flex cursor-pointer gap-3 rounded-xl border p-4 text-sm ${
          error ? 'border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40' : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950'
        }`}
      >
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="mt-0.5 h-5 w-5 shrink-0 accent-emerald-600"
        />
        <span className="text-slate-700 dark:text-slate-300">{text}</span>
      </label>
      {error && <p className="text-sm font-medium text-red-600 dark:text-red-400">{error}</p>}
    </>
  );
}
