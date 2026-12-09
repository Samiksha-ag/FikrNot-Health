import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import api, { getErrorMessage } from '../api/client';
import RedFlagCheck, { EmergencyScreen } from '../components/RedFlagCheck';
import { VerifyPhoneCard } from '../components/booking/BookingParts';
import LocationBar from '../components/search/LocationBar';
import { DoctorCard, LabCard } from '../components/search/ResultCards';
import { DemoResultsNote } from '../components/DemoBadge';
import TextAreaField from '../components/TextAreaField';
import Alert from '../components/ui/Alert';
import Icon from '../components/ui/Icon';
import Spinner from '../components/ui/Spinner';
import { btn, card } from '../components/ui/styles';
import useAuth from '../hooks/useAuth';
import useLanguage from '../hooks/useLanguage';
import useSearchLocation from '../hooks/useSearchLocation';
import { hindiNameOf } from '../utils/tests';

const MAX_LENGTH = 500;

// "Not medical advice" note, shown with every answer
function Disclaimer({ text }) {
  return (
    <p className="flex gap-2 rounded-xl bg-slate-100 dark:bg-slate-800 px-4 py-3 text-sm text-slate-600 dark:text-slate-400">
      <Icon name="info" className="mt-0.5 h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />
      <span>{text}</span>
    </p>
  );
}

// The plain buttons: the app works fully without the AI
function PlainSearch() {
  const { t } = useLanguage();
  return (
    <section className={`${card} p-5`}>
      <h2 className="font-semibold text-slate-900 dark:text-slate-100">{t('assistant.plainTitle')}</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Link to="/doctors" className={`${btn.secondary} ${btn.lg}`}>
          <Icon name="mapPin" className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
          {t('assistant.nearestDoctor')}
        </Link>
        <Link to="/tests?sort=price" className={`${btn.secondary} ${btn.lg}`}>
          <Icon name="flask" className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
          {t('assistant.cheapestLab')}
        </Link>
      </div>
    </section>
  );
}

// While waiting for the answer: say what is happening, so a few seconds don't feel like a hang
const PROGRESS_STEPS = [
  { after: 0, key: 'reading' },
  { after: 2, key: 'choosing' },
  { after: 5, key: 'searching' },
  { after: 10, key: 'slow' },
];

function AskingProgress() {
  const { t } = useLanguage();
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, []);
  const step = PROGRESS_STEPS.filter((s) => seconds >= s.after).pop();

  return (
    <span className="inline-flex items-center gap-2 text-slate-600 dark:text-slate-400" role="status" data-ai-progress={step.key}>
      <Spinner className="h-4 w-4" />
      {t(`assistant.progress.${step.key}`)}
    </span>
  );
}

