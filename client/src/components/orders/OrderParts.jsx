import Icon from '../ui/Icon';
import useLanguage from '../../hooks/useLanguage';
import { formatDateTime } from '../../utils/date';
import { ORDER_STEPS } from '../../constants/pharmacy';

// Building blocks shared by the patient's medicine order pages and the store's orders page.

const BADGE = {
  // patient: waiting for quotes / to choose; store: a new request
  requested: { box: 'bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300', icon: 'clock' },
  new: { box: 'bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300', icon: 'clock' },
  choose: { box: 'bg-sky-100 dark:bg-sky-900/40 text-sky-800 dark:text-sky-300', icon: 'tag' },
  quoted: { box: 'bg-sky-100 dark:bg-sky-900/40 text-sky-800 dark:text-sky-300', icon: 'tag' },
  confirmed: { box: 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300', icon: 'checkCircle' },
  packed: { box: 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300', icon: 'package' },
  out_for_delivery: { box: 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300', icon: 'truck' },
  delivered: { box: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300', icon: 'check' },
  cancelled: { box: 'bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400', icon: 'xCircle' },
  declined: { box: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400', icon: 'xCircle' },
  not_chosen: { box: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400', icon: 'info' },
  closed: { box: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400', icon: 'info' },
};

// Status pill. status: an order status (patient) or a store "stage" (store side)
export function OrderBadge({ status }) {
  const { t } = useLanguage();
  const style = BADGE[status] || BADGE.requested;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${style.box}`} data-order-status={status}>
      <Icon name={style.icon} className="h-3.5 w-3.5" />
      {t(`orderStatus.${status}`)}
    </span>
  );
}

const STEP_TIME = {
  confirmed: 'confirmedAt',
  packed: 'packedAt',
  out_for_delivery: 'outForDeliveryAt',
  delivered: 'deliveredAt',
};

// Confirmed -> Packed -> Out for delivery -> Delivered, with the time of each step done
export function OrderTimeline({ order }) {
  const { t, language } = useLanguage();
  const reached = ORDER_STEPS.indexOf(order.status);
  return (
    <ol className="grid grid-cols-4 gap-1 text-center text-xs">
      {ORDER_STEPS.map((step, index) => {
        const done = index <= reached;
        return (
          <li key={step} className="flex flex-col items-center gap-1.5">
            <span
              className={`grid h-9 w-9 place-items-center rounded-full ${
                done ? 'bg-emerald-600 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon name={BADGE[step].icon} className="h-4 w-4" />
            </span>
            <span className={`font-semibold ${done ? 'text-slate-900 dark:text-slate-100' : 'text-slate-500 dark:text-slate-400'}`}>
              {t(`orderStatus.${step}`)}
            </span>
            {done && order[STEP_TIME[step]] && (
              <span className="text-slate-500 dark:text-slate-400">{formatDateTime(order[STEP_TIME[step]], language)}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

// The prescription photo (a short-lived private link), or why it can't be shown
// sample: the demo drawing, not a private photo
export function PrescriptionView({ url, deleted, minutes, sample }) {
  const { t } = useLanguage();
  if (!url) {
    return (
      <p className="flex items-center gap-2 rounded-xl bg-slate-50 dark:bg-slate-950 p-3 text-sm text-slate-600 dark:text-slate-400">
        <Icon name="eyeOff" className="h-4 w-4 shrink-0" />
        {deleted ? t('medicines.prescriptionDeleted') : t('medicines.prescriptionHidden')}
      </p>
    );
  }
  return (
    <figure className="space-y-1.5">
      <a href={url} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
        <img src={url} alt={t('medicines.prescription')} className="max-h-96 w-full object-contain" data-prescription-image />
      </a>
      <figcaption className="text-xs text-slate-500 dark:text-slate-400">{sample ? t('medicines.prescriptionSample') : t('medicines.prescriptionPrivate', { minutes })}</figcaption>
    </figure>
  );
}
