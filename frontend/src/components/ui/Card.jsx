/**
 * Reusable Card container with consistent border, radius, and optional header/footer.
 *
 * @param {Object} props
 * @param {React.ReactNode} [props.header]
 * @param {React.ReactNode} [props.footer]
 * @param {boolean} [props.padded=true]
 * @param {string} [props.className='']
 * @param {React.ReactNode} props.children
 */
export default function Card({
  header,
  footer,
  padded = true,
  className = '',
  children,
}) {
  return (
    <div
      className={`rounded-xl border border-slate-200 bg-white ${className}`}
    >
      {header && (
        <div className="border-b border-slate-200 px-6 py-4">{header}</div>
      )}
      <div className={padded ? 'p-6' : ''}>{children}</div>
      {footer && (
        <div className="border-t border-slate-200 bg-slate-50 px-6 py-3.5 rounded-b-xl">
          {footer}
        </div>
      )}
    </div>
  );
}
