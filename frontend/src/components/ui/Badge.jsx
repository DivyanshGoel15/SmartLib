const VARIANT_CLASSES = {
  success: 'bg-[#e8ece4] text-[#506047] border-[#d3dccb]',
  warning: 'bg-[#eee4d7] text-[#76583d] border-[#dfd0bc]',
  danger: 'bg-[#f6e7e4] text-[#7c342c] border-[#e6c7c1]',
  neutral: 'bg-[#f3efe7] text-[#5a4636] border-[rgba(23,22,20,0.14)]',
  info: 'bg-[rgba(181,154,104,0.16)] text-[#5a4636] border-[rgba(181,154,104,0.4)]',
};

/**
 * Reusable status Badge component.
 *
 * @param {Object} props
 * @param {'success'|'warning'|'danger'|'neutral'|'info'} [props.variant='neutral']
 * @param {string} [props.className='']
 * @param {React.ReactNode} props.children
 */
export default function Badge({
  variant = 'neutral',
  className = '',
  children,
}) {
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.neutral
      } ${className}`}
    >
      {children}
    </span>
  );
}
