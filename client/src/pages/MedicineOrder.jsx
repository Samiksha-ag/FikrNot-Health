import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import api, { getErrorMessage } from '../api/client';
import TextAreaField from '../components/TextAreaField';
import DemoBadge from '../components/DemoBadge';
import StatusBadge from '../components/StatusBadge';
import { OrderBadge, OrderTimeline, PrescriptionView } from '../components/orders/OrderParts';
import { rupees, deliveryTimeLabel, patientBadge } from '../utils/orders';
import Alert from '../components/ui/Alert';
import Icon from '../components/ui/Icon';
import Spinner from '../components/ui/Spinner';
import { btn, card } from '../components/ui/styles';
import useLanguage from '../hooks/useLanguage';
import { formatDateTime, formatTime } from '../utils/date';
import { ACTIVE_ORDER_STATUS } from '../constants/pharmacy';
import { EMERGENCY_NUMBER } from '../constants/safety';

// One medicine order: compare the stores' prices, pick one, then follow the delivery.
// Refreshes itself while the order is open, so new prices and status changes show up.

const REFRESH_MS = 20_000;

// Prices first, then stores still checking, then stores that said no.
// Among prices: "Best price" on top, then stores that have everything (cheapest first),
// and stores missing a medicine last, even if they are cheaper.
const quoteOrder = { quoted: 0, waiting: 1, declined: 2 };
const sortQuotes = (quotes) =>
  [...quotes].sort(
    (a, b) =>
      quoteOrder[a.status] - quoteOrder[b.status] ||
      Number(Boolean(b.bestPrice)) - Number(Boolean(a.bestPrice)) ||
      Number(Boolean(b.allAvailable)) - Number(Boolean(a.allAvailable)) ||
      (a.total ?? 0) - (b.total ?? 0) ||
      a.distanceKm - b.distanceKm
  );

// On the way: who is bringing the order, a big Call button, and roughly when it reaches.
// The page refreshes every 20 seconds, so this updates by itself.
function OnTheWay({ delivery }) {
  const { t, language } = useLanguage();
  const minutesLeft = Math.round((new Date(delivery.expectedBy).getTime() - Date.now()) / 60000);
  return (
    <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 p-4" data-on-the-way>
      <p className="flex items-center gap-2 font-semibold text-emerald-900 dark:text-emerald-200">
        <Icon name="truck" className="h-5 w-5" />
        {t('medicines.order.onTheWay.expected', { time: formatTime(delivery.expectedBy, language) })}
      </p>
      <p className="mt-1 text-sm text-emerald-800 dark:text-emerald-300">
        {minutesLeft > 0 ? t('medicines.order.onTheWay.left', { count: minutesLeft }) : t('medicines.order.onTheWay.late')}
      </p>
      <p className="mt-3 text-sm text-slate-700 dark:text-slate-300">{t('medicines.order.onTheWay.bringing', { name: delivery.personName })}</p>
      <a href={`tel:+91${delivery.personPhone}`} className={`${btn.primary} ${btn.md} mt-3 w-full sm:w-auto`} data-call-rider>
        <Icon name="phone" className="h-4 w-4" />
        {t('medicines.order.onTheWay.call', { phone: delivery.personPhone })}
      </a>
    </div>
  );
}

function StoreName({ store, distanceKm }) {
  const { t } = useLanguage();
  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center gap-2">
        <p className="font-semibold text-slate-900 dark:text-slate-100">{store.name}</p>
        {store.isDemo ? <DemoBadge /> : <StatusBadge status="verified" />}
      </div>
      <p className="truncate text-sm text-slate-500 dark:text-slate-400">
        {t('search.kmAway', { km: distanceKm })} · {store.address}
      </p>
    </div>
  );
}

