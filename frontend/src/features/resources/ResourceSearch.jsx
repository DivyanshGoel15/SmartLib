export default function ResourceSearch({
  value = '',
  onChange,
  placeholder = 'Search by resource name, department, or ID...',
  ariaLabel = 'Search resources'
}) {
  return (
    <div className="resources-search-box">
      <input
        type="search"
        aria-label={ariaLabel}
        placeholder={placeholder}
        value={value}
        onChange={event => onChange(event.target.value)}
      />
      {value && (
        <button
          type="button"
          className="resources-search-clear"
          onClick={() => onChange('')}
          aria-label="Clear search"
        >
          ×
        </button>
      )}
    </div>
  );
}
