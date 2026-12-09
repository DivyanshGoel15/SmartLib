export function normalizeSeatReservation(seat) {
  const seatCode = String(seat?.seatCode || '').trim();
  return {
    id: `seat-${seatCode || seat?._id || ''}`,
    _id: seat?._id || `seat-${seatCode}`,
    customId: seatCode,
    itemKind: 'seat',
    seatCode,
    resourceName: `Seat ${seatCode}`,
    resourceId: seatCode,
    department: seat?.department || '',
    userName: seat?.currentOccupant?.studentName || '',
    userRole: 'student',
    reservedAt: seat?.currentOccupant?.startTime || seat?.updatedAt || null,
    returnedAt: null,
    status: 'active',
  };
}

/**
 * Extracts active seat reservations from /api/seats results.
 * Non-admin callers only see seats whose currentOccupant.studentId matches their account IDs.
 */
export function extractUserSeatReservations(seats = [], { user = null, isAdmin = false } = {}) {
  if (!Array.isArray(seats)) return [];

  const userIds = new Set(
    [user?.id, user?._id, user?.studentId]
      .filter(Boolean)
      .map((value) => String(value).trim())
  );

  const seenSeatCodes = new Set();
  const result = [];

  for (const seat of seats) {
    if (!seat || typeof seat !== 'object') continue;
    const seatStatus = String(seat.status || '').toLowerCase();
    if (seatStatus !== 'occupied' && seatStatus !== 'reserved') continue;

    const occupantId = String(seat.currentOccupant?.studentId || '').trim();
    if (!isAdmin && (!occupantId || !userIds.has(occupantId))) {
      continue;
    }

    const dedupeKey = String(seat.seatCode || seat._id || '').trim();
    if (!dedupeKey || seenSeatCodes.has(dedupeKey)) continue;
    seenSeatCodes.add(dedupeKey);

    result.push(normalizeSeatReservation(seat));
  }

  return result;
}

/**
 * Combines resource reservations and seat reservations without duplicates.
 */
export function mergeResourceAndSeatReservations(resourceReservations = [], seatReservations = []) {
  const seenKeys = new Set();
  const merged = [];

  const pushUnique = (item, kind) => {
    const rawId = item?.customId || item?.id || item?._id || item?.seatCode;
    if (!rawId) return;
    const key = `${kind}:${String(rawId)}`;
    if (seenKeys.has(key)) return;
    seenKeys.add(key);
    merged.push(item);
  };

  for (const seatItem of Array.isArray(seatReservations) ? seatReservations : []) {
    pushUnique(seatItem, 'seat');
  }
  for (const resItem of Array.isArray(resourceReservations) ? resourceReservations : []) {
    pushUnique({ ...resItem, itemKind: resItem?.itemKind || 'resource' }, 'resource');
  }

  return merged;
}