// One store's answer while the patient is choosing
function QuoteCard({ quote, onChoose, choosing }) {
  const { t } = useLanguage();
  const q = quote;
  return (
    <article
      className={`${card} p-5 ${q.bestPrice ? 'ring-2 ring-emerald-500' : ''}`}
      data-quote={q.status}
      data-best-price={q.bestPrice || undefined}
    >
      {q.bestPrice && (
        <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold uppercase tracking-wide text-white">
          <Icon name="tag" className="h-3.5 w-3.5" />
          {t('medicines.bestPrice')}
        </span>
      )}
      <StoreName store={q.pharmacy} distanceKm={q.distanceKm} />

      {q.status === 'waiting' && (
        <p className="mt-3 flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
          <Spinner className="h-4 w-4" /> {t('medicines.quote.waiting')}
        </p>
      )}

      {q.status === 'declined' && (
        <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
          {t('medicines.quote.declined', { reason: t(`pharmacyOrders.decline.reasons.${q.declineReason || 'other'}`) })}
        </p>
      )}

      {q.status === 'quoted' && (
        <>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-3xl font-bold text-slate-900 dark:text-slate-100">{rupees(q.total)}</p>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {t('medicines.quote.breakdown', { medicines: rupees(q.medicinesTotal), delivery: q.deliveryCharge ? rupees(q.deliveryCharge) : t('medicines.quote.free') })}
              </p>
            </div>
            <p className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 dark:bg-slate-800 px-3 py-1 text-sm font-semibold text-slate-700 dark:text-slate-300">
              <Icon name="truck" className="h-4 w-4" />
              {deliveryTimeLabel(q.deliveryMinutes, t)}
            </p>
          </div>
          <p className={`mt-3 text-sm font-medium ${q.allAvailable ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-300'}`}>
            {q.allAvailable ? t('medicines.quote.allAvailable') : t('medicines.quote.someMissing')}
          </p>
          {q.note && <p className="mt-1 rounded-xl bg-slate-50 dark:bg-slate-950 p-3 text-sm text-slate-700 dark:text-slate-300">“{q.note}”</p>}
          <button
            type="button"
            onClick={() => onChoose(q)}
            disabled={choosing}
            className={`${q.bestPrice ? btn.primary : btn.secondary} ${btn.md} mt-4 w-full`}
            data-choose={q.pharmacy.id}
          >
            {choosing ? <Spinner className="h-4 w-4" /> : <Icon name="checkCircle" className="h-4 w-4" />}
            {t('medicines.quote.choose')}
          </button>
        </>
      )}
    </article>
  );
}

// "Cancel order" with an optional reason (only until the store packs it)
function CancelOrder({ orderId, onDone }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const cancel = async () => {
    setBusy(true);
    setError('');
    try {
      await api.post(`/medicine-orders/${orderId}/cancel`, { reason: reason.trim() || undefined });
      setOpen(false);
      await onDone();
    } catch (err) {
      setError(getErrorMessage(err, t));
    } finally {
      setBusy(false);
    }
  };

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className={`${btn.ghost} ${btn.md} w-full text-red-700 dark:text-red-400`} data-cancel-order>
        {t('medicines.cancel.open')}
      </button>
    );
  }
  return (
    <div className={`${card} space-y-3 p-5`}>
      <TextAreaField
        id="cancelReason"
        rows={2}
        maxLength={300}
        label={t('medicines.cancel.label')}
        placeholder={t('medicines.cancel.placeholder')}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
      />
      <Alert>{error}</Alert>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={cancel} disabled={busy} className={`${btn.danger} ${btn.sm}`} data-confirm-cancel>
          {busy && <Spinner className="h-4 w-4" />}
          {t('medicines.cancel.confirm')}
        </button>
        <button type="button" onClick={() => setOpen(false)} className={`${btn.secondary} ${btn.sm}`}>
          {t('common.back')}
        </button>
      </div>
    </div>
  );
}

