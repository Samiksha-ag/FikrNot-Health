import { Link } from 'react-router';
import Icon from '../components/ui/Icon';
import DemoWalkthrough from '../components/DemoWalkthrough';
import Testimonials from '../components/Testimonials';
import PilotStatus from '../components/PilotStatus';
import { btn } from '../components/ui/styles';
import useAuth from '../hooks/useAuth';
import useLanguage from '../hooks/useLanguage';

// Icons for each translated list, in the same order as the text
const VERIFY_ICONS = ['idCard', 'fileCheck', 'clinic'];
const FEATURE_ICONS = ['mapPin', 'tag', 'calendar', 'sparkles'];

function SectionHeading({ eyebrow, title, subtitle }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className="text-sm font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">{eyebrow}</p>
      <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-4xl">{title}</h2>
      {subtitle && <p className="mt-4 text-lg text-slate-600 dark:text-slate-400">{subtitle}</p>}
    </div>
  );
}

export default function Home() {
  const { user } = useAuth();
  const { t } = useLanguage();

  const trust = t('home.trust');
  const verifySteps = t('home.verify.steps');
  const features = t('home.features.items');

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-linear-to-b from-emerald-50/80 dark:from-emerald-950/40 via-white dark:via-slate-950 to-white dark:to-slate-950">
        <div className="pointer-events-none absolute -top-32 right-0 h-96 w-96 rounded-full bg-emerald-200/40 dark:bg-emerald-900/30 blur-3xl" />
        <div className="pointer-events-none absolute top-40 -left-24 h-72 w-72 rounded-full bg-teal-100/60 dark:bg-teal-900/30 blur-3xl" />

        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 px-3 py-1 text-sm font-medium text-emerald-700 dark:text-emerald-400 shadow-xs">
              <Icon name="shieldCheck" className="h-4 w-4" />
              {t('home.badge')}
            </span>

            <h1 className="mt-6 text-4xl font-bold leading-tight tracking-tight text-slate-900 dark:text-slate-100 sm:text-5xl">
              {t('home.title')}
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-600 dark:text-slate-400">{t('home.subtitle')}</p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/doctors" className={`${btn.primary} ${btn.lg}`}>
                <Icon name="search" className="h-5 w-5" />
                {t('home.ctaFind')}
              </Link>
              <a href="#how-it-works" className={`${btn.secondary} ${btn.lg}`}>
                <span className="grid h-7 w-7 place-items-center rounded-full bg-emerald-600 text-white">
                  <Icon name="play" className="ml-0.5 h-3.5 w-3.5" />
                </span>
                {t('home.ctaHow')}
              </a>
            </div>

            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-slate-600 dark:text-slate-400">
              {trust.map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <Icon name="checkCircle" className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                  {item}
                </li>
              ))}
            </ul>

            {/* Honest status: real verified providers vs sample (Demo) data */}
            <PilotStatus />
          </div>

          {/* Verification card: shows how trust is built */}
          <div className="relative">
            <div className="rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 shadow-xl shadow-slate-200/60 dark:shadow-black/20 sm:p-8">
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">{t('home.verify.title')}</h2>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-100 dark:bg-emerald-900/40 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  <Icon name="shieldCheck" className="h-4 w-4" />
                  {t('home.verify.status')}
                </span>
              </div>

              <ol className="mt-6 space-y-4">
                {verifySteps.map((step, index) => (
                  <li
                    key={step.title}
                    className="flex items-center gap-4 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/60 p-4"
                  >
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-600/10 text-emerald-700 dark:text-emerald-400">
                      <Icon name={VERIFY_ICONS[index]} className="h-5 w-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-slate-900 dark:text-slate-100">{step.title}</p>
                      <p className="text-sm text-slate-500 dark:text-slate-400">{step.desc}</p>
                    </div>
                    <Icon name="checkCircle" className="h-6 w-6 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  </li>
                ))}
              </ol>

              <p className="mt-6 border-t border-slate-100 dark:border-slate-800 pt-4 text-sm text-slate-500 dark:text-slate-400">
                {t('home.verify.footer')}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="scroll-mt-20 py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <SectionHeading
            eyebrow={t('home.features.eyebrow')}
            title={t('home.features.title')}
            subtitle={t('home.features.subtitle')}
          />
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature, index) => (
              <div
                key={feature.title}
                className="group rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 transition hover:-translate-y-1 hover:shadow-lg"
              >
                <span className="grid h-12 w-12 place-items-center rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 transition group-hover:bg-emerald-600 group-hover:text-white">
                  <Icon name={FEATURE_ICONS[index]} className="h-6 w-6" />
                </span>
                <h3 className="mt-5 text-lg font-semibold text-slate-900 dark:text-slate-100">{feature.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works: animated demo */}
      <section id="how-it-works" className="scroll-mt-20 bg-slate-50 dark:bg-slate-950 py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <SectionHeading
            eyebrow={t('home.how.eyebrow')}
            title={t('home.how.title')}
            subtitle={t('home.how.subtitle')}
          />
          <DemoWalkthrough />
        </div>
      </section>

      {/* Safety */}
      <section id="safety" className="scroll-mt-20 py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col gap-6 rounded-3xl border border-red-100 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-8 md:flex-row md:items-center md:p-10">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-red-600 text-white">
              <Icon name="alert" className="h-7 w-7" />
            </span>
            <div className="flex-1">
              <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">{t('home.safety.title')}</h2>
              <p className="mt-2 leading-relaxed text-slate-700 dark:text-slate-300">{t('home.safety.desc')}</p>
            </div>
            <a href="tel:108" className={`${btn.danger} ${btn.lg} shrink-0`}>
              <Icon name="phone" className="h-5 w-5" />
              {t('home.safety.call')}
            </a>
          </div>
        </div>
      </section>

      {/* What users say (hidden until an admin picks some feedback) */}
      <Testimonials />

      {/* Final call to action (only for visitors) */}
      {!user && (
        <section className="pb-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="relative overflow-hidden rounded-3xl bg-slate-900 px-6 py-14 text-center sm:px-12">
              <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-emerald-500/20 blur-2xl" />
              <h2 className="relative text-3xl font-bold tracking-tight text-white">{t('home.cta.title')}</h2>
              <p className="relative mt-3 text-slate-300">{t('home.cta.subtitle')}</p>
              <Link to="/signup" className={`${btn.primary} ${btn.lg} relative mt-8`}>
                {t('home.cta.button')}
                <Icon name="arrowRight" className="h-5 w-5" />
              </Link>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
