import { Loader2 } from 'lucide-react';

/**
 * Reusable Spinner component.
 *
 * @param {Object} props
 * @param {'sm'|'md'|'lg'} [props.size='md']
 * @param {string} [props.className='']
 */
export default function Spinner({ size = 'md', className = '' }) {
  const sizes = {
    sm: 'h-4 w-4',
    md: 'h-6 w-6',
    lg: 'h-8 w-8',
  };

  return (
    <Loader2
      className={`animate-spin text-[#5a4636] ${sizes[size] || sizes.md} ${className}`}
      aria-hidden="true"
    />
  );
}
