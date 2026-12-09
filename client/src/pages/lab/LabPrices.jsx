import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import api, { getErrorMessage, getFieldErrors } from '../../api/client';
import FormField from '../../components/FormField';
import SelectField from '../../components/SelectField';
import StatusBadge from '../../components/StatusBadge';
import { BackToDashboard, NotAppliedCard } from '../../components/apply/StatusParts';
import Alert from '../../components/ui/Alert';
import Icon from '../../components/ui/Icon';
import Spinner from '../../components/ui/Spinner';
import { btn, card } from '../../components/ui/styles';
import useLanguage from '../../hooks/useLanguage';
import { MAX_TEST_PRICE, REPORT_TIME_OPTIONS, TEST_CATEGORIES } from '../../constants/lab';
import { hindiNameOf, matchesTest, reportTimeLabel } from '../../utils/tests';

const STATUS_NOTE_STYLE = {
  verified: 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200',
  pending: 'border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200',
  rejected: 'border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-300',
  suspended: 'border-slate-300 dark:border-slate-600 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200',
};

// Small form to add or change the price of one test
function PriceEditor({ initial, onSave, onCancel }) {
  const { t } = useLanguage();
  const [price, setPrice] = useState(initial ? String(initial.price) : '');
  const [reportTimeHours, setReportTimeHours] = useState(String(initial?.reportTimeHours || 24));
  const [homeCollection, setHomeCollection] = useState(Boolean(initial?.homeCollection));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [priceError, setPriceError] = useState('');

  // Keep a custom report time (set earlier) selectable
  const hourOptions = REPORT_TIME_OPTIONS.includes(Number(reportTimeHours))
    ? REPORT_TIME_OPTIONS
    : [...REPORT_TIME_OPTIONS, Number(reportTimeHours)].sort((a, b) => a - b);

  const save = async (event) => {
    event.preventDefault();
    if (!/^\d+$/.test(price) || Number(price) > MAX_TEST_PRICE) {
      setPriceError(t('labPrices.priceError'));
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave({ price: Number(price), reportTimeHours: Number(reportTimeHours), homeCollection });
    } catch (err) {
      setPriceError(getFieldErrors(err).price || '');
      setError(getErrorMessage(err, t));
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} noValidate className="mt-3 space-y-4 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/30 p-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="price"
          type="number"
          inputMode="numeric"
          min="0"
          max={MAX_TEST_PRICE}
          label={t('labPrices.price')}
          value={price}
          onChange={(e) => {
            setPrice(e.target.value);
            setPriceError('');
          }}
          error={priceError}
          autoFocus
        />
        <SelectField
          id="reportTimeHours"
          label={t('labPrices.reportTime')}
          options={hourOptions.map((hours) => ({ value: String(hours), label: reportTimeLabel(hours, t) }))}
          value={reportTimeHours}
          onChange={(e) => setReportTimeHours(e.target.value)}
        />
      </div>
      <label className="flex cursor-pointer items-center gap-3 text-sm text-slate-800 dark:text-slate-200">
        <input
          id="homeCollection"
          type="checkbox"
          checked={homeCollection}
          onChange={(e) => setHomeCollection(e.target.checked)}
          className="h-5 w-5 accent-emerald-600"
        />
        {t('labPrices.homeCollection')}
      </label>
      {error && <Alert>{error}</Alert>}
      <div className="flex gap-2">
        <button type="submit" disabled={saving} className={`${btn.primary} ${btn.sm}`}>
          {saving ? <Spinner className="h-4 w-4" /> : <Icon name="check" className="h-4 w-4" />}
          {t('labPrices.save')}
        </button>
        <button type="button" onClick={onCancel} disabled={saving} className={`${btn.secondary} ${btn.sm}`}>
          {t('labPrices.cancel')}
        </button>
      </div>
    </form>
  );
}

