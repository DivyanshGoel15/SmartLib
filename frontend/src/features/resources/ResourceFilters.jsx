import { ALLOWED_RESOURCE_TYPES } from '../../api/resourcesApi';

const TYPE_OPTIONS = ['All', ...ALLOWED_RESOURCE_TYPES];

export default function ResourceFilters({
  search,
  onSearchChange,
  selectedType,
  onTypeChange,
  selectedDepartment,
  onDepartmentChange,
  departments = [],
  onReset = null
}) {
  const hasActiveFilter =
    Boolean(search.trim()) ||
    selectedType !== 'All' ||
    selectedDepartment !== 'All';

  return (
    <section className="resources-controls" aria-label="Resource filters">
      <div className="resources-search-box">
        <input
          type="search"
          aria-label="Search resources"
          placeholder="Search by resource name, department, or ID..."
          value={search}
          onChange={event => onSearchChange(event.target.value)}
        />
      </div>

      <div className="resources-dept-wrap">
        <select
          className="resources-dept-select"
          aria-label="Filter by department"
          value={selectedDepartment}
          onChange={event => onDepartmentChange(event.target.value)}
        >
          <option value="All">All Departments</option>
          {departments.map(dept => (
            <option key={dept} value={dept}>
              {dept}
            </option>
          ))}
        </select>
      </div>

      <div className="filter-buttons" role="group" aria-label="Filter by resource type">
        {TYPE_OPTIONS.map(typeOption => (
          <button
            key={typeOption}
            type="button"
            className={`filter-btn ${selectedType === typeOption ? 'active' : ''}`}
            onClick={() => onTypeChange(typeOption)}
          >
            {typeOption === 'Book' ? 'Books' : typeOption}
          </button>
        ))}
      </div>

      {hasActiveFilter && typeof onReset === 'function' && (
        <button type="button" className="btn-secondary" onClick={onReset}>
          Reset
        </button>
      )}
    </section>
  );
}
