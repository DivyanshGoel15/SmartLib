/**
 * Centered PageContainer with consistent max-width and responsive padding.
 *
 * @param {Object} props
 * @param {string} [props.className='']
 * @param {React.ReactNode} props.children
 */
export default function PageContainer({ className = '', children }) {
  return (
    <div className={`mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 ${className}`}>
      {children}
    </div>
  );
}
