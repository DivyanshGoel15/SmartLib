import { CalendarPlus } from 'lucide-react';
import { useState } from 'react';
import EmptyState from '../../components/feedback/EmptyState';
import ErrorState from '../../components/feedback/ErrorState';
import LoadingState from '../../components/feedback/LoadingState';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import ExamCard from './ExamCard';

/**
 * Displays scheduled examinations with loading, empty, error states,
 * and a confirmation modal before deleting an exam.
 */
export default function ExamList({
  exams = [],
  loading = false,
  error = '',
  deleteError = '',
  deletingId = null,
  hasActiveFilters = false,
  onRetry,
  onDismissDeleteError,
  onDeleteExam,
  onOpenSchedule,
  onResetFilters,
}) {
  const [pendingDelete, setPendingDelete] = useState(null);

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    const exam = pendingDelete;
    try {
      await onDeleteExam?.(exam);
    } finally {
      setPendingDelete(null);
    }
  };

  if (loading && exams.length === 0) {
    return <LoadingState message="Loading examination schedule..." />;
  }

  if (error && exams.length === 0) {
    return (
      <ErrorState
        title="Unable to load examinations"
        message={error}
        onRetry={onRetry}
      />
    );
  }

  return (
    <div className="space-y-4">
      {deleteError && (
        <ErrorState
          title="Could not delete examination"
          message={deleteError}
          retryLabel="Dismiss"
          onRetry={onDismissDeleteError}
        />
      )}

      {error && exams.length > 0 && (
        <ErrorState
          title="Unable to refresh examinations"
          message={error}
          onRetry={onRetry}
        />
      )}

      {!loading && exams.length === 0 ? (
        <EmptyState
          title={
            hasActiveFilters
              ? 'No matching examinations found'
              : 'No examinations scheduled yet'
          }
          description={
            hasActiveFilters
              ? 'Adjust your department, year, or keyword filters to view scheduled exams.'
              : 'Schedule an examination to publish dates and activate study-seat priority.'
          }
          action={
            hasActiveFilters && typeof onResetFilters === 'function' ? (
              <Button variant="outline" size="sm" onClick={onResetFilters}>
                Reset filters
              </Button>
            ) : typeof onOpenSchedule === 'function' ? (
              <Button variant="primary" size="sm" onClick={onOpenSchedule}>
                <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                Schedule Exam
              </Button>
            ) : null
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {exams.map((exam) => {
            const examId = exam._id || exam.id || exam.customId;
            const isDeleting = Boolean(deletingId && deletingId === examId);

            return (
              <ExamCard
                key={examId || `${exam.name}-${exam.startDate}`}
                exam={exam}
                isDeleting={isDeleting}
                disableDelete={Boolean(deletingId)}
                onRequestDelete={(target) => {
                  onDismissDeleteError?.();
                  setPendingDelete(target);
                }}
              />
            );
          })}
        </div>
      )}

      <Modal
        isOpen={Boolean(pendingDelete)}
        onClose={() => {
          if (!deletingId) setPendingDelete(null);
        }}
        title="Delete Examination"
        description="Removing this schedule will also remove its associated exam-priority window."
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
          <div className="space-y-2 text-sm text-[#211f1c]">
            <p>
              Are you sure you want to delete{' '}
              <span className="font-semibold">{pendingDelete.name}</span>?
            </p>
            <p className="text-xs text-[#746b61]">
              {pendingDelete.department} · {pendingDelete.year || 'All Years'}
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
