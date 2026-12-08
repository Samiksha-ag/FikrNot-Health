import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import api, { getErrorMessage } from '../api/client';
import ResultsMap from '../components/map/ResultsMap';
import LocationBar from '../components/search/LocationBar';
import { FilterSelect, SortToggle, ListMapSwitch } from '../components/search/SearchParts';
import StatusBadge from '../components/StatusBadge';
import NablBadge from '../components/NablBadge';
import Alert from '../components/ui/Alert';
import Icon from '../components/ui/Icon';
import Spinner from '../components/ui/Spinner';
import { btn, card } from '../components/ui/styles';
import useLanguage from '../hooks/useLanguage';
import useSearchLocation from '../hooks/useSearchLocation';
import { RADIUS_OPTIONS, DEFAULT_RADIUS } from '../constants/search';
import { TEST_CATEGORIES } from '../constants/lab';
import { hindiNameOf, matchesTest, reportTimeLabel } from '../utils/tests';
import { todayIST, weekdayOf, sessionsOn, prettySlot } from '../utils/date';

const NO_LABS = []; // one fixed empty list, so the map doesn't re-zoom on every render
const labPosition = (lab) => [lab.latitude, lab.longitude];

function LabCard({ lab, testId, active, onHover }) {
  const { t } = useLanguage();
  const todaySessions = sessionsOn(lab.timings, weekdayOf(todayIST()));

  return (
    <article
      onMouseEnter={() => onHover(lab.id)}
      onFocus={() => onHover(lab.id)}
      className={`${card} p-5 transition ${active ? 'border-amber-400 ring-2 ring-amber-200' : ''}`}
    >
      <div className="flex gap-4">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-sky-50 text-sky-700">
          <Icon name="flask" className="h-7 w-7" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-bold text-slate-900">{lab.name}</h3>
            <StatusBadge status="verified" />
            {lab.nablAccredited && <NablBadge />}
          </div>
          <p className="mt-1 truncate text-sm text-slate-500">{lab.address}</p>
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl bg-emerald-50 px-2 py-2">
          <dt className="text-xs text-emerald-800">{t('tests.price')}</dt>
          <dd className="text-lg font-bold text-emerald-800">₹{lab.price}</dd>
        </div>
        <div className="rounded-xl bg-slate-50 px-2 py-2">
          <dt className="text-xs text-slate-500">{t('search.distance')}</dt>
          <dd className="font-bold text-slate-900">{lab.distanceKm} km</dd>
        </div>
        <div className="rounded-xl bg-slate-50 px-2 py-2">
          <dt className="text-xs text-slate-500">{t('tests.report')}</dt>
          <dd className="font-bold text-slate-900">{reportTimeLabel(lab.reportTimeHours, t)}</dd>
        </div>
      </dl>

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <Icon name="clock" className="h-4 w-4 text-slate-400" />
          {todaySessions.length
            ? t('search.openToday', { times: todaySessions.map(prettySlot).join(', ') })
            : t('search.closedToday')}
        </span>
        {lab.homeCollection && (
          <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
            <Icon name="mapPin" className="h-4 w-4" />
            {t('labPrices.homeCollectionShort')}
          </span>
        )}
      </div>

      <div className="mt-4 flex gap-2">
        <Link to={`/labs/${lab.id}?test=${testId}`} className={`${btn.secondary} ${btn.md} flex-1`}>
          {t('tests.viewLab')}
        </Link>
        <Link to={`/book-lab/${lab.id}?test=${testId}`} className={`${btn.primary} ${btn.md} flex-1`}>
          <Icon name="calendar" className="h-4 w-4" />
          {t('tests.book')}
        </Link>
      </div>
    </article>
  );
}

