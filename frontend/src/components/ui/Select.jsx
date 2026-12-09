import { useId } from 'react';

/**
 * Reusable Select component.
 *
 * @param {Object} props
 * @param {string} [props.label]
 * @param {Array<string | { value: string, label: string }>} [props.options=[]]
 * @param {string} [props.placeholder]
 * @param {string} [props.error]
 * @param {boolean} [props.disabled=false]
 * @param {boolean} [props.required=false]
 * @param {string} [props.id]
 * @param {string} [props.className='']
 */
export default function Select({
  label,
  options = [],
  placeholder,
  error,
  disabled = false,
  required = false,
  id,
  className = '',
  ...rest
}) {
  const generatedId = useId();
  const selectId = id || generatedId;
  const errorId = `${selectId}-error`;

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label
          htmlFor={selectId}
          className="block text-sm font-medium text-slate-700"
        >
          {label}
          {required && <span className="ml-1 text-red-600">*</span>}
        </label>
      )}
      <select
        id={selectId}
        disabled={disabled}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className={`w-full rounded border bg-[#fffdf9] px-3 py-2 text-sm text-[#211f1c] focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-[#f3efe7] disabled:text-[#746b61] ${
          error
            ? 'border-[#9a514b] focus:border-[#9a514b] focus:ring-[rgba(154,81,75,0.15)]'
            : 'border-[rgba(23,22,20,0.16)] focus:border-[#8c7763] focus:ring-[rgba(90,70,54,0.12)]'
        } ${className}`}
        {...rest}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((opt) => {
          const value = typeof opt === 'string' ? opt : opt.value;
          const optLabel = typeof opt === 'string' ? opt : opt.label;
          return (
            <option key={value} value={value}>
              {optLabel}
            </option>
          );
        })}
      </select>
      {error && (
        <p id={errorId} className="text-xs text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