export default function MedicineOrder() {
  const { id } = useParams();
  const { t, language } = useLanguage();
  const location = useLocation();
  const justOrdered = location.state?.justOrdered;

  const [order, setOrder] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [choosing, setChoosing] = useState(false);
  const [actionError, setActionError] = useState('');
  const [showPrescription, setShowPrescription] = useState(false);

  const load = useCallback(
    () =>
      api
        .get(`/medicine-orders/${id}`)
        .then(({ data }) => {
          setOrder(data.order);
          setLoadError(null);
        })
        .catch(setLoadError),
    [id]
  );

  const isOpen = order ? ACTIVE_ORDER_STATUS.includes(order.status) : true;
  useEffect(() => {
    load();
    if (!isOpen) return undefined;
    const timer = setInterval(load, REFRESH_MS);
    return () => clearInterval(timer);
  }, [load, isOpen]);

  const choose = async (quote) => {
    if (!window.confirm(t('medicines.quote.confirm', { store: quote.pharmacy.name, total: rupees(quote.total) }))) return;
    setChoosing(true);
    setActionError('');
    try {
      await api.post(`/medicine-orders/${id}/choose`, { pharmacyId: quote.pharmacy.id });
      await load();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setActionError(getErrorMessage(err, t));
      await load();
    } finally {
      setChoosing(false);
    }
  };

  if (loadError && !order) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <Alert>{getErrorMessage(loadError, t)}</Alert>
      </div>
    );
  }
  if (!order) {
    return (
      <div className="flex items-center justify-center gap-3 py-24 text-slate-500 dark:text-slate-400">
        <Spinner /> {t('common.loading')}
      </div>
    );
  }

  const quotes = sortQuotes(order.quotes);
  const priced = quotes.filter((q) => q.status === 'quoted').length;
  const chosen = order.chosen;

  return (
    <div className="bg-slate-50 dark:bg-slate-950">
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:py-12">
        <Link to="/medicines/orders" className="inline-flex items-center gap-1 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100">
          <Icon name="chevronLeft" className="h-4 w-4" />
          {t('medicines.myOrders')}
        </Link>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 sm:text-3xl">{t('medicines.order.title')}</h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{t('medicines.order.placed', { time: formatDateTime(order.createdAt, language) })}</p>
          </div>
          <OrderBadge status={patientBadge(order)} />
        </div>

        {justOrdered && order.status === 'requested' && (
          <div className="mt-4 flex items-start gap-3 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 p-4 text-sm font-medium text-emerald-800 dark:text-emerald-300">
            <Icon name="checkCircle" className="mt-0.5 h-5 w-5 shrink-0" />
            {t(justOrdered === 1 ? 'medicines.order.sentOne' : 'medicines.order.sentMany', { count: justOrdered })}
          </div>
        )}

        <div className="mt-6 space-y-4">
          {actionError && <Alert>{actionError}</Alert>}

          {/* Choosing: every store's answer, "Best price" on the cheapest complete one */}
          {order.status === 'requested' && (
            <>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {priced ? t('medicines.order.compare') : t('medicines.order.waiting')}
              </p>
              {quotes.map((q) => (
                <QuoteCard key={q.pharmacy.id} quote={q} onChoose={choose} choosing={choosing} />
              ))}
              {priced > 1 && <p className="text-xs text-slate-500 dark:text-slate-400">{t('medicines.order.bestPriceNote')}</p>}
            </>
          )}

          {/* Chosen store: delivery progress and how to reach it */}
          {chosen && order.status !== 'cancelled' && (
            <section className={`${card} space-y-5 p-5 sm:p-6`}>
              <OrderTimeline order={order} />
              {order.delivery && <OnTheWay delivery={order.delivery} />}
              <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
                <StoreName store={chosen.pharmacy} distanceKm={chosen.distanceKm} />
                <p className="mt-3 text-sm text-slate-700 dark:text-slate-300">
                  {t('medicines.order.payOnDelivery', { total: rupees(chosen.total) })} · {deliveryTimeLabel(chosen.deliveryMinutes, t)}
                </p>
                {!chosen.allAvailable && chosen.note && <p className="mt-1 text-sm text-amber-700 dark:text-amber-300">“{chosen.note}”</p>}
                {chosen.phone && (
                  <a href={`tel:+91${chosen.phone}`} className={`${btn.secondary} ${btn.sm} mt-4`}>
                    <Icon name="phone" className="h-4 w-4" />
                    {t('medicines.order.callStore', { phone: chosen.phone })}
                  </a>
                )}
              </div>
            </section>
          )}

          {order.status === 'cancelled' && (
            <section className={`${card} p-5`} data-cancelled-by={order.cancelledBy}>
              <p className="font-semibold text-slate-900 dark:text-slate-100">{t(`medicines.order.cancelledBy.${order.cancelledBy || 'patient'}`)}</p>
              {order.cancelReason && <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">“{order.cancelReason}”</p>}
              <Link to="/medicines" className={`${btn.primary} ${btn.sm} mt-4`}>
                {t('medicines.order.orderAgain')}
              </Link>
            </section>
          )}

          {order.canCancel && <CancelOrder orderId={order.id} onDone={load} />}
          {order.canCancel && <p className="text-center text-xs text-slate-500 dark:text-slate-400">{t('medicines.cancel.until')}</p>}

          {/* The patient's own details, kept private */}
          <section className={`${card} space-y-3 p-5 text-sm`}>
            <p>
              <span className="block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{t('medicines.addressLabel')}</span>
              <span className="text-slate-800 dark:text-slate-200">{order.deliveryAddress}</span>
            </p>
            {order.note && (
              <p>
                <span className="block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{t('medicines.order.yourNote')}</span>
                <span className="text-slate-800 dark:text-slate-200">{order.note}</span>
              </p>
            )}
            {showPrescription || order.prescriptionDeleted ? (
              <PrescriptionView url={order.prescriptionUrl} deleted={order.prescriptionDeleted} minutes={order.linkExpiresInMinutes} sample={order.prescriptionIsSample} />
            ) : (
              <button type="button" onClick={() => setShowPrescription(true)} className={`${btn.ghost} ${btn.sm}`}>
                <Icon name="eye" className="h-4 w-4" />
                {t('medicines.order.showPrescription')}
              </button>
            )}
            <p className="text-xs text-slate-500 dark:text-slate-400">{t('medicines.order.privacy')}</p>
          </section>

          <p className="flex gap-2 rounded-xl bg-red-50 dark:bg-red-950/40 p-4 text-sm text-red-800 dark:text-red-300">
            <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
            {t('medicines.order.worse', { number: EMERGENCY_NUMBER })}
          </p>
        </div>
      </div>
    </div>
  );
}
