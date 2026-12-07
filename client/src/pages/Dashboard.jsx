import Bilingual from '../components/Bilingual';
import useAuth from '../hooks/useAuth';
import { ROLE_LABELS } from '../constants';

// What each role will be able to do here (filled in on later days)
const NEXT_STEP = {
  patient: { en: 'Soon you can find verified doctors and labs near you.', hi: 'जल्द ही आप पास के वेरिफाइड डॉक्टर और लैब खोज पाएंगे।' },
  doctor: { en: 'Next: apply for verification so patients can find you.', hi: 'अगला कदम: वेरिफिकेशन के लिए आवेदन करें।' },
  lab: { en: 'Next: apply for verification and add your test prices.', hi: 'अगला कदम: वेरिफिकेशन के लिए आवेदन करें और टेस्ट के दाम जोड़ें।' },
  admin: { en: 'The verification dashboard is coming next.', hi: 'वेरिफिकेशन डैशबोर्ड जल्द आ रहा है।' },
};

export default function Dashboard() {
  const { user, logout } = useAuth();
  const role = ROLE_LABELS[user.role] || ROLE_LABELS.patient;
  const next = NEXT_STEP[user.role] || NEXT_STEP.patient;

  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-2xl bg-white p-5 shadow-sm">
        <p className="text-slate-500">Namaste / नमस्ते,</p>
        <h1 className="text-2xl font-bold">{user.name}</h1>
        <span className="mt-2 inline-block rounded-full bg-emerald-100 px-3 py-1 text-sm font-semibold text-emerald-800">
          {role.en} · <span lang="hi">{role.hi}</span>
        </span>
      </section>

      <section className="rounded-2xl bg-white p-5 text-lg shadow-sm">
        <Bilingual en={next.en} hi={next.hi} className="gap-1" />
      </section>

      <button
        type="button"
        onClick={logout}
        className="min-h-14 rounded-2xl border-2 border-slate-300 bg-white text-lg font-semibold text-slate-700"
      >
        Logout / लॉग आउट
      </button>
    </div>
  );
}
