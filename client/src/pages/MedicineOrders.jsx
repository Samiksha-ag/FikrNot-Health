import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import api, { getErrorMessage } from '../api/client';
import { OrderBadge } from '../components/orders/OrderParts';
import { rupees, patientBadge } from '../utils/orders';
import Alert from '../components/ui/Alert';
import Icon from '../components/ui/Icon';
import Spinner from '../components/ui/Spinner';
import { btn, card } from '../components/ui/styles';
import useLanguage from '../hooks/useLanguage';
import { formatDateTime } from '../utils/date';

// The patient's medicine orders, newest first
export default function MedicineOrders() {
  const { t, language } = useLanguage();
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    api
      .get('/medicine-orders/mine')
      .then(({ data }) => active && setOrders(data.orders))
      .catch((err) => active && setError(err));
    return () => {
      active = false;
    };
  }, []);

  // One short line under each order: what is happening now
  const summary = (order) => {
    if (order.status === 'requested') {
      const priced = order.quotes.filter((q) => q.status === 'quoted').length;
      return priced ? t('medicines.list.prices', { count: priced }) : t('medicines.list.waiting');
    }
    if (order.chosen) return `${order.chosen.pharmacy.name} · ${rupees(order.chosen.total)}`;
    return '';
  };

  return (
    <div className="bg-slate-50 dark:bg-slate-950">
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:py-12">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 sm:text-3xl">{t('medicines.myOrders')}</h1>
            <p className="mt-1 text-slate-600 dark:text-slate-400">{t('medicines.list.subtitle')}</p>
          </div>
          <Link to="/medicines" className={`${btn.primary} ${btn.sm}`}>
            <Icon name="plus" className="h-4 w-4" />
            {t('medicines.list.new')}
          </Link>
        </div>

        <div className="mt-6 space-y-3">
          {error && <Alert>{getErrorMessage(error, t)}</Alert>}
          {!orders && !error && (
            <div className="flex items-center justify-center gap-3 py-16 text-slate-500 dark:text-slate-400">
              <Spinner /> {t('common.loading')}
            </div>
          )}
          {orders?.length === 0 && (
            <div className={`${card} p-8 text-center`}>
              <Icon name="pill" className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-3 text-slate-600 dark:text-slate-400">{t('medicines.list.empty')}</p>
            </div>
          )}
          {orders?.map((order) => (
            <Link
              key={order.id}
              to={`/medicines/orders/${order.id}`}
              className={`${card} flex items-center gap-4 p-4 transition hover:border-emerald-300 dark:hover:border-emerald-700`}
              data-order-link={order.id}
            >
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400">
                <Icon name="pill" className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-slate-900 dark:text-slate-100">{formatDateTime(order.createdAt, language)}</span>
                <span className="block truncate text-sm text-slate-500 dark:text-slate-400">{summary(order)}</span>
              </span>
              <OrderBadge status={patientBadge(order)} />
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
