import { useEffect, useRef, useState } from 'react';
import Icon from './ui/Icon';
import useLanguage from '../hooks/useLanguage';

// An animated, video-like walkthrough of the booking flow, built with React + CSS.
// No video file: it is light, works offline, and switches language with the site.
//
// How the timing works: the active step has a progress bar with a CSS animation.
// When that animation ends (onAnimationEnd) we move to the next step.
// Pausing just pauses the CSS animation, so the bar stops exactly where it is.

const STEP_MS = 5000;
const STEP_COUNT = 4;

// Clearly fake people for the demo. Never shown as real providers.
const DEMO_DOCTORS = [
  { name: 'Dr. Asha Verma', initials: 'AV', fee: 200, distance: '0.8', rating: '4.8' },
  { name: 'Dr. Rohit Khan', initials: 'RK', fee: 150, distance: '1.4', rating: '4.6' },
  { name: 'Dr. Meena Iyer', initials: 'MI', fee: 250, distance: '2.1', rating: '4.9' },
];

// Fade/slide-in with an optional delay, so items appear one after another
const appear = (delayMs = 0, extraClasses = '') => ({
  className: `animate-demo-in motion-reduce:animate-none ${extraClasses}`,
  style: { animationDelay: `${delayMs}ms` },
});

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function DemoTag({ t }) {
  return (
    <span className="rounded bg-amber-100 dark:bg-amber-900/40 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-700 dark:text-amber-300">
      {t('demo.tag')}
    </span>
  );
}

// A pulsing dot that shows "the user taps here"
function TapHint() {
  return (
    <span className="pointer-events-none absolute -right-1 -top-1 flex h-4 w-4 motion-reduce:hidden">
      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
      <span className="relative inline-flex h-4 w-4 rounded-full border-2 border-white bg-emerald-500" />
    </span>
  );
}

/* ---------- The four phone screens ---------- */

function SearchScreen({ t }) {
  const otherTypes = t('demo.screen.otherTypes');
  return (
    <div className="space-y-4">
      <div {...appear(0)}>
        <div className="flex items-center gap-2 rounded-xl border-2 border-emerald-500 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm shadow-sm">
          <Icon name="search" className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <span className="font-medium text-slate-900 dark:text-slate-100">{t('demo.screen.query')}</span>
          <span className="h-4 w-0.5 animate-pulse bg-emerald-600 motion-reduce:animate-none" />
        </div>
      </div>

      <div {...appear(400)}>
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          {t('demo.screen.suggested')}
        </p>
        <div className="flex flex-wrap gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white">
            <Icon name="stethoscope" className="h-3.5 w-3.5" />
            {t('demo.screen.doctorType')}
          </span>
          {otherTypes.map((type) => (
            <span key={type} className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-xs text-slate-500 dark:text-slate-400">
              {type}
            </span>
          ))}
        </div>
      </div>

      <div {...appear(800)}>
        <div className="flex items-center gap-2 rounded-xl bg-slate-50 dark:bg-slate-950 px-3 py-2.5 text-xs text-slate-600 dark:text-slate-400">
          <Icon name="mapPin" className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <span className="font-semibold text-slate-800 dark:text-slate-200">{t('demo.screen.nearMe')}</span>
          <span>·</span>
          <span>{t('demo.screen.radius')}</span>
        </div>
      </div>

      <div {...appear(1200)}>
        <div className="relative">
          <div className="flex h-10 items-center justify-center rounded-xl bg-emerald-600 text-sm font-semibold text-white">
            {t('demo.screen.search')}
          </div>
          <TapHint />
        </div>
      </div>
    </div>
  );
}

