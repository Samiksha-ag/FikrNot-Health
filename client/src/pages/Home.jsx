import { Link } from 'react-router';
import Bilingual from '../components/Bilingual';
import useAuth from '../hooks/useAuth';

// Big actions that work without the AI chat. They switch on as each day is built.
const ACTIONS = [
  { en: 'Find a verified doctor near me', hi: 'पास का वेरिफाइड डॉक्टर खोजें', icon: '🩺' },
  { en: 'Compare lab test prices', hi: 'लैब टेस्ट के दाम देखें', icon: '🧪' },
];

export default function Home() {
  const { user } = useAuth();

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-2xl bg-white p-5 shadow-sm">
        <h1 className="text-2xl font-bold text-emerald-800">Pakka doctor, paas mein.</h1>
        <p className="mt-2 text-slate-600">
          Every doctor and lab on FikrNot is checked by our team before you see them.
        </p>
        <p lang="hi" className="mt-1 text-slate-600">
          हर डॉक्टर और लैब की जाँच हमारी टीम करती है।
        </p>
      </section>

      <section className="flex flex-col gap-3">
        {ACTIONS.map((action) => (
          <button
            key={action.en}
            type="button"
            disabled
            className="flex min-h-16 items-center gap-4 rounded-2xl border-2 border-slate-200 bg-white px-4 text-left text-lg font-semibold text-slate-400"
          >
            <span className="text-3xl" aria-hidden="true">
              {action.icon}
            </span>
            <Bilingual en={action.en} hi={action.hi} />
            <span className="ml-auto rounded-full bg-slate-100 px-2 py-1 text-xs font-medium">
              Soon
            </span>
          </button>
        ))}
      </section>

      {!user && (
        <section className="flex flex-col gap-3">
          <Link
            to="/signup"
            className="flex min-h-14 items-center justify-center rounded-2xl bg-emerald-700 px-4 text-lg font-semibold text-white"
          >
            <Bilingual en="Create account" hi="नया अकाउंट बनाएं" className="items-center" />
          </Link>
          <Link
            to="/login"
            className="flex min-h-14 items-center justify-center rounded-2xl border-2 border-emerald-700 px-4 text-lg font-semibold text-emerald-800"
          >
            <Bilingual en="I already have an account" hi="मेरा अकाउंट है" className="items-center" />
          </Link>
        </section>
      )}
    </div>
  );
}