// Step 1: choose a test from our catalog
function TestPicker({ tests, onPick }) {
  const { t, language } = useLanguage();
  const [query, setQuery] = useState('');

  const groups = useMemo(() => {
    const visible = tests.filter((test) => matchesTest(test, query));
    return TEST_CATEGORIES.map((category) => ({ category, tests: visible.filter((test) => test.category === category) })).filter(
      (group) => group.tests.length > 0
    );
  }, [tests, query]);

  return (
    <>
      <label className="relative mt-5 block">
        <span className="sr-only">{t('labPrices.search')}</span>
        <Icon name="search" className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
        <input
          id="testSearch"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('labPrices.search')}
          className="block h-14 w-full rounded-2xl border border-slate-300 bg-white pl-12 pr-4 text-lg text-slate-900 shadow-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15"
        />
      </label>

      {groups.length === 0 ? (
        <div className={`${card} mt-5 p-8 text-center text-slate-600`}>
          <Icon name="flask" className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-2">{t('labPrices.noMatch')}</p>
        </div>
      ) : (
        <div className="mt-5 grid gap-5 md:grid-cols-2">
          {groups.map((group) => (
            <section key={group.category} className={`${card} overflow-hidden`}>
              <h2 className="border-b border-slate-100 bg-slate-50 px-5 py-3 text-sm font-bold uppercase tracking-wide text-slate-600">
                {t(`testCategories.${group.category}`)}
              </h2>
              <ul className="divide-y divide-slate-100">
                {group.tests.map((test) => {
                  const hindiName = language === 'hi' ? hindiNameOf(test) : null;
                  return (
                    <li key={test.id}>
                      <button
                        type="button"
                        data-test-id={test.id}
                        onClick={() => onPick(test.id)}
                        className="flex w-full items-center gap-3 px-5 py-3.5 text-left transition hover:bg-emerald-50"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold text-slate-900">
                            {test.name}
                            {hindiName && <span className="ml-2 font-normal text-slate-500">({hindiName})</span>}
                          </span>
                          <span className="block text-sm text-slate-500">{test.description}</span>
                        </span>
                        <Icon name="arrowRight" className="h-5 w-5 shrink-0 text-emerald-600" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </>
  );
}

export default function FindTests() {
  const { t, language } = useLanguage();
  const [params, setParams] = useSearchParams();
  const location = useSearchLocation(t);
  const { origin } = location;

  const [tests, setTests] = useState(null);
  const [testsError, setTestsError] = useState(null);
  const [result, setResult] = useState({ key: null, test: null, labs: [] });
  const [error, setError] = useState(null);
  const [activeId, setActiveId] = useState(null);
  const [view, setView] = useState('list'); // mobile only

  // Choices live in the URL, so "Back" from a lab page keeps them
  const testId = params.get('test') || '';
  const sort = params.get('sort') || 'price';
  const radiusKm = params.get('radiusKm') || String(DEFAULT_RADIUS);
  const homeOnly = params.get('home') === '1';

  const setParam = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: key !== 'test' }); // picking a test is a real step, so Back undoes it
  };

  useEffect(() => {
    api
      .get('/tests')
      .then(({ data }) => setTests(data.tests))
      .catch(setTestsError);
  }, []);

  // Search labs whenever the test, location or a filter changes
  const searchKey = testId && `${testId}|${origin.lat}|${origin.lng}|${sort}|${radiusKm}|${homeOnly}`;
  useEffect(() => {
    if (!searchKey) return undefined;
    let active = true;
    setError(null);
    api
      .get('/labs/search', {
        params: { testId, lat: origin.lat, lng: origin.lng, sort, radiusKm, homeCollection: homeOnly || undefined },
      })
      .then(({ data }) => active && setResult({ key: searchKey, test: data.test, labs: data.labs }))
      .catch((err) => active && setError(err));
    return () => {
      active = false;
    };
    // searchKey already contains every value used here
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchKey]);

  const loading = Boolean(testId) && result.key !== searchKey && !error;
  const labs = result.key === searchKey ? result.labs : NO_LABS;
  const chosenTest = tests?.find((test) => test.id === testId) || result.test;
  const radius = Number(radiusKm);
  const widerRadius = RADIUS_OPTIONS.find((r) => r > radius);

  return (
    <div className="bg-slate-50">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">{t('tests.title')}</h1>
        <p className="mt-1 text-slate-600">{t('tests.subtitle')}</p>

        {/* We never tell a patient which test they need */}
        <p className="mt-3 flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
          <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            {t('tests.askDoctor')}{' '}
            <Link to="/doctors" className="font-semibold underline">
              {t('nav.findDoctors')}
            </Link>
          </span>
        </p>

        {testsError && (
          <div className="mt-5">
            <Alert>{getErrorMessage(testsError, t)}</Alert>
          </div>
        )}

        {!testId ? (
          tests ? (
            <TestPicker tests={tests} onPick={(id) => setParam('test', id)} />
          ) : (
            !testsError && (
              <div className="flex items-center justify-center gap-3 py-16 text-slate-500">
                <Spinner /> {t('common.loading')}
              </div>
            )
          )
        ) : (
          <>
            {/* The chosen test */}
            <section className={`${card} mt-5 flex flex-col gap-3 p-4 sm:flex-row sm:items-center`}>
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-sky-50 text-sky-700">
                <Icon name="flask" className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-slate-500">{t('tests.selected')}</p>
                <p className="font-bold text-slate-900">
                  {chosenTest?.name || '…'}
                  {language === 'hi' && chosenTest && hindiNameOf(chosenTest) && (
                    <span className="ml-2 font-normal text-slate-500">({hindiNameOf(chosenTest)})</span>
                  )}
                </p>
                {chosenTest?.description && <p className="text-sm text-slate-500">{chosenTest.description}</p>}
              </div>
              <button type="button" onClick={() => setParam('test', '')} className={`${btn.secondary} ${btn.sm}`}>
                {t('tests.change')}
              </button>
            </section>

            <LocationBar location={location} />

            <section className="mt-4 space-y-3">
              <SortToggle
                value={sort}
                onChange={(value) => setParam('sort', value === 'price' ? '' : value)}
                options={[
                  { value: 'price', icon: 'tag', label: t('tests.cheapest') },
                  { value: 'distance', icon: 'mapPin', label: t('search.nearest') },
                ]}
              />
              <div className="flex flex-wrap items-end gap-3">
                <div className="w-40">
                  <FilterSelect
                    id="radiusKm"
                    label={t('search.filters.distance')}
                    value={radiusKm}
                    onChange={(v) => setParam('radiusKm', v === String(DEFAULT_RADIUS) ? '' : v)}
                    options={RADIUS_OPTIONS.map((r) => ({ value: String(r), label: t('search.withinKm', { km: r }) }))}
                  />
                </div>
                <label className="flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-medium text-slate-800">
                  <input
                    id="homeOnly"
                    type="checkbox"
                    checked={homeOnly}
                    onChange={(e) => setParam('home', e.target.checked ? '1' : '')}
                    className="h-4 w-4 accent-emerald-600"
                  />
                  {t('tests.homeOnly')}
                </label>
              </div>
            </section>

            <ListMapSwitch view={view} onChange={setView} />

            <div className="mt-5 grid gap-6 lg:grid-cols-5">
              <section className={`space-y-4 lg:col-span-3 ${view === 'map' ? 'hidden lg:block' : ''}`} aria-live="polite">
                {error ? (
                  <Alert>{getErrorMessage(error, t)}</Alert>
                ) : loading ? (
                  <div className="flex items-center justify-center gap-3 py-16 text-slate-500">
                    <Spinner /> {t('search.searching')}
                  </div>
                ) : labs.length === 0 ? (
                  <div className={`${card} p-8 text-center`}>
                    <Icon name="search" className="mx-auto h-10 w-10 text-slate-300" />
                    <h2 className="mt-3 font-semibold text-slate-900">{t('tests.empty.title', { km: radius })}</h2>
                    <p className="mt-1 text-sm text-slate-600">{t('tests.empty.desc')}</p>
                    {widerRadius && (
                      <button type="button" onClick={() => setParam('radiusKm', String(widerRadius))} className={`${btn.primary} ${btn.md} mt-5`}>
                        {t('search.empty.wider', { km: widerRadius })}
                      </button>
                    )}
                  </div>
                ) : (
                  <>
                    <p className="text-sm font-medium text-slate-600">
                      {t(labs.length === 1 ? 'tests.countOne' : 'tests.count', { count: labs.length, km: radius })}
                    </p>
                    {labs.map((lab) => (
                      <LabCard key={lab.id} lab={lab} testId={testId} active={lab.id === activeId} onHover={setActiveId} />
                    ))}
                    <p className="text-xs text-slate-500">{t('tests.priceNote')}</p>
                  </>
                )}
              </section>

              <aside className={`lg:col-span-2 ${view === 'list' ? 'hidden lg:block' : ''}`}>
                <div className="lg:sticky lg:top-24">
                  <ResultsMap
                    origin={origin}
                    places={labs}
                    getPosition={labPosition}
                    activeId={activeId}
                    onSelect={setActiveId}
                    heightClass="h-[28rem] lg:h-[calc(100svh-8rem)]"
                    renderPopup={(lab) => (
                      <>
                        <p className="font-semibold">{lab.name}</p>
                        <p>₹{lab.price}</p>
                        <p className="text-slate-500">{t('search.kmAway', { km: lab.distanceKm })}</p>
                        <Link to={`/labs/${lab.id}?test=${testId}`} className="font-semibold text-emerald-700">
                          {t('tests.viewLab')} →
                        </Link>
                      </>
                    )}
                  />
                </div>
              </aside>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
