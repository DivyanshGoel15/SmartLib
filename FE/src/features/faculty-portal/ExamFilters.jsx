import { RotateCcw, Search } from 'lucide-react';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import { ACADEMIC_DEPARTMENTS, EXAM_YEARS } from '../../constants/library';

/**
 * Department, academic year, and keyword search filters for the faculty exam schedule.
 */
export default function ExamFilters({
  search = '',
  onSearchChange,
  department = '',
  onDepartmentChange,
  year = '',
  onYearChange,
  departments = ACADEMIC_DEPARTMENTS,
  onReset,
}) {
  const hasFilters = Boolean(search.trim() || department || year);

  return (
    <div className="grid gap-3 md:grid-cols-12 md:items-end">
      <div className="relative md:col-span-5">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#746b61]"
          aria-hidden="true"
        />
        <Input
          type="search"
          aria-label="Search examinations"
          placeholder="Search exam, venue, faculty, or department..."
          value={search}
          onChange={(e) => onSearchChange?.(e.target.value)}
          className="pl-9"
        />
      </div>

      <div className="md:col-span-3">
        <Select
          aria-label="Filter examinations by department"
          placeholder="All departments"
          options={departments}
          value={department}
          onChange={(e) => onDepartmentChange?.(e.target.value)}
        />
      </div>

      <div className="md:col-span-3">
        <Select
          aria-label="Filter examinations by academic year"
          placeholder="All academic years"
          options={EXAM_YEARS}
          value={year}
          onChange={(e) => onYearChange?.(e.target.value)}
        />
      </div>

      <div className="md:col-span-1">
        {hasFilters && typeof onReset === 'function' && (
          <Button
            type="button"
            variant="outline"
            size="md"
            onClick={onReset}
            className="w-full"
            title="Reset filters"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="md:sr-only">Reset</span>
          </Button>
        )}
      </div>
    </div>
  );
}
