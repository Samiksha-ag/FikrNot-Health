import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import api from '../api/client';
import Icon from './ui/Icon';
import { card } from './ui/styles';
import useLanguage from '../hooks/useLanguage';

// Home page quotes: feedback that the person allowed to be public AND an admin picked.
// Shows nothing at all until there is at least one (no empty box, no error on the home page).
export default function Testimonials() {
  const { t } = useLanguage();
  const [items, setItems] = useState([]);

  useEffect(() => {
    let active = true;
    api
      .get('/feedback/public')
      .then(({ data }) => active && setItems(data.feedback || []))
      .catch(() => {}); // optional section: hide quietly if the API is asleep or down
    return () => {
      active = false;
    };
  }, []);

  if (items.length === 0) return null;

  return (
    <section id="testimonials" className="scroll-mt-20 bg-slate-50 dark:bg-slate-900/50 py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">{t('home.testimonials.eyebrow')}</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-4xl">{t('home.testimonials.title')}</h2>
        </div>

        {/* Centred, so one or two quotes do not sit off to the left */}
        <ul className="mt-12 flex flex-wrap justify-center gap-6">
          {items.map((item) => (
            <li key={item.id} className={`${card} flex w-full flex-col p-6 md:w-[calc(50%-0.75rem)] lg:w-[calc(33.333%-1rem)]`}>
              <div className="flex gap-0.5 text-amber-400" role="img" aria-label={t('home.testimonials.outOf5', { rating: item.rating })}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <Icon
                    key={n}
                    name="star"
                    className={`h-5 w-5 ${n <= item.rating ? 'fill-current' : 'text-slate-200 dark:text-slate-700'}`}
                  />
                ))}
              </div>
              <blockquote className="mt-4 flex-1 leading-relaxed text-slate-700 dark:text-slate-300">“{item.message}”</blockquote>
              <p className="mt-5 text-sm">
                <span className="font-semibold text-slate-900 dark:text-slate-100">{item.name || t('home.testimonials.anonymous')}</span>
                <span className="text-slate-500 dark:text-slate-400"> · {t(`home.testimonials.roles.${item.role}`)}</span>
              </p>
            </li>
          ))}
        </ul>

        <p className="mt-8 text-center">
          <Link to="/feedback" className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 dark:text-emerald-400 hover:underline">
            {t('footer.feedback')}
            <Icon name="arrowRight" className="h-4 w-4" />
          </Link>
        </p>
      </div>
    </section>
  );
}
