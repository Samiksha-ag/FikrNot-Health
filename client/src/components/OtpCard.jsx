import { useEffect, useState } from 'react';
import Icon from './ui/Icon';
import Spinner from './ui/Spinner';
import Alert from './ui/Alert';
import { btn, card } from './ui/styles';
import api, { getErrorMessage } from '../api/client';
import useLanguage from '../hooks/useLanguage';

// One verification card: "Mobile number" or "Email".
// Flow: Send code -> type the 6 digits -> Verify. Shows a resend countdown.
export default function OtpCard({ channel, target, required, verified, onVerified }) {
  const { t } = useLanguage();

  const [stage, setStage] = useState('idle'); // idle | sent
  const [code, setCode] = useState('');
  const [demoCode, setDemoCode] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [resendAt, setResendAt] = useState(0);
  const [now, setNow] = useState(() => Date.now());

  // Countdown: re-render once a second until resend is allowed again
  const secondsLeft = Math.max(0, Math.ceil((resendAt - now) / 1000));
  useEffect(() => {
    if (secondsLeft <= 0) return undefined;
    const id = setTimeout(() => setNow(Date.now()), 1000);
    return () => clearTimeout(id);
  }, [secondsLeft, now]);

  const startCountdown = (seconds) => {
    setResendAt(Date.now() + seconds * 1000);
    setNow(Date.now());
  };

  const sendCode = async () => {
    setSending(true);
    setError('');
    try {
      const { data } = await api.post('/auth/otp/send', { channel });
      setStage('sent');
      setCode('');
      setDemoCode(data.demoCode || '');
      startCountdown(data.resendInSeconds);
    } catch (err) {
      const retry = err.response?.data?.retryAfterSeconds;
      if (retry) {
        setStage('sent');
        startCountdown(retry);
      }
      setError(getErrorMessage(err, t));
    } finally {
      setSending(false);
    }
  };

  const verifyCode = async (e) => {
    e.preventDefault();
    setVerifying(true);
    setError('');
    try {
      const { data } = await api.post('/auth/otp/verify', { channel, code });
      onVerified(data.user);
    } catch (err) {
      setError(getErrorMessage(err, t));
    } finally {
      setVerifying(false);
    }
  };

  const isPhone = channel === 'phone';

  return (
    <section className={`${card} p-5 sm:p-6`}>
      {/* Header */}
      <div className="flex items-center gap-4">
        <span
          className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${
            verified ? 'bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
          }`}
        >
          <Icon name={isPhone ? 'smartphone' : 'mail'} className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-slate-900 dark:text-slate-100">{isPhone ? t('verify.phone') : t('verify.email')}</p>
          <p className="truncate text-sm text-slate-500 dark:text-slate-400">{isPhone ? `+91 ${target}` : target}</p>
        </div>
        {verified ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 dark:bg-emerald-900/40 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            <Icon name="checkCircle" className="h-4 w-4" />
            {t('verify.verified')}
          </span>
        ) : (
          <span
            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
              required ? 'bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
            }`}
          >
            {required ? t('verify.required') : t('verify.optional')}
          </span>
        )}
      </div>

      {/* Body */}
      {!verified && stage === 'idle' && (
        <div className="mt-5 space-y-3">
          <Alert>{error}</Alert>
          <button
            type="button"
            onClick={sendCode}
            disabled={sending}
            className={`${btn.primary} ${btn.md} w-full`}
          >
            {sending && <Spinner className="h-5 w-5" />}
            {sending ? t('verify.sending') : t('verify.send')}
          </button>
        </div>
      )}

      {!verified && stage === 'sent' && (
        <form onSubmit={verifyCode} noValidate className="mt-5 space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {t('verify.sentTo', { target: isPhone ? `+91 ${target}` : target })}
          </p>

          {/* Demo mode for this channel (the server only returns demoCode when nothing is really sent):
              the code is shown here, clearly labelled */}
          {demoCode && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-sm text-amber-900 dark:text-amber-200">
              <p>
                <span className="mr-1 rounded bg-amber-200 dark:bg-amber-800/60 px-1.5 py-0.5 text-[11px] font-bold uppercase">
                  {t('verify.demoTitle')}
                </span>{' '}
                {t(isPhone ? 'verify.demoTextPhone' : 'verify.demoTextEmail')} <strong className="font-mono tracking-widest">{demoCode}</strong>
              </p>
              <button
                type="button"
                onClick={() => setCode(demoCode)}
                className="font-semibold text-amber-900 dark:text-amber-200 underline"
              >
                {t('verify.useCode')}
              </button>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor={`otp-${channel}`} className="text-sm font-medium text-slate-700 dark:text-slate-300">
              {t('verify.codeLabel')}
            </label>
            <input
              id={`otp-${channel}`}
              value={code}
              onChange={(e) => {
                setCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                setError('');
              }}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="••••••"
              className="block h-14 w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-4 text-center font-mono text-2xl tracking-[0.5em] text-slate-900 dark:text-slate-100 shadow-xs outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15"
            />
          </div>

          <Alert>{error}</Alert>

          <button
            type="submit"
            disabled={verifying || code.length !== 6}
            className={`${btn.primary} ${btn.md} w-full`}
          >
            {verifying && <Spinner className="h-5 w-5" />}
            {verifying ? t('verify.verifying') : t('verify.verify')}
          </button>

          <div className="text-center text-sm">
            {secondsLeft > 0 ? (
              <span className="text-slate-500 dark:text-slate-400">{t('verify.resendIn', { s: secondsLeft })}</span>
            ) : (
              <button
                type="button"
                onClick={sendCode}
                disabled={sending}
                className="font-semibold text-emerald-700 dark:text-emerald-400 hover:underline disabled:opacity-60"
              >
                {t('verify.resend')}
              </button>
            )}
          </div>
        </form>
      )}
    </section>
  );
}
