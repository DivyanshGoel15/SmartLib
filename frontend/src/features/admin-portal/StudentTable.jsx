import { Trash2, UserPlus } from 'lucide-react';
import EmptyState from '../../components/feedback/EmptyState';
import LoadingState from '../../components/feedback/LoadingState';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Table from '../../components/ui/Table';

/**
 * Student directory table built with shared Table, Badge, Button, LoadingState, and EmptyState.
 *
 * @param {Object} props
 * @param {Object[]} [props.students=[]]
 * @param {boolean} [props.loading=false]
 * @param {string|null} [props.deletingId=null]
 * @param {boolean} [props.hasActiveFilters=false]
 * @param {(student: Object) => void} [props.onRequestDelete]
 * @param {() => void} [props.onOpenAdd]
 * @param {() => void} [props.onClearFilters]
 */
export default function StudentTable({
  students = [],
  loading = false,
  deletingId = null,
  hasActiveFilters = false,
  onRequestDelete,
  onOpenAdd,
  onClearFilters,
}) {
  if (loading && students.length === 0) {
    return <LoadingState message="Loading student directory..." />;
  }

  if (!loading && students.length === 0) {
    return (
      <EmptyState
        title={hasActiveFilters ? 'No matching students found' : 'No students registered yet'}
        description={
          hasActiveFilters
            ? 'Try adjusting your search query or department filter.'
            : 'Add a student account to populate the library directory.'
        }
        action={
          hasActiveFilters && typeof onClearFilters === 'function' ? (
            <Button variant="outline" size="sm" onClick={onClearFilters}>
              Reset filters
            </Button>
          ) : typeof onOpenAdd === 'function' ? (
            <Button variant="primary" size="sm" onClick={onOpenAdd}>
              <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Student
            </Button>
          ) : null
        }
      />
    );
  }

  const columns = [
    {
      key: 'studentId',
      header: 'Student ID',
      render: (student) => (
        <Badge variant="neutral" className="font-mono">
          {student.studentId || '—'}
        </Badge>
      ),
    },
    {
      key: 'name',
      header: 'Name',
      render: (student) => (
        <span className="font-medium text-[#211f1c]">
          {student.name || 'Unnamed Student'}
        </span>
      ),
    },
    {
      key: 'email',
      header: 'Email',
      render: (student) => (
        <span className="text-[#746b61]">{student.email || '—'}</span>
      ),
    },
    {
      key: 'department',
      header: 'Department',
      render: (student) => (
        <Badge variant="info">{student.department || '—'}</Badge>
      ),
    },
    {
      key: 'year',
      header: 'Year',
      render: (student) => (
        <span className="text-[#5a4636]">{student.year || '—'}</span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (student) => {
        const targetId = student._id || student.id || student.studentId;
        const isDeleting = Boolean(deletingId && deletingId === targetId);

        return (
          <Button
            variant="danger"
            size="sm"
            loading={isDeleting}
            disabled={Boolean(deletingId)}
            onClick={() => onRequestDelete?.(student)}
            aria-label={`Delete ${student.name || student.studentId || 'student'}`}
          >
            {!isDeleting && <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
            {isDeleting ? 'Deleting...' : 'Delete'}
          </Button>
        );
      },
    },
  ];

  return (
    <Table
      columns={columns}
      data={students}
      loading={false}
      keyField="id"
      emptyMessage="No students found."
    />
  );
}
