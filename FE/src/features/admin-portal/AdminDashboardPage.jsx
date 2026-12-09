import {
  Armchair,
  ArrowRight,
  BookMarked,
  CalendarClock,
  FolderCog,
  GraduationCap,
} from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Badge from '../../components/ui/Badge';
import Card from '../../components/ui/Card';
import StudentDirectory from './StudentDirectory';

const ADMIN_MODULES = [
  {
    to: '/manage-resources',
    title: 'Manage Resources',
    description: 'Add, update, and remove books, equipment, journals, and digital inventory.',
    icon: FolderCog,
  },
  {
    to: '/resources',
    title: 'Resources Catalog',
    description: 'Browse library resources and real-time availability across departments.',
    icon: BookMarked,
  },
  {
    to: '/reservations',
    title: 'Reservations',
    description: 'Monitor active student and faculty borrowings and process returns.',
    icon: CalendarClock,
  },
  {
    to: '/seats',
    title: 'Study Seats',
    description: 'Inspect seat occupancy across reading zones and release occupied seats.',
    icon: Armchair,
  },
  {
    to: '/faculty',
    title: 'Exam Schedules',
    description: 'Coordinate departmental examination calendars used for priority queueing.',
    icon: GraduationCap,
  },
];

/**
 * Admin Dashboard feature component.
 * Displays strictly derived student directory metrics, quick links to library
 * management modules, and the full StudentDirectory workflow.
 */
export default function AdminDashboardPage({ addModalSignal = 0 }) {
  const [directorySnapshot, setDirectorySnapshot] = useState({
    students: [],
    totalRegisteredCount: null,
    loading: true,
    hasActiveFilters: false,
    error: '',
  });

  const handleDirectoryChange = useCallback((snapshot) => {
    setDirectorySnapshot(snapshot);
  }, []);

  const derivedStats = useMemo(() => {
    const { students, totalRegisteredCount, loading, hasActiveFilters, error } =
      directorySnapshot;

    const hasLoaded = !loading || students.length > 0;
    const uniqueDepartments = new Set(
      students.map((student) => student.department).filter(Boolean)
    ).size;

    return {
      totalRegistered:
        totalRegisteredCount !== null
          ? String(totalRegisteredCount)
          : loading
            ? '—'
            : error
              ? '—'
              : String(students.length),
      matchingCount:
        !hasLoaded && error
          ? '—'
          : loading && students.length === 0
            ? '—'
            : String(students.length),
      departmentsCount:
        !hasLoaded && error
          ? '—'
          : loading && students.length === 0
            ? '—'
            : String(uniqueDepartments),
      filterLabel: hasActiveFilters ? 'Filtered view' : 'All records',
    };
  }, [directorySnapshot]);

  return (
    <div className="space-y-6">
      {/* Derived Student Metrics (no fabricated numbers) */}
      <section
        aria-label="Student directory metrics"
        className="grid gap-4 sm:grid-cols-3"
      >
        <Card>
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#5a4636]">
              Registered Students
            </p>
            <Badge variant="neutral">Directory</Badge>
          </div>
          <p className="mt-2 font-['Playfair_Display',Georgia,serif] text-3xl text-[#211f1c]">
            {derivedStats.totalRegistered}
          </p>
          <p className="mt-1 text-xs text-[#746b61]">
            Total student accounts in SmartLib
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#5a4636]">
              Matching Records
            </p>
            <Badge variant={directorySnapshot.hasActiveFilters ? 'info' : 'neutral'}>
              {derivedStats.filterLabel}
            </Badge>
          </div>
          <p className="mt-2 font-['Playfair_Display',Georgia,serif] text-3xl text-[#211f1c]">
            {derivedStats.matchingCount}
          </p>
          <p className="mt-1 text-xs text-[#746b61]">
            Students matching active search & department filter
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#5a4636]">
              Departments Shown
            </p>
            <Badge variant="success">Live</Badge>
          </div>
          <p className="mt-2 font-['Playfair_Display',Georgia,serif] text-3xl text-[#211f1c]">
            {derivedStats.departmentsCount}
          </p>
          <p className="mt-1 text-xs text-[#746b61]">
            Distinct departments represented in current results
          </p>
        </Card>
      </section>

      {/* Student Management Directory */}
      <StudentDirectory
        addModalSignal={addModalSignal}
        onDirectoryChange={handleDirectoryChange}
      />

      {/* Library Resource & Management Module Links */}
      <section aria-label="Library management modules">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#5a4636]">
              Administration Modules
            </p>
            <h2 className="font-['Playfair_Display',Georgia,serif] text-xl text-[#211f1c]">
              Resource & Portal Navigation
            </h2>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ADMIN_MODULES.map((mod) => {
            const Icon = mod.icon;
            return (
              <Link key={mod.to} to={mod.to} className="group block">
                <Card className="h-full transition-colors group-hover:border-[#5a4636]">
                  <div className="flex items-start justify-between gap-3">
                    <div className="rounded-lg bg-[#f3efe7] p-2.5 text-[#5a4636]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <ArrowRight
                      className="h-4 w-4 text-[#746b61] transition-transform group-hover:translate-x-0.5 group-hover:text-[#5a4636]"
                      aria-hidden="true"
                    />
                  </div>
                  <h3 className="mt-4 text-sm font-semibold text-[#211f1c]">
                    {mod.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#746b61]">
                    {mod.description}
                  </p>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
