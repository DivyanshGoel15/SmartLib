import { Loader2 } from 'lucide-react';

const VARIANT_CLASSES = {
  primary:
    'bg-[#171614] text-[#f3efe7] hover:bg-[#5a4636] border border-transparent focus-visible:ring-[#b59a68]',
  cream:
    'bg-[#f3efe7] text-[#171614] hover:bg-[#b59a68] border border-transparent focus-visible:ring-[#b59a68]',
  secondary:
    'bg-[#5a4636] text-[#f3efe7] hover:bg-[#171614] border border-transparent focus-visible:ring-[#b59a68]',
  outline:
    'bg-[#faf8f3] text-[#211f1c] border border-[rgba(23,22,20,0.2)] hover:border-[#5a4636] hover:bg-[#f3efe7] focus-visible:ring-[#b59a68]',
  ghost:
    'bg-transparent text-[#211f1c] hover:bg-[rgba(90,70,54,0.08)] border border-transparent focus-visible:ring-[#b59a68]',
  danger:
    'bg-[#9a514b] text-[#fffdf9] hover:bg-[#7c342c] border border-transparent focus-visible:ring-[#9a514b]',
};

const SIZE_CLASSES = {
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-4 py-2 text-sm',
  lg: 'px-5 py-2.5 text-base',
};

/**
 * Reusable Button component.
 *
 * @param {Object} props
 * @param {'primary'|'secondary'|'outline'|'ghost'|'danger'} [props.variant='primary']
 * @param {'sm'|'md'|'lg'} [props.size='md']
 * @param {boolean} [props.loading=false]
 * @param {boolean} [props.disabled=false]
 * @param {'button'|'submit'|'reset'} [props.type='button']
 * @param {string} [props.className='']
 * @param {React.ReactNode} props.children
 */
export default function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  type = 'button',
  className = '',
  children,
  ...rest
}) {
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary
      } ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`}
      {...rest}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}
