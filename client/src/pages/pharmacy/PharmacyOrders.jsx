import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import api, { getErrorMessage, getFieldErrors } from '../../api/client';
import FormField from '../../components/FormField';
import SelectField from '../../components/SelectField';
import TextAreaField from '../../components/TextAreaField';
import { OrderBadge, PrescriptionView } from '../../components/orders/OrderParts';
import { rupees, deliveryTimeLabel } from '../../utils/orders';
import Alert from '../../components/ui/Alert';
import Icon from '../../components/ui/Icon';
import Spinner from '../../components/ui/Spinner';
import { btn, card } from '../../components/ui/styles';
import useLanguage from '../../hooks/useLanguage';
import { formatDateTime, formatTime } from '../../utils/date';
import {
  DECLINE_REASONS,
  DELIVERY_ETA_MINUTES,
  DELIVERY_MINUTES,
  MAX_MEDICINES_TOTAL,
  MAX_DELIVERY_CHARGE,
  NEXT_STORE_STEP,
} from '../../constants/pharmacy';

// A medical store's orders: answer new requests with a quote (after the pharmacist checks the
// prescription), then pack and deliver the orders patients confirm. Refreshes every 30 seconds.

const TABS = {
  new: (o) => o.stage === 'new',
  waiting: (o) => o.stage === 'quoted',
  active: (o) => ['confirmed', 'packed', 'out_for_delivery'].includes(o.stage),
  past: (o) => ['delivered', 'cancelled', 'declined', 'not_chosen', 'closed'].includes(o.stage),
};
const REFRESH_MS = 30_000;

// One legal confirmation the store must tick before a quote can be sent
function QuoteCheck({ field, checked, onChange, error, text }) {
  return (
    <>
      <label
        className={`flex cursor-pointer gap-3 rounded-xl border p-3 text-sm ${
          error ? 'border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40' : 'border-slate-200 dark:border-slate-700'
        }`}
      >
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(field, e.target.checked)}
          className="mt-0.5 h-5 w-5 shrink-0 accent-emerald-600"
          data-quote-check={field}
        />
        <span className="text-slate-800 dark:text-slate-200">{text}</span>
      </label>
      {error && <p className="text-sm font-medium text-red-600 dark:text-red-400">{error}</p>}
    </>
  );
}