function ResultsScreen({ t }) {
  return (
    <div className="space-y-2.5">
      <div {...appear(0)}>
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{t('demo.screen.results')}</p>
      </div>
      {DEMO_DOCTORS.map((doc, index) => (
        <div key={doc.name} {...appear(250 + index * 250)}>
          <div
            className={`relative rounded-xl border bg-white dark:bg-slate-900 p-2.5 ${
              index === 0 ? 'border-emerald-500 ring-2 ring-emerald-500/20' : 'border-slate-200 dark:border-slate-700'
            }`}
          >
            <div className="flex items-start gap-2.5">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-emerald-100 dark:bg-emerald-900/40 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                {doc.initials}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">{doc.name}</p>
                  <DemoTag t={t} />
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">{t('demo.screen.doctorType')}</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-600 dark:text-slate-400">
                  <span className="inline-flex items-center gap-0.5 font-semibold text-emerald-700 dark:text-emerald-400">
                    <Icon name="shieldCheck" className="h-3 w-3" />
                    {t('demo.screen.verified')}
                  </span>
                  <span className="inline-flex items-center gap-0.5">
                    <Icon name="mapPin" className="h-3 w-3" />
                    {t('demo.screen.km', { d: doc.distance })}
                  </span>
                  <span className="inline-flex items-center gap-0.5">
                    <Icon name="star" className="h-3 w-3 text-amber-500" />
                    {doc.rating}
                  </span>
                </div>
              </div>
              <span className="text-sm font-bold text-slate-900 dark:text-slate-100">₹{doc.fee}</span>
            </div>
            {index === 0 && <TapHint />}
          </div>
        </div>
      ))}
    </div>
  );
}

function SafetyScreen({ t }) {
  const questions = t('demo.screen.safetyQuestions');
  return (
    <div className="space-y-3">
      <div {...appear(0)}>
        <p className="text-sm font-bold text-slate-900 dark:text-slate-100">{t('demo.screen.safetyTitle')}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400">{t('demo.screen.safetySubtitle')}</p>
      </div>

      {questions.map((question, index) => (
        <div key={question} {...appear(300 + index * 400)}>
          <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">{question}</span>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 dark:bg-emerald-900/40 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
              <Icon name="check" className="h-3 w-3" strokeWidth={3} />
              {t('demo.screen.no')}
            </span>
          </div>
        </div>
      ))}

      <div {...appear(1600)}>
        <div className="flex items-start gap-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 p-3 text-xs font-medium text-emerald-800 dark:text-emerald-300">
          <Icon name="checkCircle" className="h-4 w-4 shrink-0" />
          {t('demo.screen.safeResult')}
        </div>
      </div>

      <div {...appear(2000)}>
        <div className="relative">
          <div className="flex h-10 items-center justify-center rounded-xl bg-emerald-600 text-sm font-semibold text-white">
            {t('demo.screen.continue')}
          </div>
          <TapHint />
        </div>
      </div>
    </div>
  );
}

function BookedScreen({ t }) {
  const doctor = DEMO_DOCTORS[0];
  return (
    <div className="flex flex-col items-center text-center">
      <div {...appear(0)}>
        <span className="relative mt-2 grid h-16 w-16 place-items-center">
          <span className="absolute inset-0 animate-ping rounded-full bg-emerald-300 opacity-40 motion-reduce:hidden" />
          <span className="relative grid h-16 w-16 place-items-center rounded-full bg-emerald-600 text-white">
            <Icon name="check" className="h-8 w-8" strokeWidth={3} />
          </span>
        </span>
      </div>

      <div {...appear(300)}>
        <p className="mt-4 text-base font-bold text-slate-900 dark:text-slate-100">{t('demo.screen.bookedTitle')}</p>
      </div>

      <div {...appear(600, 'w-full')}>
        <div className="mt-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 text-left">
          <div className="flex items-center gap-1.5">
            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">{doctor.name}</p>
            <DemoTag t={t} />
          </div>
          <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-400">
            <Icon name="calendar" className="h-3.5 w-3.5" />
            {t('demo.screen.slot')}
          </p>
        </div>
      </div>

      <div {...appear(1000, 'w-full')}>
        <ol className="mt-3 space-y-2 rounded-xl bg-slate-50 dark:bg-slate-950 p-3 text-left text-[11px]">
          <li className="flex items-center gap-2 font-semibold text-emerald-700 dark:text-emerald-400">
            <Icon name="checkCircle" className="h-4 w-4" />
            {t('demo.screen.requested')}
          </li>
          <li className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
            <Icon name="clock" className="h-4 w-4 animate-pulse motion-reduce:animate-none" />
            {t('demo.screen.waiting')}
          </li>
        </ol>
      </div>
    </div>
  );
}

const SCREENS = [SearchScreen, ResultsScreen, SafetyScreen, BookedScreen];

/* ---------- Main component ---------- */

