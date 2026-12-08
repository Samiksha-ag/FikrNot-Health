import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import api, { getErrorMessage } from '../../api/client';
import Alert from '../../components/ui/Alert';
import Icon from '../../components/ui/Icon';
import Spinner from '../../components/ui/Spinner';
import { card } from '../../components/ui/styles';

// English-only admin screen. Read-only: audit entries can never be edited or deleted.

const ACTION_STYLE = {
  approve: 'bg-emerald-100 text-emerald-800',
  reinstate: 'bg-emerald-100 text-emerald-800',
  reject: 'bg-red-100 text-red-700',
  suspend: 'bg-slate-200 text-slate-700',
};

const formatDate = (value) =>
  new Date(value).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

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
    <div className="bg-slate-50">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:py-12">
        <Link to="/admin" className="inline-flex items-center gap-1 text-sm font-semibold text-slate-600 hover:text-slate-900">
          <Icon name="chevronLeft" className="h-4 w-4" />
          Doctor verification
        </Link>
        <h1 className="mt-3 text-2xl font-bold text-slate-900 sm:text-3xl">Audit log</h1>
        <p className="mt-1 text-slate-600">Every admin action, newest first. Entries cannot be changed or deleted.</p>

        <section className={`${card} mt-6 overflow-hidden`}>
          {error ? (
            <div className="p-5">
              <Alert>{error}</Alert>
            </div>
          ) : !logs ? (
            <div className="flex items-center justify-center gap-3 py-16 text-slate-500">
              <Spinner /> Loading…
            </div>
          ) : logs.length === 0 ? (
            <p className="py-16 text-center text-slate-500">No admin actions yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3 font-semibold">When</th>
                    <th className="px-5 py-3 font-semibold">Action</th>
                    <th className="px-5 py-3 font-semibold">Target</th>
                    <th className="px-5 py-3 font-semibold">Reason</th>
                    <th className="px-5 py-3 font-semibold">Admin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {logs.map((log) => (
                    <tr key={log.id} className="align-top">
                      <td className="whitespace-nowrap px-5 py-3 text-slate-600">{formatDate(log.timestamp)}</td>
                      <td className="px-5 py-3">
                        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold capitalize ${ACTION_STYLE[log.action] || 'bg-slate-100 text-slate-700'}`}>
                          {log.action.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        {log.targetType === 'DoctorProfile' ? (
                          <Link to={`/admin/doctors/${log.targetId}`} className="font-medium text-emerald-700 hover:underline">
                            Dr. {log.targetName || 'Unknown'}
                          </Link>
                        ) : (
                          <span className="text-slate-700">{log.targetType}</span>
                        )}
                      </td>
                      <td className="px-5 py-3 text-slate-700">{log.reason || '—'}</td>
                      <td className="whitespace-nowrap px-5 py-3 text-slate-600">{log.admin}</td>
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