// Quote form: price, delivery, and the two legal confirmations
function QuoteForm({ order, onDone }) {
  const { t } = useLanguage();
  const mine = order.myQuote;
  const [form, setForm] = useState({
    medicinesTotal: mine.medicinesTotal ?? '',
    deliveryCharge: mine.deliveryCharge ?? 0,
    deliveryMinutes: String(mine.deliveryMinutes || 60),
    allAvailable: mine.allAvailable ?? true,
    note: mine.note || '',
    pharmacistChecked: false,
    noRestrictedMedicine: false,
  });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const submit = async (event) => {
    event.preventDefault();
    const total = Number(form.medicinesTotal);
    const charge = Number(form.deliveryCharge);
    const bad = {};
    if (form.medicinesTotal === '' || !Number.isInteger(total) || total < 0 || total > MAX_MEDICINES_TOTAL) bad.medicinesTotal = t('pharmacyOrders.quote.errors.total');
    if (!Number.isInteger(charge) || charge < 0 || charge > MAX_DELIVERY_CHARGE) bad.deliveryCharge = t('pharmacyOrders.quote.errors.charge');
    if (!form.allAvailable && !form.note.trim()) bad.note = t('pharmacyOrders.quote.errors.note');
    if (!form.pharmacistChecked) bad.pharmacistChecked = t('pharmacyOrders.quote.errors.pharmacist');
    if (!form.noRestrictedMedicine) bad.noRestrictedMedicine = t('pharmacyOrders.quote.errors.restricted');
    setErrors(bad);
    if (Object.keys(bad).length) return;

    setBusy(true);
    setError('');
    try {
      await api.post(`/medicine-orders/store/${order.id}/quote`, {
        medicinesTotal: total,
        deliveryCharge: charge,
        deliveryMinutes: Number(form.deliveryMinutes),
        allAvailable: form.allAvailable,
        note: form.note.trim() || undefined,
        pharmacistChecked: true,
        noRestrictedMedicine: true,
      });
      await onDone();
    } catch (err) {
      setError(getErrorMessage(err, t));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4" data-quote-form>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id={`total-${order.id}`}
          type="number"
          inputMode="numeric"
          min={0}
          label={t('pharmacyOrders.quote.total')}
          hint={t('pharmacyOrders.quote.totalHint')}
          value={form.medicinesTotal}
          onChange={(e) => set('medicinesTotal', e.target.value)}
          error={errors.medicinesTotal}
        />
        <FormField
          id={`charge-${order.id}`}
          type="number"
          inputMode="numeric"
          min={0}
          label={t('pharmacyOrders.quote.charge')}
          value={form.deliveryCharge}
          onChange={(e) => set('deliveryCharge', e.target.value)}
          error={errors.deliveryCharge}
        />
      </div>
      <SelectField
        id={`minutes-${order.id}`}
        label={t('pharmacyOrders.quote.time')}
        options={DELIVERY_MINUTES.map((m) => ({ value: String(m), label: deliveryTimeLabel(m, t) }))}
        value={form.deliveryMinutes}
        onChange={(e) => set('deliveryMinutes', e.target.value)}
      />

      <fieldset>
        <legend className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-300">{t('pharmacyOrders.quote.available')}</legend>
        <div className="grid grid-cols-2 gap-2">
          {[
            [true, t('pharmacyOrders.quote.allAvailable')],
            [false, t('pharmacyOrders.quote.someMissing')],
          ].map(([value, label]) => (
            <button
              key={label}
              type="button"
              aria-pressed={form.allAvailable === value}
              onClick={() => set('allAvailable', value)}
              className={`h-12 rounded-xl border-2 text-sm font-semibold ${
                form.allAvailable === value
                  ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </fieldset>
      <TextAreaField
        id={`note-${order.id}`}
        rows={2}
        maxLength={300}
        label={form.allAvailable ? t('pharmacyOrders.quote.noteOptional') : t('pharmacyOrders.quote.noteMissing')}
        placeholder={t('pharmacyOrders.quote.notePlaceholder')}
        value={form.note}
        onChange={(e) => set('note', e.target.value)}
        error={errors.note}
      />

      <div className="space-y-2">
        <QuoteCheck field="pharmacistChecked" checked={form.pharmacistChecked} onChange={set} error={errors.pharmacistChecked} text={t('pharmacyOrders.quote.pharmacistCheck')} />
        <QuoteCheck field="noRestrictedMedicine" checked={form.noRestrictedMedicine} onChange={set} error={errors.noRestrictedMedicine} text={t('pharmacyOrders.quote.restrictedCheck')} />
      </div>

      {form.medicinesTotal !== '' && Number.isFinite(Number(form.medicinesTotal)) && (
        <p className="rounded-xl bg-slate-50 dark:bg-slate-950 p-3 text-sm text-slate-700 dark:text-slate-300">
          {t('pharmacyOrders.quote.patientPays')}{' '}
          <strong className="text-slate-900 dark:text-slate-100">{rupees(Number(form.medicinesTotal) + Number(form.deliveryCharge || 0))}</strong>
        </p>
      )}

      <Alert>{error}</Alert>
      <button type="submit" disabled={busy} className={`${btn.primary} ${btn.md} w-full`}>
        {busy ? <Spinner className="h-4 w-4" /> : <Icon name="tag" className="h-4 w-4" />}
        {order.myQuote.status === 'quoted' ? t('pharmacyOrders.quote.update') : t('pharmacyOrders.quote.send')}
      </button>
    </form>
  );
}

// Say no to a request, with a reason the patient sees
function DeclineForm({ order, onDone, onClose }) {
  const { t } = useLanguage();
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      await api.post(`/medicine-orders/store/${order.id}/decline`, { reason });
      await onDone();
    } catch (err) {
      setError(getErrorMessage(err, t));
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3 rounded-xl border border-slate-200 dark:border-slate-700 p-4" data-decline-form>
      <SelectField
        id={`decline-${order.id}`}
        label={t('pharmacyOrders.decline.label')}
        placeholder={t('pharmacyOrders.decline.choose')}
        options={DECLINE_REASONS.map((id) => ({ value: id, label: t(`pharmacyOrders.decline.reasons.${id}`) }))}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
      />
      {reason === 'restricted_medicine' && (
        <p className="text-sm text-slate-600 dark:text-slate-400">{t('pharmacyOrders.decline.restrictedNote')}</p>
      )}
      <Alert>{error}</Alert>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={submit} disabled={busy || !reason} className={`${btn.danger} ${btn.sm}`}>
          {busy && <Spinner className="h-4 w-4" />}
          {t('pharmacyOrders.decline.confirm')}
        </button>
        <button type="button" onClick={onClose} className={`${btn.secondary} ${btn.sm}`}>
          {t('common.back')}
        </button>
      </div>
    </div>
  );
}

// Before "Out for delivery": who is taking the order, their number, and roughly when it reaches.
// The patient sees this (with a Call button) only while the order is on the way.
function SendOutForm({ order, onDone, onClose }) {
  const { t } = useLanguage();
  const [form, setForm] = useState({ name: '', phone: '', eta: '30' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const submit = async (event) => {
    event.preventDefault();
    const phone = form.phone.replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '');
    const bad = {};
    if (form.name.trim().length < 2) bad.name = t('pharmacyOrders.sendOut.errors.name');
    if (!/^[6-9]\d{9}$/.test(phone)) bad.phone = t('pharmacyOrders.sendOut.errors.phone');
    setErrors(bad);
    if (Object.keys(bad).length) return;

    setBusy(true);
    setError('');
    try {
      await api.patch(`/medicine-orders/store/${order.id}/status`, {
        action: 'out_for_delivery',
        deliveryPersonName: form.name.trim(),
        deliveryPersonPhone: phone,
        etaMinutes: Number(form.eta),
      });
      await onDone();
    } catch (err) {
      const fields = getFieldErrors(err);
      setErrors({ name: fields.deliveryPersonName, phone: fields.deliveryPersonPhone });
      setError(getErrorMessage(err, t));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4 rounded-xl border border-slate-200 dark:border-slate-700 p-4" data-send-out-form>
      <p className="text-sm text-slate-600 dark:text-slate-400">{t('pharmacyOrders.sendOut.intro')}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id={`rider-name-${order.id}`}
          label={t('pharmacyOrders.sendOut.name')}
          placeholder={t('pharmacyOrders.sendOut.namePlaceholder')}
          value={form.name}
          maxLength={60}
          onChange={(e) => set('name', e.target.value)}
          error={errors.name}
        />
        <FormField
          id={`rider-phone-${order.id}`}
          label={t('pharmacyOrders.sendOut.phone')}
          placeholder="98XXXXXXXX"
          type="tel"
          inputMode="numeric"
          autoComplete="off"
          maxLength={14}
          value={form.phone}
          onChange={(e) => set('phone', e.target.value)}
          error={errors.phone}
        />
      </div>
      <SelectField
        id={`eta-${order.id}`}
        label={t('pharmacyOrders.sendOut.eta')}
        options={DELIVERY_ETA_MINUTES.map((minutes) => ({ value: String(minutes), label: deliveryTimeLabel(minutes, t) }))}
        value={form.eta}
        onChange={(e) => set('eta', e.target.value)}
      />
      <Alert>{error}</Alert>
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={busy} className={`${btn.primary} ${btn.md}`}>
          {busy ? <Spinner className="h-4 w-4" /> : <Icon name="truck" className="h-4 w-4" />}
          {t('pharmacyOrders.sendOut.confirm')}
        </button>
        <button type="button" onClick={onClose} disabled={busy} className={`${btn.secondary} ${btn.md}`}>
          {t('common.back')}
        </button>
      </div>
    </form>
  );
}

// Packed / Out for delivery / Delivered, or cancel with a reason
function DeliverySteps({ order, onDone }) {
  const { t, language } = useLanguage();
  const [sendingOut, setSendingOut] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const nextStep = NEXT_STORE_STEP[order.status];

  const run = async (action, text) => {
    if (action === 'delivered' && !window.confirm(t('pharmacyOrders.steps.confirmDelivered'))) return;
    setBusy(true);
    setError('');
    try {
      await api.patch(`/medicine-orders/store/${order.id}/status`, { action, reason: text });
      await onDone();
    } catch (err) {
      setError(getErrorMessage(err, t));
      setBusy(false);
    }
  };

  if (sendingOut) return <SendOutForm order={order} onDone={onDone} onClose={() => setSendingOut(false)} />;

  return (
    <div className="space-y-3">
      {/* On the way: what the patient was told */}
      {order.delivery && (
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 p-3 text-sm text-emerald-900 dark:text-emerald-200" data-rider-info>
          <Icon name="truck" className="h-4 w-4" />
          {t('pharmacyOrders.sendOut.onTheWay', {
            name: order.delivery.personName,
            phone: order.delivery.personPhone,
            time: formatTime(order.delivery.expectedBy, language),
          })}
        </p>
      )}
      {!cancelling && (
        <div className="flex flex-wrap gap-2">
          {nextStep && (
            <button
              type="button"
              onClick={() => (nextStep === 'out_for_delivery' ? setSendingOut(true) : run(nextStep))}
              disabled={busy} className={`${btn.primary} ${btn.md}`} data-next-step={nextStep}>
              {busy ? <Spinner className="h-4 w-4" /> : <Icon name={nextStep === 'packed' ? 'package' : nextStep === 'delivered' ? 'checkCircle' : 'truck'} className="h-4 w-4" />}
              {t(`pharmacyOrders.steps.${nextStep}`)}
            </button>
          )}
          {['confirmed', 'packed'].includes(order.status) && (
            <button type="button" onClick={() => setCancelling(true)} className={`${btn.ghost} ${btn.md}`}>
              {t('pharmacyOrders.steps.cancel')}
            </button>
          )}
        </div>
      )}
      {cancelling && (
        <div className="space-y-3 rounded-xl border border-slate-200 dark:border-slate-700 p-4">
          <TextAreaField
            id={`cancel-${order.id}`}
            rows={2}
            maxLength={300}
            label={t('pharmacyOrders.steps.cancelLabel')}
            placeholder={t('pharmacyOrders.steps.cancelPlaceholder')}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => run('cancel', reason.trim())} disabled={busy || !reason.trim()} className={`${btn.danger} ${btn.sm}`}>
              {busy && <Spinner className="h-4 w-4" />}
              {t('pharmacyOrders.steps.confirmCancel')}
            </button>
            <button type="button" onClick={() => setCancelling(false)} className={`${btn.secondary} ${btn.sm}`}>
              {t('common.back')}
            </button>
          </div>
        </div>
      )}
      <Alert>{error}</Alert>
    </div>
  );
}

function OrderCard({ summary, onChanged }) {
  const { t, language } = useLanguage();
  const [open, setOpen] = useState(false);
  const [detail, setDetail] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [declining, setDeclining] = useState(false);
  const o = detail || summary;
  const canAnswer = ['new', 'quoted'].includes(summary.stage);
  const isActive = ['confirmed', 'packed', 'out_for_delivery'].includes(summary.stage);

  // The full order (with a fresh private link to the prescription) is loaded only when opened
  const loadDetail = useCallback(async () => {
    try {
      const { data } = await api.get(`/medicine-orders/store/${summary.id}`);
      setDetail(data.order);
      setLoadError('');
    } catch (err) {
      setLoadError(getErrorMessage(err, t));
    }
  }, [summary.id, t]);

  const toggle = () => {
    if (!open && !detail) loadDetail();
    setOpen((value) => !value);
  };

  const afterChange = async () => {
    setDeclining(false);
    setDetail(null);
    setOpen(false);
    await onChanged();
  };

  return (
    <article className={`${card} p-5`} data-store-order={summary.id}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-lg font-bold text-slate-900 dark:text-slate-100">{o.patient?.name}</p>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {t('pharmacyOrders.received', { time: formatDateTime(o.createdAt, language) })} · {t('pharmacyOrders.away', { km: o.distanceKm })}
          </p>
        </div>
        <OrderBadge status={summary.stage} />
      </div>

      {o.note && (
        <div className="mt-3 rounded-xl bg-slate-50 dark:bg-slate-950 p-3 text-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{t('pharmacyOrders.patientNote')}</p>
          <p className="mt-1 text-slate-800 dark:text-slate-200">{o.note}</p>
        </div>
      )}

      {/* My quote, once sent */}
      {o.myQuote?.status === 'quoted' && (
        <p className="mt-3 text-sm text-slate-700 dark:text-slate-300">
          {t('pharmacyOrders.yourQuote')}: <strong>{rupees(o.myQuote.medicinesTotal + o.myQuote.deliveryCharge)}</strong> ·{' '}
          {deliveryTimeLabel(o.myQuote.deliveryMinutes, t)}
          {!o.myQuote.allAvailable && ` · ${t('pharmacyOrders.quote.someMissing')}`}
        </p>
      )}

      {/* Contact and address: only for the chosen store, while delivering */}
      {isActive && (o.patient?.phone || o.deliveryAddress) && (
        <div className="mt-3 space-y-2 rounded-xl bg-sky-50 dark:bg-sky-950/40 p-3 text-sm">
          {o.deliveryAddress && (
            <p>
              <span className="block text-xs font-semibold uppercase tracking-wide text-sky-800 dark:text-sky-300">{t('pharmacyOrders.deliverTo')}</span>
              <span className="text-slate-800 dark:text-slate-200">{o.deliveryAddress}</span>
            </p>
          )}
          {o.patient?.phone && (
            <a href={`tel:+91${o.patient.phone}`} className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
              <Icon name="phone" className="h-4 w-4" />
              +91 {o.patient.phone}
            </a>
          )}
        </div>
      )}
      {summary.stage === 'new' && <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">{t('pharmacyOrders.contactAfterConfirm')}</p>}

      {/* Past orders: one line saying how it ended */}
      {TABS.past(summary) && (
        <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
          {summary.stage === 'declined' && t('pharmacyOrders.ended.declined', { reason: t(`pharmacyOrders.decline.reasons.${o.myQuote?.declineReason || 'other'}`) })}
          {summary.stage === 'not_chosen' && t('pharmacyOrders.ended.notChosen')}
          {summary.stage === 'closed' && t('pharmacyOrders.ended.closed')}
          {summary.stage === 'delivered' && t('pharmacyOrders.ended.delivered', { time: formatDateTime(o.deliveredAt, language) })}
          {summary.stage === 'cancelled' && (
            <>
              {o.cancelledBy === 'patient' ? t('pharmacyOrders.ended.cancelledByPatient') : t('pharmacyOrders.ended.cancelledByYou')}
              {o.cancelReason && <span className="block text-slate-500 dark:text-slate-400">“{o.cancelReason}”</span>}
            </>
          )}
        </p>
      )}

      {/* Delivery steps sit on the card itself, so the next step is always one tap away */}
      {isActive && (
        <div className="mt-4">
          <DeliverySteps key={summary.status} order={summary} onDone={afterChange} />
        </div>
      )}

      {(canAnswer || isActive) && (
        <button type="button" onClick={toggle} className={`${btn.secondary} ${btn.sm} mt-4`} aria-expanded={open} data-open-order>
          <Icon name={open ? 'chevronDown' : 'eye'} className="h-4 w-4" />
          {open ? t('pharmacyOrders.close') : canAnswer ? t('pharmacyOrders.openToQuote') : t('pharmacyOrders.openOrder')}
        </button>
      )}

      {open && (
        <div className="mt-4 space-y-5 border-t border-slate-100 dark:border-slate-800 pt-4">
          {loadError && <Alert>{loadError}</Alert>}
          {!detail && !loadError && (
            <p className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
              <Spinner className="h-4 w-4" /> {t('common.loading')}
            </p>
          )}
          {detail && (
            <>
              <section>
                <h3 className="mb-2 text-sm font-semibold text-slate-900 dark:text-slate-100">{t('medicines.prescription')}</h3>
                <PrescriptionView url={detail.prescriptionUrl} minutes={detail.linkExpiresInMinutes} sample={detail.prescriptionIsSample} />
              </section>
              {canAnswer &&
                (declining ? (
                  <DeclineForm order={detail} onDone={afterChange} onClose={() => setDeclining(false)} />
                ) : (
                  <>
                    <QuoteForm order={detail} onDone={afterChange} />
                    <button type="button" onClick={() => setDeclining(true)} className={`${btn.ghost} ${btn.sm} w-full`} data-decline>
                      {t('pharmacyOrders.decline.open')}
                    </button>
                  </>
                ))}
            </>
          )}
        </div>
      )}
    </article>
  );
}

export default function PharmacyOrders() {
  const { t } = useLanguage();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState('new');

  const load = useCallback(
    () =>
      api
        .get('/medicine-orders/store')
        .then(({ data: response }) => {
          setData(response);
          setError(null);
        })
        .catch(setError),
    []
  );

  useEffect(() => {
    load();
    const id = setInterval(load, REFRESH_MS); // new requests show up without reloading
    return () => clearInterval(id);
  }, [load]);

  if (error && !data) {
    const notApplied = error.response?.status === 404;
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <Alert>{notApplied ? t('pharmacyOrders.applyFirst') : getErrorMessage(error, t)}</Alert>
        {notApplied && (
          <Link to="/pharmacy/apply" className={`${btn.primary} ${btn.md} mt-4`}>
            {t('dashboard.actions.pharmacy.0')}
          </Link>
        )}
      </div>
    );
  }
  if (!data) {
    return (
      <div className="flex items-center justify-center gap-3 py-24 text-slate-500 dark:text-slate-400">
        <Spinner /> {t('common.loading')}
      </div>
    );
  }

  const all = data.orders;
  const shown = all.filter(TABS[tab]);

  return (
    <div className="bg-slate-50 dark:bg-slate-950">
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:py-12">
        <Link to="/dashboard" className="inline-flex items-center gap-1 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100">
          <Icon name="chevronLeft" className="h-4 w-4" />
          {t('common.backToDashboard')}
        </Link>
        <h1 className="mt-3 text-2xl font-bold text-slate-900 dark:text-slate-100 sm:text-3xl">{t('pharmacyOrders.title')}</h1>
        <p className="mt-1 text-slate-600 dark:text-slate-400">{t('pharmacyOrders.subtitle')}</p>

        {data.verificationStatus !== 'verified' && (
          <div className="mt-5 flex flex-col gap-3 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-4 text-sm text-amber-900 dark:text-amber-200 sm:flex-row sm:items-center">
            <p className="flex-1">{t('pharmacyOrders.notVerified')}</p>
            <Link to="/pharmacy/status" className={`${btn.primary} ${btn.sm} shrink-0`}>
              {t('doctorVisits.seeStatus')}
            </Link>
          </div>
        )}

        {/* The law, in one line, where the store answers requests */}
        <p className="mt-5 flex gap-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 p-4 text-sm text-emerald-900 dark:text-emerald-200">
          <Icon name="shieldCheck" className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
          {t('pharmacyOrders.rules')}
        </p>

        <div className="mt-5 grid grid-cols-2 gap-1 rounded-xl bg-slate-200/70 dark:bg-slate-700/70 p-1 sm:grid-cols-4">
          {Object.keys(TABS).map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={tab === name}
              onClick={() => setTab(name)}
              className={`h-10 rounded-lg text-sm font-semibold ${tab === name ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow' : 'text-slate-600 dark:text-slate-400'}`}
              data-tab={name}
            >
              {t(`pharmacyOrders.tabs.${name}`)} ({all.filter(TABS[name]).length})
            </button>
          ))}
        </div>

        <div className="mt-5 space-y-4">
          {shown.length === 0 ? (
            <div className={`${card} p-8 text-center`}>
              <Icon name="package" className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-3 text-slate-600 dark:text-slate-400">{t(`pharmacyOrders.empty.${tab}`)}</p>
            </div>
          ) : (
            shown.map((o) => <OrderCard key={o.id} summary={o} onChanged={load} />)
          )}
        </div>
      </div>
    </div>
  );
}
