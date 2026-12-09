import { CalendarDays, CalendarPlus, RefreshCw, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { deleteExam, getExams } from '../../api/examsApi';
import { toast } from '../../components/feedback/Toast';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import { ACADEMIC_DEPARTMENTS } from '../../constants/library';
import useAuth from '../../hooks/useAuth';
import AddExamModal from './AddExamModal';
import { getExamStatusMeta } from './ExamCard';
import ExamFilters from './ExamFilters';
import ExamList from './ExamList';

/**
 * Faculty Portal feature component.
 * Displays strictly derived examination metrics, department/year/search filters,
 * the examination schedule grid, and the Schedule Examination modal workflow.
 */
export default function FacultyPortalPage({ addModalSignal = 0 }) {
  const { user, role } = useAuth();
  const isFacultyUser = String(role || '').toLowerCase() === 'faculty';

  const [exams, setExams] = useState([]);
  const [knownDepartments, setKnownDepartments] = useState(() =>
    user?.department && !ACADEMIC_DEPARTMENTS.includes(user.department)
      ? [...ACADEMIC_DEPARTMENTS, user.department]
      : ACADEMIC_DEPARTMENTS
  );

  const [department, setDepartment] = useState(() =>
    isFacultyUser && user?.department ? user.department : ''
  );
  const [year, setYear] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [deleteError, setDeleteError] = useState('');

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const requestCounterRef = useRef(0);
  const lastSignalRef = useRef(addModalSignal);

  useEffect(() => {
    if (addModalSignal > lastSignalRef.current) {
      lastSignalRef.current = addModalSignal;
      setDeleteError('');
      setIsAddModalOpen(true);
    }
  }, [addModalSignal]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 250);

    return () => clearTimeout(timer);
  }, [search]);

  const fetchExams = useCallback(
    async ({ dept = department, yr = year, term = debouncedSearch, signal } = {}) => {
      const requestId = ++requestCounterRef.current;
      setLoading(true);
      setFetchError('');

      try {
        const response = await getExams({
          department: dept,
          year: yr,
          search: term,
          signal,
        });
        if (requestId !== requestCounterRef.current) return;

        const list = Array.isArray(response?.data) ? response.data : [];
        setExams(list);

        const discoveredDepts = list.map((exam) => exam.department).filter(Boolean);
        if (discoveredDepts.length > 0) {
          setKnownDepartments((prev) =>
            Array.from(new Set([...prev, ...discoveredDepts]))
          );
        }
      } catch (err) {
        if (err?.name === 'AbortError' || err?.name === 'CanceledError') return;
        if (requestId !== requestCounterRef.current) return;
        setFetchError(err?.message || 'Unable to load examination schedules.');
      } finally {
        if (requestId === requestCounterRef.current) {
          setLoading(false);
        }
      }
    },
    [department, year, debouncedSearch]
  );

  useEffect(() => {
    const controller = new AbortController();
    fetchExams({
      dept: department,
      yr: year,
      term: debouncedSearch,
      signal: controller.signal,
    });
    return () => controller.abort();
  }, [department, year, debouncedSearch, fetchExams]);

  const hasActiveFilters = Boolean(department || year || debouncedSearch);

  const departments = useMemo(
    () =>
      Array.from(
        new Set([
          ...knownDepartments,
          ...(user?.department ? [user.department] : []),
          ...exams.map((exam) => exam.department).filter(Boolean),
        ])
      ),
    [knownDepartments, user?.department, exams]
  );

  const derivedStats = useMemo(() => {
    const hasLoaded = !loading || exams.length > 0;
    if ((!hasLoaded && fetchError) || (loading && exams.length === 0)) {
      return {
        activeCount: '—',
        upcomingCount: '—',
        totalCount: '—',
      };
    }

    let active = 0;
    let upcoming = 0;
    for (const exam of exams) {
      const status = getExamStatusMeta(exam).label;
      if (status === 'Active') active += 1;
      else if (status === 'Upcoming') upcoming += 1;
    }

    return {
      activeCount: String(active),
      upcomingCount: String(upcoming),
      totalCount: String(exams.length),
    };
  }, [exams, loading, fetchError]);

  const handleResetFilters = () => {
    setSearch('');
    setDebouncedSearch('');
    setDepartment('');
    setYear('');
    setDeleteError('');
  };

  const handleOpenAddModal = () => {
    setDeleteError('');
    setIsAddModalOpen(true);
  };

  const handleExamScheduled = async () => {
    setDeleteError('');
    await fetchExams({ dept: department, yr: year, term: debouncedSearch });
  };

  const handleDeleteExam = async (exam) => {
    const id = exam?._id || exam?.id || exam?.customId;
    if (!id) return;

    const label = exam?.name || 'examination';
    setDeleteError('');
    setDeletingId(id);

    try {
      await deleteExam(id);
      toast.success(`Examination "${label}" deleted.`);
      await fetchExams({ dept: department, yr: year, term: debouncedSearch });
    } catch (err) {
      const message =
        err?.message || `Unable to delete "${label}". Please try again.`;
      setDeleteError(message);
      toast.error(message);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Derived Exam Metrics */}
      <section
        aria-label="Examination schedule metrics"
        className="grid gap-4 sm:grid-cols-3"
      >
        <Card>
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#5a4636]">
              Active Exams
            </p>
            <Badge variant="warning">Today</Badge>
          </div>
          <p className="mt-2 font-['Playfair_Display',Georgia,serif] text-3xl text-[#211f1c]">
            {derivedStats.activeCount}
          </p>
          <p className="mt-1 text-xs text-[#746b61]">
            Examinations currently in progress
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#5a4636]">
              Upcoming Exams
            </p>
            <Badge variant="info">Scheduled</Badge>
          </div>
          <p className="mt-2 font-['Playfair_Display',Georgia,serif] text-3xl text-[#211f1c]">
            {derivedStats.upcomingCount}
          </p>
          <p className="mt-1 text-xs text-[#746b61]">
            Scheduled ahead in current view
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#5a4636]">
              Total Scheduled
            </p>
            <Badge variant={hasActiveFilters ? 'info' : 'neutral'}>
              {hasActiveFilters ? 'Filtered view' : 'All records'}
            </Badge>
          </div>
          <p className="mt-2 font-['Playfair_Display',Georgia,serif] text-3xl text-[#211f1c]">
            {derivedStats.totalCount}
          </p>
          <p className="mt-1 text-xs text-[#746b61]">
            {hasActiveFilters
              ? 'Matching active department, year & search'
              : 'All recorded examinations'}
          </p>
        </Card>
      </section>

      {/* Examination Schedule Directory */}
      <Card
        header={
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-[#f3efe7] p-2 text-[#5a4636]">
                <CalendarDays className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-semibold text-[#211f1c]">
                    Examination Schedule
                  </h2>
                  <Badge variant="neutral">
                    {loading ? 'Syncing...' : `${exams.length} shown`}
                  </Badge>
                </div>
                <p className="text-xs text-[#746b61]">
                  Filter by department, academic year, or keyword and manage scheduled exams.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                loading={loading}
                onClick={() =>
                  fetchExams({
                    dept: department,
                    yr: year,
                    term: debouncedSearch,
                  })
                }
              >
                {!loading && <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
                Refresh
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={handleOpenAddModal}
              >
                <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                Schedule Exam
              </Button>
            </div>
          </div>
        }
      >
        <div className="space-y-5">
          <ExamFilters
            search={search}
            onSearchChange={(val) => {
              setSearch(val);
              if (deleteError) setDeleteError('');
            }}
            department={department}
            onDepartmentChange={(val) => {
              setDepartment(val);
              if (deleteError) setDeleteError('');
            }}
            year={year}
            onYearChange={(val) => {
              setYear(val);
              if (deleteError) setDeleteError('');
            }}
            departments={departments}
            onReset={handleResetFilters}
          />

          <ExamList
            exams={exams}
            loading={loading}
            error={fetchError}
            deleteError={deleteError}
            deletingId={deletingId}
            hasActiveFilters={Boolean(department || year || search.trim())}
            onRetry={() =>
              fetchExams({
                dept: department,
                yr: year,
                term: debouncedSearch,
              })
            }
            onDismissDeleteError={() => setDeleteError('')}
            onDeleteExam={handleDeleteExam}
            onOpenSchedule={handleOpenAddModal}
            onResetFilters={handleResetFilters}
          />
        </div>
      </Card>

      {/* Study-Seat Priority Notice */}
      <Card>
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-[#f3efe7] p-2 text-[#5a4636]">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#5a4636]">
              SmartLib / Exam Priority
            </p>
            <p className="mt-1 text-sm text-[#746b61]">
              Active and upcoming examination dates automatically boost study-seat
              waiting queue priority for eligible students in the matching
              department and academic year.
            </p>
          </div>
        </div>
      </Card>

      <AddExamModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSuccess={handleExamScheduled}
      />
    </div>
  );
}
