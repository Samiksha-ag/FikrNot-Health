import { useState } from 'react';
import Icon from './ui/Icon';
import { btn } from './ui/styles';
import useLanguage from '../hooks/useLanguage';
import { RED_FLAGS, EMERGENCY_NUMBER, NEAREST_HOSPITAL_URL } from '../constants/safety';

// Shown when a danger sign is ticked. Booking (and later the AI) is blocked.
export function EmergencyPanel({ onBack }) {
  const { t } = useLanguage();
  return (
    <div role="alert" className="rounded-2xl border-2 border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 p-6 text-center sm:p-8">
      <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-red-600 text-white">
        <Icon name="alert" className="h-8 w-8" />
      </span>
      <h2 className="mt-4 text-2xl font-bold text-red-800 dark:text-red-300">{t('redFlags.emergency.title')}</h2>
      <p className="mx-auto mt-2 max-w-md text-red-900 dark:text-red-200">{t('redFlags.emergency.desc')}</p>
      <div className="mx-auto mt-6 flex max-w-sm flex-col gap-3">
        <a href={`tel:${EMERGENCY_NUMBER}`} className={`${btn.danger} ${btn.lg} text-lg`}>
          <Icon name="phone" className="h-5 w-5" />
          {t('redFlags.emergency.call', { number: EMERGENCY_NUMBER })}
        </a>
        <a href={NEAREST_HOSPITAL_URL} target="_blank" rel="noreferrer" className={`${btn.secondary} ${btn.lg}`}>
          <Icon name="mapPin" className="h-5 w-5" />
          {t('redFlags.emergency.hospital')}
        </a>
      </div>
      <p className="mt-6 text-sm text-red-800 dark:text-red-300">{t('redFlags.emergency.blocked')}</p>
      {onBack && (
        <button type="button" onClick={onBack} className="mt-3 text-sm font-semibold text-red-700 dark:text-red-400 underline">
          {t('redFlags.emergency.back')}
        </button>
      )}
    </div>
  );
}

/**
 * Danger-sign checklist. Must be answered before every booking.
 * onPass(selectedIds) is called only when nothing is ticked (selectedIds is then []).
 */
export default function RedFlagCheck({ onPass }) {
  const { t } = useLanguage();
  const [selected, setSelected] = useState([]);
  const [showEmergency, setShowEmergency] = useState(false);

  const toggle = (id) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  if (showEmergency) {
    return (
      <EmergencyPanel
        onBack={() => {
          setShowEmergency(false);
          setSelected([]);
        }}
      />
    );
  }

  return (
    <div>
      <div className="mb-5 flex gap-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 p-4 text-sm text-amber-900 dark:text-amber-200">
        <Icon name="alert" className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
        <p>{t('redFlags.intro')}</p>
      </div>

      <fieldset>
        <legend className="mb-3 font-semibold text-slate-900 dark:text-slate-100">{t('redFlags.question')}</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {RED_FLAGS.map((id) => {
            const checked = selected.includes(id);
            return (
              <label
                key={id}
                className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border-2 px-4 py-3 text-sm font-medium transition ${
                  checked ? 'border-red-500 bg-red-50 dark:bg-red-950/40 text-red-900 dark:text-red-200' : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggle(id)}
                  className="h-5 w-5 shrink-0 accent-red-600"
                />
                {t(`redFlags.items.${id}`)}
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        {selected.length > 0 ? (
          <button type="button" onClick={() => setShowEmergency(true)} className={`${btn.danger} ${btn.lg} w-full sm:flex-1`}>
            <Icon name="alert" className="h-5 w-5" />
            {t('redFlags.someApply', { count: selected.length })}
          </button>
        ) : (
          <button type="button" onClick={() => onPass([])} className={`${btn.primary} ${btn.lg} w-full sm:flex-1`}>
            <Icon name="checkCircle" className="h-5 w-5" />
            {t('redFlags.noneApply')}
          </button>
        )}
      </div>
      <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">{t('redFlags.placeholderNote')}</p>
    </div>
  );
}