export default function LabPrices() {
  const { t, language } = useLanguage();

  const [tests, setTests] = useState([]);
  const [prices, setPrices] = useState({}); // testId -> { price, reportTimeHours, homeCollection }
  const [status, setStatus] = useState(null);
  const [notApplied, setNotApplied] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [query, setQuery] = useState('');
  const [onlyMine, setOnlyMine] = useState(false);
  const [editing, setEditing] = useState(null); // testId being edited
  const [notice, setNotice] = useState('');
  const [rowError, setRowError] = useState({ testId: null, message: '' });

  useEffect(() => {
    let active = true;
    Promise.all([api.get('/tests'), api.get('/labs/prices/me')])
      .then(([testsResponse, pricesResponse]) => {
        if (!active) return;
        setTests(testsResponse.data.tests);
        setStatus(pricesResponse.data.verificationStatus);
        setPrices(Object.fromEntries(pricesResponse.data.prices.map((p) => [p.testId, p])));
      })
      .catch((error) => {
        if (!active) return;
        if (error.response?.status === 404) setNotApplied(true);
        else setLoadError(error);
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  // Search by name or any alias (Hindi, Hinglish, common names), grouped by category
  const groups = useMemo(() => {
    const visible = tests.filter((test) => (!onlyMine || prices[test.id]) && matchesTest(test, query));
    return TEST_CATEGORIES.map((category) => ({
      category,
      tests: visible.filter((test) => test.category === category),
    })).filter((group) => group.tests.length > 0);
  }, [tests, prices, query, onlyMine]);

  const savePrice = async (testId, values) => {
    const { data } = await api.put(`/labs/prices/${testId}`, values);
    setPrices((prev) => ({ ...prev, [testId]: data.price }));
    setEditing(null);
    setNotice(t('labPrices.saved'));
  };

  const removePrice = async (test) => {
    if (!window.confirm(t('labPrices.confirmRemove', { name: test.name }))) return;
    setRowError({ testId: null, message: '' });
    try {
      await api.delete(`/labs/prices/${test.id}`);
      setPrices((prev) => {
        const next = { ...prev };
        delete next[test.id];
        return next;
      });
      setNotice(t('labPrices.removed'));
    } catch (error) {
      setRowError({ testId: test.id, message: getErrorMessage(error, t) });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-3 py-24 text-slate-500 dark:text-slate-400">
        <Spinner />
        {t('common.loading')}
      </div>
    );
  }
  if (notApplied) return <NotAppliedCard applyTo="/lab/apply" desc={t('labPrices.applyFirst')} />;
  if (loadError) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <Alert>{getErrorMessage(loadError, t)}</Alert>
      </div>
    );
  }

  const offered = Object.keys(prices).length;

  return (
    <div className="bg-slate-50 dark:bg-slate-950">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:py-12">
        <BackToDashboard />
        <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 sm:text-3xl">{t('labPrices.title')}</h1>
            <p className="mt-1 text-slate-600 dark:text-slate-400">{t('labPrices.subtitle')}</p>
          </div>
          <div className={`${card} px-4 py-3 text-center`}>
            <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-400">
              {offered}
              <span className="text-base font-medium text-slate-400"> / {tests.length}</span>
            </p>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t('labPrices.offered')}</p>
          </div>
        </div>

        {/* Can patients see these prices yet? */}
        <div className={`mt-5 flex flex-wrap items-center gap-3 rounded-xl border p-4 text-sm ${STATUS_NOTE_STYLE[status]}`}>
          <StatusBadge status={status} />
          <p className="flex-1">{t(`labPrices.visibility.${status}`)}</p>
          {status !== 'verified' && (
            <Link to="/lab/status" className="font-semibold underline">
              {t('labPrices.seeStatus')}
            </Link>
          )}
        </div>

        {notice && (
          <div role="status" className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 text-sm font-medium text-emerald-800 dark:text-emerald-300">
            <Icon name="checkCircle" className="h-4 w-4" />
            {notice}
          </div>
        )}

        {/* Search + filter */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <label className="relative flex-1">
            <span className="sr-only">{t('labPrices.search')}</span>
            <Icon name="search" className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
            <input
              id="testSearch"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('labPrices.search')}
              className="block h-12 w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 pl-12 pr-4 text-base text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15"
            />
          </label>
          <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1">
            {[
              [false, t('labPrices.filterAll')],
              [true, t('labPrices.filterMine', { count: offered })],
            ].map(([value, label]) => (
              <button
                key={label}
                type="button"
                aria-pressed={onlyMine === value}
                onClick={() => setOnlyMine(value)}
                className={`h-10 rounded-lg px-4 text-sm font-semibold transition ${
                  onlyMine === value ? 'bg-emerald-600 text-white' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Tests by category */}
        {groups.length === 0 ? (
          <div className={`${card} mt-6 py-14 text-center text-slate-500 dark:text-slate-400`}>
            <Icon name="flask" className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-2">{onlyMine && !query ? t('labPrices.noneYet') : t('labPrices.noMatch')}</p>
          </div>
        ) : (
          <div className="mt-6 space-y-6">
            {groups.map((group) => (
              <section key={group.category} className={`${card} overflow-hidden`}>
                <h2 className="border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-5 py-3 text-sm font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400">
                  {t(`testCategories.${group.category}`)}
                </h2>
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {group.tests.map((test) => {
                    const current = prices[test.id];
                    const hindiName = language === 'hi' ? hindiNameOf(test) : null;
                    return (
                      <li key={test.id} data-test-id={test.id} className="px-5 py-4">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-slate-900 dark:text-slate-100">
                              {test.name}
                              {hindiName && <span className="ml-2 font-normal text-slate-500 dark:text-slate-400">({hindiName})</span>}
                            </p>
                            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{test.description}</p>
                            {current && editing !== test.id && (
                              <p className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                                <span className="rounded-full bg-emerald-100 dark:bg-emerald-900/40 px-2.5 py-0.5 font-bold text-emerald-800 dark:text-emerald-300">₹{current.price}</span>
                                <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-400">
                                  <Icon name="clock" className="h-4 w-4" />
                                  {t('labPrices.reportIn', { time: reportTimeLabel(current.reportTimeHours, t) })}
                                </span>
                                {current.homeCollection && (
                                  <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-400">
                                    <Icon name="mapPin" className="h-4 w-4" />
                                    {t('labPrices.homeCollectionShort')}
                                  </span>
                                )}
                              </p>
                            )}
                          </div>
                          {editing !== test.id && (
                            <div className="flex shrink-0 gap-2">
                              {current ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditing(test.id);
                                      setNotice('');
                                    }}
                                    className={`${btn.secondary} ${btn.sm}`}
                                  >
                                    {t('labPrices.edit')}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => removePrice(test)}
                                    aria-label={t('labPrices.remove')}
                                    className="grid h-10 w-10 place-items-center rounded-xl text-slate-500 dark:text-slate-400 hover:bg-red-50 dark:hover:bg-red-950/40 hover:text-red-600 dark:hover:text-red-400"
                                  >
                                    <Icon name="trash" className="h-5 w-5" />
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditing(test.id);
                                    setNotice('');
                                  }}
                                  className={`${btn.primary} ${btn.sm}`}
                                >
                                  <Icon name="plus" className="h-4 w-4" />
                                  {t('labPrices.add')}
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                        {editing === test.id && (
                          <PriceEditor
                            initial={current}
                            onSave={(values) => savePrice(test.id, values)}
                            onCancel={() => setEditing(null)}
                          />
                        )}
                        {rowError.testId === test.id && (
                          <div className="mt-3">
                            <Alert>{rowError.message}</Alert>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
