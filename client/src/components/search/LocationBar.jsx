import MapPicker from '../MapPicker';
import Icon from '../ui/Icon';
import Spinner from '../ui/Spinner';
import { btn, card } from '../ui/styles';
import useLanguage from '../../hooks/useLanguage';

// "Searching near: your location" + buttons to use GPS or pick a spot on the map.
// location: the object returned by useSearchLocation(). label: optional heading (default "Searching near")
export default function LocationBar({ location, label }) {
  const { t } = useLanguage();
  const { origin, updateOrigin, locate, locating, locationError, picking, setPicking } = location;

  return (
    <section className={`${card} mt-5 p-4`}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400">
          <Icon name="mapPin" className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label || t('search.searchingNear')}</p>
          <p className="font-semibold text-slate-900 dark:text-slate-100">{t(`search.locationSource.${origin.source}`)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => locate(false)} disabled={locating} className={`${btn.primary} ${btn.sm}`}>
            {locating ? <Spinner className="h-4 w-4" /> : <Icon name="locate" className="h-4 w-4" />}
            {t('map.useMyLocation')}
          </button>
          <button type="button" onClick={() => setPicking((p) => !p)} className={`${btn.secondary} ${btn.sm}`}>
            {picking ? t('search.donePicking') : t('search.pickOnMap')}
          </button>
        </div>
      </div>
      {locationError && <p className="mt-2 text-sm font-medium text-red-600 dark:text-red-400">{locationError}</p>}
      {picking && (
        <div className="mt-4">
          <MapPicker value={origin} onChange={(value) => updateOrigin({ ...value, source: 'map' })} heightClass="h-64" />
        </div>
      )}
    </section>
  );
}