// One chat bubble
function Bubble({ who, children }) {
  const { t } = useLanguage();
  const mine = who === 'you';
  return (
    <div className={`flex gap-3 ${mine ? 'flex-row-reverse' : ''}`}>
      <span
        className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${mine ? 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300' : 'bg-emerald-600 text-white'}`}
      >
        <Icon name={mine ? 'user' : 'sparkles'} className="h-4 w-4" />
      </span>
      <div className={`max-w-[85%] rounded-2xl px-4 py-3 ${mine ? 'rounded-tr-sm bg-slate-800 text-white' : 'rounded-tl-sm bg-emerald-50 dark:bg-emerald-950/40 text-slate-900 dark:text-slate-100'}`}>
        <p className={`text-xs font-semibold ${mine ? 'text-slate-300' : 'text-emerald-700 dark:text-emerald-400'}`}>
          {mine ? t('assistant.you') : t('assistant.helper')}
        </p>
        <div className="mt-0.5 whitespace-pre-line">{children}</div>
      </div>
    </div>
  );
}

// The assistant's answer: doctor type + verified doctors, asked-for tests + verified labs
function Answer({ answer }) {
  const { t, language } = useLanguage();
  const typeLabel = answer.doctorType ? t(`specialties.${answer.doctorType}`) : '';

  return (
    <div className="space-y-6">
      {answer.doctorType && (
        <section>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {t('assistant.doctorType')}: <span className="rounded-full bg-emerald-100 dark:bg-emerald-900/40 px-3 py-1 font-semibold text-emerald-800 dark:text-emerald-300">{typeLabel}</span>
            </p>
            <Link
              to={`/doctors?specialty=${encodeURIComponent(answer.doctorType)}`}
              className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
            >
              {t('assistant.seeAll')}
              <Icon name="arrowRight" className="h-4 w-4" />
            </Link>
          </div>
          {answer.hasLocation && (
            <div className="mt-3 grid gap-4">
              {answer.doctors.length ? (
                <>
                  <DemoResultsNote results={answer.doctors} />
                  {answer.doctors.map((doctor) => (
                    <DoctorCard key={doctor.id} doctor={doctor} />
                  ))}
                </>
              ) : (
                <p className="rounded-xl bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-sm text-amber-900 dark:text-amber-200">{t('assistant.noDoctors', { type: typeLabel })}</p>
              )}
            </div>
          )}
        </section>
      )}

      {answer.tests.length > 0 && (
        <section>
          <h2 className="font-semibold text-slate-900 dark:text-slate-100">{t('assistant.testsTitle')}</h2>
          <div className="mt-3 space-y-5">
            {answer.tests.map((test) => (
              <div key={test.id}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-slate-800 dark:text-slate-200">
                    {test.name}
                    {language === 'hi' && hindiNameOf(test) && <span className="font-normal text-slate-500 dark:text-slate-400"> · {hindiNameOf(test)}</span>}
                  </p>
                  <Link
                    to={`/tests?test=${test.id}&sort=price`}
                    className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                  >
                    {t('assistant.compareAll')}
                    <Icon name="arrowRight" className="h-4 w-4" />
                  </Link>
                </div>
                {answer.hasLocation && (
                  <div className="mt-3 grid gap-4">
                    {test.labs.length ? (
                      <>
                        <DemoResultsNote results={test.labs} />
                        {test.labs.map((lab) => (
                          <LabCard key={lab.id} lab={lab} testId={test.id} />
                        ))}
                      </>
                    ) : (
                      <p className="rounded-xl bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-sm text-amber-900 dark:text-amber-200">{t('assistant.noLabs')}</p>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {!answer.hasLocation && <p className="text-sm text-slate-600 dark:text-slate-400">{t('assistant.noLocation')}</p>}
    </div>
  );
}

export default function Assistant() {
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const location = useSearchLocation(t);
  const { origin } = location;

  const [step, setStep] = useState('safety'); // safety -> ask (or emergency)
  const [text, setText] = useState('');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState(null);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState('');

  const ask = async (event) => {
    event.preventDefault();
    const words = text.trim();
    if (words.length < 3) return;
    setAsking(true);
    setError('');
    setAnswer(null);
    setQuestion(words);
    try {
      const { data } = await api.post('/ai/assist', {
        text: words,
        redFlags: [], // the checklist was answered "none" to reach this step
        language,
        lat: origin.lat,
        lng: origin.lng,
      });
      if (data.kind === 'emergency') setStep('emergency');
      else setAnswer(data);
    } catch (err) {
      setError(getErrorMessage(err, t));
    } finally {
      setAsking(false);
    }
  };

  const startOver = () => {
    setAnswer(null);
    setQuestion('');
    setText('');
    setError('');
  };

  if (!user.phoneVerified) return <VerifyPhoneCard />;
  // Danger signs (ticked, or found in the text): the whole page becomes the emergency screen
  if (step === 'emergency') {
    return (
      <EmergencyScreen
        // Came from the typed text -> "change what I wrote"; from the checklist -> the default text
        backLabel={question ? t('assistant.changeText') : undefined}
        onBack={() => {
          setStep('safety');
          startOver();
        }}
      />
    );
  }

  return (
    <div className="bg-slate-50 dark:bg-slate-950">
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:py-12">
        <div className="flex items-center gap-3">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-emerald-600 text-white">
            <Icon name="sparkles" className="h-6 w-6" />
          </span>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 sm:text-3xl">{t('assistant.title')}</h1>
            <p className="text-slate-600 dark:text-slate-400">{t('assistant.subtitle')}</p>
          </div>
        </div>
        <p className="mt-4 flex gap-2 rounded-xl bg-blue-50 dark:bg-blue-950/40 px-4 py-3 text-sm text-blue-900 dark:text-blue-200">
          <Icon name="shieldCheck" className="mt-0.5 h-4 w-4 shrink-0" />
          {t('assistant.never')}
        </p>

        {/* Step 1: the same danger-sign check as booking, before the AI is used */}
        {step === 'safety' && (
          <div className={`${card} mt-6 p-6 sm:p-8`}>
            <RedFlagCheck onPass={() => setStep('ask')} onEmergency={() => setStep('emergency')} />
          </div>
        )}


        {/* Step 2: describe the problem */}
        {step === 'ask' && (
          <div className="mt-6 space-y-6">
            <LocationBar location={location} />

            {!question && (
              <form onSubmit={ask} className={`${card} space-y-4 p-6`}>
                <p className="flex gap-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-sm text-amber-900 dark:text-amber-200">
                  <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  {t('assistant.privacy')}
                </p>
                <TextAreaField
                  id="assistantText"
                  label={t('assistant.label')}
                  hint={t('assistant.hint')}
                  placeholder={t('assistant.placeholder')}
                  value={text}
                  maxLength={MAX_LENGTH}
                  onChange={(e) => setText(e.target.value)}
                />
                <div>
                  <p className="text-sm font-medium text-slate-600 dark:text-slate-400">{t('assistant.examplesTitle')}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {t('assistant.examples').map((example) => (
                      <button
                        key={example}
                        type="button"
                        onClick={() => setText(example)}
                        className="rounded-full border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-700 dark:text-slate-300 hover:border-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                      >
                        {example}
                      </button>
                    ))}
                  </div>
                </div>
                <button type="submit" disabled={text.trim().length < 3} className={`${btn.primary} ${btn.lg} w-full`}>
                  <Icon name="sparkles" className="h-5 w-5" />
                  {t('assistant.ask')}
                </button>
                <p className="text-center text-xs text-slate-500 dark:text-slate-400">{t('assistant.limitNote')}</p>
              </form>
            )}

            {question && (
              <section className={`${card} space-y-5 p-5 sm:p-6`}>
                <Bubble who="you">{question}</Bubble>

                {asking && (
                  <Bubble who="helper">
                    <AskingProgress />
                  </Bubble>
                )}

                {error && <Alert>{error}</Alert>}

                {answer && (
                  <>
                    <Bubble who="helper">{answer.message}</Bubble>
                    {answer.kind === 'result' && <Answer answer={answer} />}
                    <Disclaimer text={answer.disclaimer} />
                  </>
                )}

                {!asking && (
                  <button type="button" onClick={startOver} className={`${btn.secondary} ${btn.md} w-full`}>
                    <Icon name="message" className="h-4 w-4" />
                    {t('assistant.askAgain')}
                  </button>
                )}
              </section>
            )}
          </div>
        )}

        <div className="mt-6">
          <PlainSearch />
        </div>
      </div>
    </div>
  );
}
