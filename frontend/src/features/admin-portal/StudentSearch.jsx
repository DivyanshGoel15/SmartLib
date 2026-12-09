import { RotateCcw, Search } from 'lucide-react';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import { ACADEMIC_DEPARTMENTS } from '../../constants/library';

/**
 * Search and department filter bar for the admin student directory.
 *
 * @param {Object} props
 * @param {string} props.search
 * @param {(value: string) => void} props.onSearchChange
 * @param {string} props.department
 * @param {(value: string) => void} props.onDepartmentChange
 * @param {string[]} [props.departments]
 * @param {() => void} [props.onReset]
 */
export default function StudentSearch({
  search = '',
  onSearchChange,
  department = '',
  onDepartmentChange,
  departments = ACADEMIC_DEPARTMENTS,
  onReset,
}) {
  const hasFilters = Boolean(search.trim() || department);

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <div className="relative flex-1">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#746b61]"
          aria-hidden="true"
        />
        <Input
          type="search"
          aria-label="Search students by name, email, or student ID"
          placeholder="Search by name, email, or student ID..."
          value={search}
          onChange={(e) => onSearchChange?.(e.target.value)}
          className="pl-9"
        />
      </div>

      <div className="w-full sm:w-52">
        <Select
          aria-label="Filter students by department"
          placeholder="All departments"
          options={departments}
          value={department}
          onChange={(e) => onDepartmentChange?.(e.target.value)}
        />
      </div>

      {hasFilters && typeof onReset === 'function' && (
        <Button
          type="button"
          variant="outline"
          size="md"
          onClick={onReset}
          className="shrink-0"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Clear
        </Button>
      )}
    </div>
  );
}
