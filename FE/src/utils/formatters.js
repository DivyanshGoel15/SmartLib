const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Parses ISO timestamps and YYYY-MM-DD date strings without UTC off-by-one-day drift.
 */
export function parseDate(value) {
  if (!value) return null;
  if (typeof value === 'string' && DATE_ONLY_PATTERN.test(value.trim())) {
    const [year, month, day] = value.trim().split('-').map(Number);
    const localDate = new Date(year, month - 1, day);
    if (
      localDate.getFullYear() !== year ||
      localDate.getMonth() + 1 !== month ||
      localDate.getDate() !== day
    ) {
      return null;
    }
    return localDate;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(value) {
  const date = parseDate(value);
  return date
    ? date.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '—';
}

export function formatTime(value) {
  const date = parseDate(value);
  return date ? date.toLocaleTimeString() : '—';
}

export function formatRoleLabel(role) {
  const normalized = String(role || '').trim().toLowerCase();
  if (normalized === 'library_admin' || normalized === 'admin') return 'Library Admin';
  if (normalized === 'faculty') return 'Faculty';
  return 'Student';
}
