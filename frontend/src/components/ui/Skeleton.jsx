/**
 * Reusable Skeleton placeholder for loading states.
 *
 * @param {Object} props
 * @param {number} [props.lines=3]
 * @param {string} [props.className='']
 */
export default function Skeleton({ lines = 3, className = '' }) {
  return (
    <div className={`space-y-3 ${className}`} aria-hidden="true">
      {Array.from({ length: lines }).map((_, idx) => (
        <div
          key={idx}
          className={`h-4 animate-pulse rounded bg-slate-200 ${
            idx === lines - 1 ? 'w-2/3' : 'w-full'
          }`}
        />
      ))}
    </div>
  );
}
