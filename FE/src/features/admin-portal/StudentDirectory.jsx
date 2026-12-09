import { RefreshCw, UserPlus, Users } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { deleteStudent, getStudents } from '../../api/usersApi';
import ErrorState from '../../components/feedback/ErrorState';
import { toast } from '../../components/feedback/Toast';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Modal from '../../components/ui/Modal';
import { ACADEMIC_DEPARTMENTS } from '../../constants/library';
import AddStudentModal from './AddStudentModal';
import StudentSearch from './StudentSearch';
import StudentTable from './StudentTable';

/**
 * Self-contained student management directory.
 * Handles Bearer JWT-authenticated fetching, debounced search, department filtering,
 * student creation, and safe deletion (preserving UI state and displaying backend
 * reservation blocks in a clear alert banner).
 */
export default function StudentDirectory({
  addModalSignal = 0,
  onDirectoryChange,
}) {
  const [students, setStudents] = useState([]);
  const [totalRegisteredCount, setTotalRegisteredCount] = useState(null);
  const [knownDepartments, setKnownDepartments] = useState(ACADEMIC_DEPARTMENTS);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [department, setDepartment] = useState('');

  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [deleteError, setDeleteError] = useState('');

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState(null);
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

  const fetchStudents = useCallback(
    async ({ dept = department, term = debouncedSearch } = {}) => {
      const requestId = ++requestCounterRef.current;
      setLoading(true);
      setFetchError('');

      try {
        const response = await getStudents({ department: dept, search: term });
        if (requestId !== requestCounterRef.current) return;

        const list = Array.isArray(response?.data) ? response.data : [];
        setStudents(list);

        if (!dept && !term) {
          setTotalRegisteredCount(
            typeof response?.count === 'number' ? response.count : list.length
          );
          const mergedDepts = Array.from(
            new Set([
              ...ACADEMIC_DEPARTMENTS,
              ...list.map((s) => s.department).filter(Boolean),
            ])
          );
          setKnownDepartments(mergedDepts);
        }
      } catch (err) {
        if (requestId !== requestCounterRef.current) return;
        setFetchError(err?.message || 'Unable to load student directory.');
      } finally {
        if (requestId === requestCounterRef.current) {
          setLoading(false);
        }
      }
    },
    [department, debouncedSearch]
  );

  useEffect(() => {
    fetchStudents({ dept: department, term: debouncedSearch });
  }, [department, debouncedSearch, fetchStudents]);

  const hasActiveFilters = Boolean(department || debouncedSearch);

  useEffect(() => {
    onDirectoryChange?.({
      students,
      totalRegisteredCount,
      loading,
      hasActiveFilters,
      error: fetchError,
    });
  }, [students, totalRegisteredCount, loading, hasActiveFilters, fetchError, onDirectoryChange]);

  const departments = useMemo(
    () =>
      Array.from(
        new Set([
          ...knownDepartments,
          ...students.map((s) => s.department).filter(Boolean),
        ])
      ),
    [knownDepartments, students]
  );

  const handleResetFilters = () => {
    setSearch('');
    setDebouncedSearch('');
    setDepartment('');
    setDeleteError('');
  };

  const handleStudentCreated = async () => {
    setDeleteError('');
    await fetchStudents({ dept: department, term: debouncedSearch });
    if (hasActiveFilters) {
      try {
        const unfiltered = await getStudents({});
        if (Array.isArray(unfiltered?.data)) {
          setTotalRegisteredCount(unfiltered.data.length);
        }
      } catch {
        // Keep existing total count if background refresh fails
      }
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    const id = pendingDelete._id || pendingDelete.id || pendingDelete.studentId;
    if (!id) return;

    const label = pendingDelete.name || pendingDelete.studentId || 'student';
    setDeleteError('');
    setDeletingId(id);

    try {
      await deleteStudent(id);
      setPendingDelete(null);
      toast.success(`Student "${label}" deleted from the directory.`);
      await fetchStudents({ dept: department, term: debouncedSearch });
      if (hasActiveFilters) {
        try {
          const unfiltered = await getStudents({});
          if (Array.isArray(unfiltered?.data)) {
            setTotalRegisteredCount(unfiltered.data.length);
          }
        } catch {
          // Keep existing total count if background refresh fails
        }
      }
    } catch (err) {
      const message =
        err?.message || `Unable to delete "${label}". Please try again.`;
      setPendingDelete(null);
      setDeleteError(message);
      toast.error(message);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <>
      <Card
        header={
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-[#f3efe7] p-2 text-[#5a4636]">
                <Users className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-semibold text-[#211f1c]">
                    Student Directory
                  </h2>
                  <Badge variant="neutral">
                    {loading ? 'Syncing...' : `${students.length} shown`}
                  </Badge>
                </div>
                <p className="text-xs text-[#746b61]">
                  Search by name, email, or student ID and filter across departments.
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
                  fetchStudents({ dept: department, term: debouncedSearch })
                }
              >
                {!loading && <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
                Refresh
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => {
                  setDeleteError('');
                  setIsAddModalOpen(true);
                }}
              >
                <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                Add Student
              </Button>
            </div>
          </div>
        }
      >
        <div className="space-y-5">
          <StudentSearch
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
            departments={departments}
            onReset={handleResetFilters}
          />

          {deleteError && (
            <ErrorState
              title="Student deletion blocked"
              message={deleteError}
              retryLabel="Dismiss"
              onRetry={() => setDeleteError('')}
            />
          )}

          {fetchError && (
            <ErrorState
              title="Unable to load student records"
              message={fetchError}
              onRetry={() =>
                fetchStudents({ dept: department, term: debouncedSearch })
              }
            />
          )}

          <StudentTable
            students={students}
            loading={loading}
            deletingId={deletingId}
            hasActiveFilters={Boolean(department || search.trim())}
            onRequestDelete={(student) => {
              setDeleteError('');
              setPendingDelete(student);
            }}
            onOpenAdd={() => setIsAddModalOpen(true)}
            onClearFilters={handleResetFilters}
          />
        </div>
      </Card>

      <AddStudentModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSuccess={handleStudentCreated}
      />

      <Modal
        isOpen={Boolean(pendingDelete)}
        onClose={() => {
          if (!deletingId) setPendingDelete(null);
        }}
        title="Delete Student Account"
        description="This action permanently removes the student account from SmartLib."
        maxWidth="max-w-md"
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              disabled={Boolean(deletingId)}
              onClick={() => setPendingDelete(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              loading={Boolean(deletingId)}
              onClick={handleConfirmDelete}
            >
              {deletingId ? 'Deleting...' : 'Confirm Delete'}
            </Button>
          </>
        }
      >
        {pendingDelete && (
          <div className="space-y-3 text-sm text-[#211f1c]">
            <p>
              Are you sure you want to delete{' '}
              <span className="font-semibold">{pendingDelete.name}</span> (
              <span className="font-mono text-xs">
                {pendingDelete.studentId || pendingDelete.email}
              </span>
              )?
            </p>
            <p className="rounded border border-[rgba(23,22,20,0.14)] bg-[#faf8f3] p-3 text-xs text-[#746b61]">
              Students with active library reservations cannot be deleted until
              their active reservations are returned or cancelled.
            </p>
          </div>
        )}
      </Modal>
    </>
  );
}
