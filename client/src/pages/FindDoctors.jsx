import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import api, { getErrorMessage } from '../api/client';
import DoctorsMap from '../components/map/DoctorsMap';
import MapPicker from '../components/MapPicker';
import StatusBadge from '../components/StatusBadge';
import Alert from '../components/ui/Alert';
import Icon from '../components/ui/Icon';
import Spinner from '../components/ui/Spinner';
import { btn, card } from '../components/ui/styles';
import { DEFAULT_CENTER } from '../components/map/icons';
import useLanguage from '../hooks/useLanguage';
import { SPECIALTIES, DOCTOR_LANGUAGES, GENDERS } from '../constants/doctor';
import { todayIST, weekdayOf, sessionsOn, prettySlot } from '../utils/date';

const LOCATION_KEY = 'fikrnot_search_location';
const RADIUS_OPTIONS = [2, 5, 10, 25, 50];
const FEE_OPTIONS = [100, 200, 300, 500];
const DEFAULT_RADIUS = 10;
const NO_DOCTORS = []; // one fixed empty list, so the map doesn't re-zoom on every render

// Remember the search location for this browser tab
const savedLocation = () => {
  try {
    const saved = JSON.parse(sessionStorage.getItem(LOCATION_KEY));
    return typeof saved?.lat === 'number' ? saved : null;
  } catch {
    return null;
  }
};

const initialsOf = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

