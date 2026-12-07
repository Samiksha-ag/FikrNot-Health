// Shared Tailwind class strings so every button looks the same across the app.
// Usage: <button className={`${btn.primary} ${btn.md}`}>Save</button>

const base =
  'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition ' +
  'focus-visible:outline-none focus-visible:ring-4 disabled:cursor-not-allowed disabled:opacity-60';

export const btn = {
  primary: `${base} bg-emerald-600 text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700 focus-visible:ring-emerald-500/30`,
  secondary: `${base} border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 focus-visible:ring-slate-400/30`,
  ghost: `${base} text-slate-700 hover:bg-slate-100 focus-visible:ring-slate-400/30`,
  danger: `${base} bg-red-600 text-white hover:bg-red-700 focus-visible:ring-red-500/30`,
  sm: 'h-10 px-4 text-sm',
  md: 'h-12 px-5 text-base',
  lg: 'h-14 px-6 text-base',
};

export const card = 'rounded-2xl border border-slate-200 bg-white shadow-sm';
