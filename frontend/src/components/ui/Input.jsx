import { useId } from 'react';

/**
 * Reusable Input component with label, validation error, and accessible attributes.
 *
 * @param {Object} props
 * @param {string} [props.label]
 * @param {string} [props.placeholder]
 * @param {string} [props.error]
 * @param {boolean} [props.disabled=false]
 * @param {boolean} [props.required=false]
 * @param {string} [props.type='text']
 * @param {string} [props.id]
 * @param {string} [props.className='']
 */
export default function Input({
  label,
  placeholder,
  error,
  disabled = false,
  required = false,
  type = 'text',
  id,
  className = '',
  ...rest
}) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const errorId = `${inputId}-error`;

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-sm font-medium text-slate-700"
        >
          {label}
          {required && <span className="ml-1 text-red-600">*</span>}
        </label>
      )}
      <input
        id={inputId}
        type={type}
        placeholder={placeholder}
        disabled={disabled}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className={`w-full rounded border bg-[#fffdf9] px-3 py-2 text-sm text-[#211f1c] placeholder:text-[#746b61] focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-[#f3efe7] disabled:text-[#746b61] ${
          error
            ? 'border-[#9a514b] focus:border-[#9a514b] focus:ring-[rgba(154,81,75,0.15)]'
            : 'border-[rgba(23,22,20,0.16)] focus:border-[#8c7763] focus:ring-[rgba(90,70,54,0.12)]'
        } ${className}`}
        {...rest}
      />
      {error && (
        <p id={errorId} className="text-xs text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
