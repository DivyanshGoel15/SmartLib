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
      className={`rounded border border-[rgba(23,22,20,0.14)] bg-[#faf8f3] ${className}`}
    >
      {header && (
        <div className="border-b border-[rgba(23,22,20,0.14)] px-6 py-4">{header}</div>
      )}
      <div className={padded ? 'p-6' : ''}>{children}</div>
      {footer && (
        <div className="border-t border-[rgba(23,22,20,0.14)] bg-[#f3efe7] px-6 py-3.5">
          {footer}
        </div>
      )}
    </div>
  );
}
