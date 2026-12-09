import { Calendar, Clock, MapPin, Trash2, User } from 'lucide-react';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import { formatDate, parseDate } from '../../utils/formatters';

export function getExamStatusMeta(exam) {
  const start = parseDate(exam?.startDate);
  const end = parseDate(exam?.endDate || exam?.startDate);
  if (!start || !end) {
    return { label: 'Scheduled', variant: 'neutral' };
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const startDay = new Date(start);
  startDay.setHours(0, 0, 0, 0);
  const endDay = new Date(end);
  endDay.setHours(23, 59, 59, 999);

  if (today >= startDay && today <= endDay) {
    return { label: 'Active', variant: 'warning' };
  }
  if (today < startDay) {
    return { label: 'Upcoming', variant: 'info' };
  }
  return { label: 'Finished', variant: 'neutral' };
}

/**
 * Displays a single scheduled examination and its Delete action.
 */
export default function ExamCard({
  exam,
  isDeleting = false,
  disableDelete = false,
  onRequestDelete,
}) {
  const status = getExamStatusMeta(exam);
  const facultyLabel = exam?.facultyName || exam?.createdByFaculty || '—';
  const startLabel = formatDate(exam?.startDate);
  const endLabel = formatDate(exam?.endDate || exam?.startDate);
  const dateRange =
    startLabel === endLabel ? startLabel : `${startLabel} — ${endLabel}`;

  return (
    <Card className="flex h-full flex-col justify-between">
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="info">{exam?.department || '—'}</Badge>
              <Badge variant="neutral">{exam?.year || 'All Years'}</Badge>
              <Badge variant={status.variant}>{status.label}</Badge>
            </div>
            <h3 className="font-['Playfair_Display',Georgia,serif] text-xl text-[#211f1c]">
              {exam?.name || 'Untitled Examination'}
            </h3>
          </div>
        </div>

        <dl className="space-y-2 border-t border-[rgba(23,22,20,0.1)] pt-3 text-xs text-[#5a4636]">
          <div className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-[#8c7763]" aria-hidden="true" />
            <dt className="sr-only">Date range</dt>
            <dd className="font-medium text-[#211f1c]">{dateRange}</dd>
          </div>

          <div className="flex items-center gap-2">
            <Clock className="h-3.5 w-3.5 shrink-0 text-[#8c7763]" aria-hidden="true" />
            <dt className="sr-only">Time</dt>
            <dd>{exam?.time || 'Time not specified'}</dd>
          </div>

          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#8c7763]" aria-hidden="true" />
            <dt className="sr-only">Venue</dt>
            <dd>{exam?.venue || 'Venue not specified'}</dd>
          </div>

          <div className="flex items-center gap-2">
            <User className="h-3.5 w-3.5 shrink-0 text-[#8c7763]" aria-hidden="true" />
            <dt className="sr-only">Faculty</dt>
            <dd>{facultyLabel}</dd>
          </div>
        </dl>
      </div>

      <div className="mt-5 flex justify-end border-t border-[rgba(23,22,20,0.1)] pt-3">
        <Button
          type="button"
          variant="danger"
          size="sm"
          loading={isDeleting}
          disabled={disableDelete}
          onClick={() => onRequestDelete?.(exam)}
        >
          {!isDeleting && <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
          {isDeleting ? 'Deleting...' : 'Delete'}
        </Button>
      </div>
    </Card>
  );
}
