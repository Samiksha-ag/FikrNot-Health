import { useEffect, useRef, useState } from 'react';
import Icon from './ui/Icon';
import { btn } from './ui/styles';
import useLanguage from '../hooks/useLanguage';
import { RED_FLAGS, EMERGENCY_NUMBER, NEAREST_HOSPITAL_URL } from '../constants/safety';

/**
 * Full-page emergency screen. Shown INSTEAD of the booking or assistant page (no booking steps,
 * doctor name, fees or chat around it), so the only things to do are: call 108 or find a hospital.
 * onBack: optional "I ticked something by mistake" link. backLabel: optional text for it.
 */
export function EmergencyScreen({ onBack, backLabel }) {
  const { t } = useLanguage();
  const headingRef = useRef(null);

  // On a phone the danger-sign list is long: jump to the top and read the heading out first
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' }); // no smooth scrolling in an emergency
  }, []);

  return (
    <div className="bg-red-50 dark:bg-slate-950" data-emergency-screen>
      <div role="alert" className="mx-auto flex max-w-md flex-col items-center px-4 py-10 text-center sm:py-16">
        <span className="grid h-20 w-20 place-items-center rounded-full bg-red-600 text-white shadow-lg shadow-red-600/30">
          <Icon name="alert" className="h-10 w-10" />
        </span>
        <h1 ref={headingRef} tabIndex={-1} className="mt-5 text-3xl font-bold text-red-800 outline-none dark:text-red-300">
          {t('redFlags.emergency.title')}
        </h1>
        <p className="mt-3 text-lg text-red-900 dark:text-red-200">{t('redFlags.emergency.desc')}</p>

        <div className="mt-8 flex w-full flex-col gap-3">
          <a href={`tel:${EMERGENCY_NUMBER}`} className={`${btn.danger} h-16 px-6 text-xl`}>
            <Icon name="phone" className="h-6 w-6" />
            {t('redFlags.emergency.call', { number: EMERGENCY_NUMBER })}
          </a>
          <a href={NEAREST_HOSPITAL_URL} target="_blank" rel="noreferrer" className={`${btn.secondary} ${btn.lg}`}>
            <Icon name="mapPin" className="h-5 w-5" />
            {t('redFlags.emergency.hospital')}
          </a>
        </div>

        <p className="mt-8 text-sm text-red-800/80 dark:text-red-300/80">{t('redFlags.emergency.blocked')}</p>
        {onBack && (
          <button type="button" onClick={onBack} className="mt-2 p-2 text-sm font-semibold text-slate-600 underline dark:text-slate-400">
            {backLabel || t('redFlags.emergency.back')}
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * Danger-sign checklist. Must be answered before every booking and before the AI.
 * onPass([]) is called when nothing is ticked; onEmergency(selectedIds) when something is.
 * The page then shows <EmergencyScreen> instead of itself.
 */
export default function RedFlagCheck({ onPass, onEmergency }) {
  const { t } = useLanguage();
  const [selected, setSelected] = useState([]);

  const toggle = (id) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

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
          <button type="button" onClick={() => onEmergency(selected)} className={`${btn.danger} ${btn.lg} w-full sm:flex-1`} data-red-flag-submit>
            <Icon name="alert" className="h-5 w-5" />
            {t('redFlags.someApply', { count: selected.length })}
          </button>
        ) : (
          <button type="button" onClick={() => onPass([])} className={`${btn.primary} ${btn.lg} w-full sm:flex-1`} data-red-flag-submit>
            <Icon name="checkCircle" className="h-5 w-5" />
            {t('redFlags.noneApply')}
          </button>
        )}
      </div>
      <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">{t('redFlags.placeholderNote')}</p>
    </div>
  );
}