function FilterSelect({ id, label, value, onChange, options }) {
  return (
    <label htmlFor={id} className="flex min-w-0 flex-col gap-1 text-xs font-medium text-slate-500">
      {label}
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900 outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15"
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

function DoctorCard({ doctor, active, onHover }) {
  const { t } = useLanguage();
  const todaySessions = sessionsOn(doctor.timings, weekdayOf(todayIST()));

  return (
    <article
      onMouseEnter={() => onHover(doctor.id)}
      onFocus={() => onHover(doctor.id)}
      className={`${card} p-5 transition ${active ? 'border-amber-400 ring-2 ring-amber-200' : ''}`}
    >
      <div className="flex gap-4">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-emerald-100 text-lg font-bold text-emerald-700">
          {initialsOf(doctor.name)}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-bold text-slate-900">Dr. {doctor.name}</h3>
            <StatusBadge status="verified" />
          </div>
          <p className="text-sm text-slate-600">
            {t(`specialties.${doctor.specialty}`)} · {doctor.qualification}
          </p>
          <p className="mt-1 truncate text-sm text-slate-500">
            {doctor.clinic.name}, {doctor.clinic.address}
          </p>
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl bg-slate-50 px-2 py-2">
          <dt className="text-xs text-slate-500">{t('search.fee')}</dt>
          <dd className="font-bold text-slate-900">₹{doctor.fee}</dd>
        </div>
        <div className="rounded-xl bg-slate-50 px-2 py-2">
          <dt className="text-xs text-slate-500">{t('search.distance')}</dt>
          <dd className="font-bold text-slate-900">{doctor.distanceKm} km</dd>
        </div>
        <div className="rounded-xl bg-slate-50 px-2 py-2">
          <dt className="text-xs text-slate-500">{t('search.rating')}</dt>
          <dd className="font-bold text-slate-900">
            {doctor.ratingCount > 0 ? `★ ${doctor.ratingAvg.toFixed(1)} (${doctor.ratingCount})` : t('search.new')}
          </dd>
        </div>
      </dl>

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <Icon name="clock" className="h-4 w-4 text-slate-400" />
          {todaySessions.length
            ? t('search.openToday', { times: todaySessions.map(prettySlot).join(', ') })
            : t('search.closedToday')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Icon name="globe" className="h-4 w-4 text-slate-400" />
          {doctor.languages.join(', ')}
        </span>
      </div>

      <div className="mt-4 flex gap-2">
        <Link to={`/doctors/${doctor.id}`} className={`${btn.secondary} ${btn.md} flex-1`}>
          {t('search.viewProfile')}
        </Link>
        <Link to={`/book/${doctor.id}`} className={`${btn.primary} ${btn.md} flex-1`}>
          <Icon name="calendar" className="h-4 w-4" />
          {t('search.book')}
        </Link>
      </div>
    </article>
  );
}

export default function FindDoctors() {
  const { t } = useLanguage();
  const [params, setParams] = useSearchParams();

  const [origin, setOrigin] = useState(() => savedLocation() || { ...DEFAULT_CENTER, source: 'default' });
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [picking, setPicking] = useState(false);

  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeId, setActiveId] = useState(null);
  const [view, setView] = useState('list'); // mobile only: list or map

  // Filters live in the URL, so "Back" from a profile keeps them
  const filters = {
    specialty: params.get('specialty') || '',
    maxFee: params.get('maxFee') || '',
    language: params.get('language') || '',
    gender: params.get('gender') || '',
    radiusKm: params.get('radiusKm') || String(DEFAULT_RADIUS),
    sort: params.get('sort') || 'distance',
  };
  const filterKey = params.toString();

  const setFilter = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const updateOrigin = useCallback((next) => {
    setOrigin(next);
    sessionStorage.setItem(LOCATION_KEY, JSON.stringify(next));
  }, []);

  const locate = useCallback(
    (silent = false) => {
      if (!navigator.geolocation) {
        if (!silent) setLocationError(t('map.unsupported'));
        return;
      }
      setLocating(true);
      setLocationError('');
      navigator.geolocation.getCurrentPosition(
        (result) => {
          setLocating(false);
          setPicking(false);
          updateOrigin({ lat: result.coords.latitude, lng: result.coords.longitude, source: 'gps' });
        },
        () => {
          setLocating(false);
          if (!silent) setLocationError(t('map.denied'));
        },
        { enableHighAccuracy: true, timeout: 15000 }
      );
    },
    [t, updateOrigin]
  );

  // First visit: try the phone's location once (falls back to New Delhi)
  useEffect(() => {
    if (!savedLocation()) locate(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once on page open
  }, []);

  // Search whenever the location or a filter changes
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    const query = Object.fromEntries(new URLSearchParams(filterKey));
    api
      .get('/doctors', { params: { lat: origin.lat, lng: origin.lng, ...query } })
      .then(({ data }) => active && setDoctors(data.doctors))
      .catch((err) => active && setError(err))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [origin.lat, origin.lng, filterKey]);

  const radius = Number(filters.radiusKm);
  const widerRadius = RADIUS_OPTIONS.find((r) => r > radius);
  const any = { value: '', label: t('search.any') };

  return (
    <div className="bg-slate-50">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">{t('search.title')}</h1>
        <p className="mt-1 text-slate-600">{t('search.subtitle')}</p>

        {/* Location */}
        <section className={`${card} mt-5 p-4`}>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600">
              <Icon name="mapPin" className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-slate-500">{t('search.searchingNear')}</p>
              <p className="font-semibold text-slate-900">{t(`search.locationSource.${origin.source}`)}</p>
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
          {locationError && <p className="mt-2 text-sm font-medium text-red-600">{locationError}</p>}
          {picking && (
            <div className="mt-4">
              <MapPicker value={origin} onChange={(value) => updateOrigin({ ...value, source: 'map' })} heightClass="h-64" />
            </div>
          )}
        </section>

        {/* Quick sort + filters */}
        <section className="mt-4 space-y-3">
          <div className="grid grid-cols-2 gap-2 sm:max-w-md">
            {[
              { value: 'distance', icon: 'mapPin', label: t('search.nearest') },
              { value: 'fee', icon: 'tag', label: t('search.cheapest') },
            ].map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={filters.sort === option.value}
                onClick={() => setFilter('sort', option.value === 'distance' ? '' : option.value)}
                className={`inline-flex h-12 items-center justify-center gap-2 rounded-xl border-2 text-sm font-semibold transition ${
                  filters.sort === option.value
                    ? 'border-emerald-600 bg-emerald-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300'
                }`}
              >
                <Icon name={option.icon} className="h-4 w-4" />
                {option.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            <FilterSelect
              id="specialty"
              label={t('search.filters.specialty')}
              value={filters.specialty}
              onChange={(v) => setFilter('specialty', v)}
              options={[any, ...SPECIALTIES.map((s) => ({ value: s, label: t(`specialties.${s}`) }))]}
            />
            <FilterSelect
              id="maxFee"
              label={t('search.filters.maxFee')}
              value={filters.maxFee}
              onChange={(v) => setFilter('maxFee', v)}
              options={[any, ...FEE_OPTIONS.map((f) => ({ value: String(f), label: t('search.upTo', { fee: f }) }))]}
            />
            <FilterSelect
              id="language"
              label={t('search.filters.language')}
              value={filters.language}
              onChange={(v) => setFilter('language', v)}
              options={[any, ...DOCTOR_LANGUAGES.map((l) => ({ value: l, label: l }))]}
            />
            <FilterSelect
              id="gender"
              label={t('search.filters.gender')}
              value={filters.gender}
              onChange={(v) => setFilter('gender', v)}
              options={[any, ...GENDERS.map((g) => ({ value: g, label: t(`genders.${g}`) }))]}
            />
            <FilterSelect
              id="radiusKm"
              label={t('search.filters.distance')}
              value={filters.radiusKm}
              onChange={(v) => setFilter('radiusKm', v === String(DEFAULT_RADIUS) ? '' : v)}
              options={RADIUS_OPTIONS.map((r) => ({ value: String(r), label: t('search.withinKm', { km: r }) }))}
            />
          </div>
        </section>

        {/* Mobile: list / map switch */}
        <div className="mt-5 grid grid-cols-2 gap-1 rounded-xl bg-slate-200/70 p-1 lg:hidden">
          {['list', 'map'].map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={view === option}
              onClick={() => setView(option)}
              className={`h-10 rounded-lg text-sm font-semibold ${view === option ? 'bg-white text-slate-900 shadow' : 'text-slate-600'}`}
            >
              {t(`search.view.${option}`)}
            </button>
          ))}
        </div>

        {/* Results */}
        <div className="mt-5 grid gap-6 lg:grid-cols-5">
          <section className={`space-y-4 lg:col-span-3 ${view === 'map' ? 'hidden lg:block' : ''}`} aria-live="polite">
            {loading ? (
              <div className="flex items-center justify-center gap-3 py-16 text-slate-500">
                <Spinner /> {t('search.searching')}
              </div>
            ) : error ? (
              <Alert>{getErrorMessage(error, t)}</Alert>
            ) : doctors.length === 0 ? (
              <div className={`${card} p-8 text-center`}>
                <Icon name="search" className="mx-auto h-10 w-10 text-slate-300" />
                <h2 className="mt-3 font-semibold text-slate-900">{t('search.empty.title', { km: radius })}</h2>
                <p className="mt-1 text-sm text-slate-600">{t('search.empty.desc')}</p>
                {widerRadius && (
                  <button
                    type="button"
                    onClick={() => setFilter('radiusKm', String(widerRadius))}
                    className={`${btn.primary} ${btn.md} mt-5`}
                  >
                    {t('search.empty.wider', { km: widerRadius })}
                  </button>
                )}
              </div>
            ) : (
              <>
                <p className="text-sm font-medium text-slate-600">{t(doctors.length === 1 ? 'search.countOne' : 'search.count', { count: doctors.length, km: radius })}</p>
                {doctors.map((doctor) => (
                  <DoctorCard key={doctor.id} doctor={doctor} active={doctor.id === activeId} onHover={setActiveId} />
                ))}
              </>
            )}
          </section>

          <aside className={`lg:col-span-2 ${view === 'list' ? 'hidden lg:block' : ''}`}>
            <div className="lg:sticky lg:top-24">
              <DoctorsMap
                origin={origin}
                doctors={loading || error ? NO_DOCTORS : doctors}
                activeId={activeId}
                onSelect={setActiveId}
                heightClass="h-[28rem] lg:h-[calc(100svh-8rem)]"
              />
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
