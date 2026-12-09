import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import api, { getErrorMessage } from '../../api/client';
import Alert from '../../components/ui/Alert';
import Icon from '../../components/ui/Icon';
import Spinner from '../../components/ui/Spinner';
import { card } from '../../components/ui/styles';
import { ACTION_STYLE, actionLabel, formatDateTime } from '../../utils/admin';

// English-only admin screen. Read-only: audit entries can never be edited or deleted.

// Where each kind of target opens
const TARGET_LINK = {
  DoctorProfile: (id) => `/admin/doctors/${id}`,
  Lab: (id) => `/admin/labs/${id}`,
  Complaint: (id) => `/admin/complaints/${id}`,
  Feedback: () => '/admin/feedback?status=all',
};

const TARGET_KIND = { DoctorProfile: 'Doctor', Lab: 'Lab', Complaint: 'Complaint', Feedback: 'App feedback' };

export default function AuditLog() {
  const [logs, setLogs] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/admin/audit-logs')
      .then(({ data }) => setLogs(data.logs))
      .catch((err) => setError(getErrorMessage(err)));
  }, []);

  return (
    <div className="bg-slate-50 dark:bg-slate-950">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:py-12">
        <Link to="/admin" className="inline-flex items-center gap-1 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100">
          <Icon name="chevronLeft" className="h-4 w-4" />
          Verification
        </Link>
        <h1 className="mt-3 text-2xl font-bold text-slate-900 dark:text-slate-100 sm:text-3xl">Audit log</h1>
        <p className="mt-1 text-slate-600 dark:text-slate-400">Every admin action, newest first. Entries cannot be changed or deleted.</p>

        <section className={`${card} mt-6 overflow-hidden`}>
          {error ? (
            <div className="p-5">
              <Alert>{error}</Alert>
            </div>
          ) : !logs ? (
            <div className="flex items-center justify-center gap-3 py-16 text-slate-500 dark:text-slate-400">
              <Spinner /> Loading…
            </div>
          ) : logs.length === 0 ? (
            <p className="py-16 text-center text-slate-500 dark:text-slate-400">No admin actions yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-950 text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-3 font-semibold">When</th>
                    <th className="px-5 py-3 font-semibold">Action</th>
                    <th className="px-5 py-3 font-semibold">Target</th>
                    <th className="px-5 py-3 font-semibold">Reason</th>
                    <th className="px-5 py-3 font-semibold">Admin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {logs.map((log) => (
                    <tr key={log.id} className="align-top">
                      <td className="whitespace-nowrap px-5 py-3 text-slate-600 dark:text-slate-400">{formatDateTime(log.timestamp)}</td>
                      <td className="px-5 py-3">
                        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold capitalize ${ACTION_STYLE[log.action] || 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'}`}>
                          {actionLabel(log.action)}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        {TARGET_LINK[log.targetType] ? (
                          <Link to={TARGET_LINK[log.targetType](log.targetId)} className="font-medium text-emerald-700 dark:text-emerald-400 hover:underline">
                            {log.targetName || 'Unknown'}
                          </Link>
                        ) : (
                          <span className="text-slate-700 dark:text-slate-300">{log.targetType}</span>
                        )}
                        <span className="block text-xs text-slate-500 dark:text-slate-400">{TARGET_KIND[log.targetType] || ''}</span>
                      </td>
                      <td className="px-5 py-3 text-slate-700 dark:text-slate-300">{log.reason || '—'}</td>
                      <td className="whitespace-nowrap px-5 py-3 text-slate-600 dark:text-slate-400">{log.admin}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
