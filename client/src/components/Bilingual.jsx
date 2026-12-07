// Shows an English label with its Hindi version underneath.
// Used on key screens so people who read only one of the two can still follow.
export default function Bilingual({ en, hi, className = '', hiClassName = '' }) {
  return (
    <span className={`flex flex-col leading-tight ${className}`}>
      <span>{en}</span>
      <span lang="hi" className={`text-[0.85em] font-normal opacity-80 ${hiClassName}`}>
        {hi}
      </span>
    </span>
  );
}
