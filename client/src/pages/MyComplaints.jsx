import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import api, { getErrorMessage } from '../api/client';
import Alert from '../components/ui/Alert';
import Icon from '../components/ui/Icon';
import Spinner from '../components/ui/Spinner';
import { card } from '../components/ui/styles';
import useLanguage from '../hooks/useLanguage';
import { formatDay, formatLongDate } from '../utils/date';

const STATUS_STYLE = {
  open: 'bg-amber-100 text-amber-800',
  resolved: 'bg-emerald-100 text-emerald-800',
  dismissed: 'bg-slate-200 text-slate-700',
};

export default function MyComplaints() {
  const { t, language } = useLanguage();
  const location = useLocation();
  const [complaints, setComplaints] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api
      .get('/complaints/mine')
      .then(({ data }) => setComplaints(data.complaints))
      .catch(setError);
  }, []);

  return (
    <div className="bg-slate-50">
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:py-12">
        <Link to="/appointments" className="inline-flex items-center gap-1 text-sm font-semibold text-slate-600 hover:text-slate-900">
          <Icon name="chevronLeft" className="h-4 w-4" />
          {t('complaints.back')}
        </Link>
        <h1 className="mt-3 text-2xl font-bold text-slate-900 sm:text-3xl">{t('complaints.mine')}</h1>
        <p className="mt-1 text-slate-600">{t('complaints.mineSubtitle')}</p>

        {location.state?.justSent && (
          <div className="mt-5 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">
            <Icon name="checkCircle" className="mt-0.5 h-5 w-5 shrink-0" />
            {t('complaints.justSent')}
          </div>
        )}

        <div className="mt-6 space-y-4">
          {error ? (
            <Alert>{getErrorMessage(error, t)}</Alert>
          ) : !complaints ? (
            <div className="flex items-center justify-center gap-3 py-16 text-slate-500">
              <Spinner /> {t('common.loading')}
            </div>
          ) : complaints.length === 0 ? (
            <div className={`${card} p-8 text-center`}>
              <Icon name="flag" className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-3 text-slate-600">{t('complaints.empty')}</p>
            </div>
          ) : (
            complaints.map((c) => (
              <article key={c.id} className={`${card} p-5`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-bold text-slate-900">{t(`complaints.categories.${c.category}`)}</p>
                    <p className="text-sm text-slate-600">
                      {c.targetName}
                      {c.visitDate && ` · ${t('complaints.visitOn', { date: formatDay(c.visitDate, language, { day: 'numeric', month: 'short' }) })}`}
                    </p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${STATUS_STYLE[c.status]}`}>{t(`complaints.status.${c.status}`)}</span>
                </div>
                <p className="mt-3 whitespace-pre-line text-sm text-slate-700">{c.description}</p>
                <p className="mt-2 text-xs text-slate-500">{t('complaints.reportedOn', { date: formatLongDate(c.createdAt, language) })}</p>
                {c.adminNote && (
                  <div className="mt-3 rounded-xl border-l-4 border-emerald-500 bg-emerald-50/60 p-3 text-sm">
                    <p className="font-semibold text-slate-900">{t('complaints.teamReply')}</p>
                    <p className="mt-1 text-slate-700">{c.adminNote}</p>
                    <p className="mt-1 text-xs text-slate-500">{formatLongDate(c.closedAt, language)}</p>
                  </div>
                )}
              </article>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