export default function DemoWalkthrough() {
  const { t } = useLanguage();
  const steps = t('demo.steps');

  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(() => !prefersReducedMotion());
  const [inView, setInView] = useState(false);
  const [runId, setRunId] = useState(0); // changes to restart the progress bar
  const sectionRef = useRef(null);

  // Only play while the demo is on screen
  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return undefined;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
      threshold: 0.35,
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const running = playing && inView;

  const goTo = (index) => {
    setStep(index);
    setRunId((id) => id + 1);
  };
  const next = () => goTo((step + 1) % STEP_COUNT);
  const replay = () => {
    goTo(0);
    setPlaying(true);
  };

  const Screen = SCREENS[step];

  return (
    <div ref={sectionRef} className="mt-12 grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
      {/* Phone */}
      <div className="flex justify-center">
        <div className="relative">
          <div className="pointer-events-none absolute -inset-8 rounded-full bg-emerald-200/40 dark:bg-emerald-900/30 blur-3xl" />
          <div
            className="relative h-140 w-72.5 overflow-hidden rounded-[2.75rem] border-10 border-slate-900 bg-slate-50 dark:bg-slate-950 shadow-2xl"
            role="img"
            aria-label={`${t('demo.controls.step', { n: step + 1 })}: ${steps[step].title}`}
          >
            {/* Status bar + notch */}
            <div className="relative flex h-8 items-center justify-between bg-white dark:bg-slate-900 px-5 text-[10px] font-semibold text-slate-900 dark:text-slate-100">
              <span>9:41</span>
              <span className="absolute left-1/2 top-1.5 h-5 w-24 -translate-x-1/2 rounded-full bg-slate-900" />
              <span>5G</span>
            </div>

            {/* App header */}
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2.5">
              <span className="flex items-center gap-1.5">
                <span className="grid h-6 w-6 place-items-center rounded-md bg-emerald-600 text-white">
                  <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true">
                    <path d="M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z" />
                  </svg>
                </span>
                <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Fikr<span className="text-emerald-600 dark:text-emerald-400">Not</span>
                </span>
              </span>
              <span className="text-[10px] font-semibold text-slate-400">
                {step + 1}/{STEP_COUNT}
              </span>
            </div>

            {/* Screen content: key={step} re-mounts it so the entry animations replay */}
            <div key={`${step}-${runId}`} className="p-4">
              <Screen t={t} />
            </div>

            {/* Emergency strip, like the real app */}
            <div className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 bg-red-600 py-1.5 text-[10px] font-semibold text-white">
              <Icon name="phone" className="h-3 w-3" />
              108
            </div>
          </div>
        </div>
      </div>

      {/* Step list + controls */}
      <div>
        <ol className="space-y-3">
          {steps.map((item, index) => {
            const active = index === step;
            return (
              <li key={item.title}>
                <button
                  type="button"
                  onClick={() => goTo(index)}
                  aria-current={active ? 'step' : undefined}
                  className={`w-full overflow-hidden rounded-2xl border text-left transition ${
                    active
                      ? 'border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 shadow-lg shadow-emerald-900/5'
                      : 'border-transparent hover:bg-white/70 dark:hover:bg-slate-900/70'
                  }`}
                >
                  <div className="flex gap-4 p-4">
                    <span
                      className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-bold transition ${
                        active ? 'bg-emerald-600 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {index + 1}
                    </span>
                    <div>
                      <p className={`font-semibold ${active ? 'text-slate-900 dark:text-slate-100' : 'text-slate-600 dark:text-slate-400'}`}>
                        {item.title}
                      </p>
                      {active && (
                        <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{item.desc}</p>
                      )}
                    </div>
                  </div>

                  {/* Progress bar: when its animation ends, the next step starts */}
                  {active && (
                    <div className="h-1 w-full bg-slate-100 dark:bg-slate-800">
                      <div
                        key={`${step}-${runId}`}
                        onAnimationEnd={next}
                        className="h-full origin-left animate-demo-progress bg-emerald-600"
                        style={{
                          animationDuration: `${STEP_MS}ms`,
                          animationPlayState: running ? 'running' : 'paused',
                        }}
                      />
                    </div>
                  )}
                </button>
              </li>
            );
          })}
        </ol>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            <Icon name={playing ? 'pause' : 'play'} className="h-4 w-4" />
            {playing ? t('demo.controls.pause') : t('demo.controls.play')}
          </button>
          <button
            type="button"
            onClick={replay}
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-4 text-sm font-semibold text-slate-700 dark:text-slate-300 transition hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Icon name="replay" className="h-4 w-4" />
            {t('demo.controls.replay')}
          </button>
        </div>

        <p className="mt-4 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <DemoTag t={t} />
          {t('demo.disclaimer')}
        </p>
      </div>
    </div>
  );
}
