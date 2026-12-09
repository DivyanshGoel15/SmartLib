export function parseDate(value) {
  if (!value) return null;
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
