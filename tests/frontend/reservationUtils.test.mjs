import { describe, test } from 'node:test';
import assert from 'node:assert/strict';

import {
  extractUserSeatReservations,
  mergeResourceAndSeatReservations,
  normalizeSeatReservation
} from '../../frontend/src/features/reservations/reservationUtils.js';

describe('My Reservations: Seat & Resource Integration Helpers', () => {
  test('extractUserSeatReservations filters strictly to authenticated student seats and deduplicates', () => {
    const seats = [
      {
        _id: 's1',
        seatCode: 'CSE-S01',
        department: 'CSE',
        status: 'occupied',
        currentOccupant: {
          studentId: 'user-123',
          studentName: 'Anvi Student',
          startTime: '2026-12-09T10:00:00.000Z'
        }
      },
      {
        _id: 's1-dup',
        seatCode: 'CSE-S01',
        department: 'CSE',
        status: 'occupied',
        currentOccupant: { studentId: 'user-123', studentName: 'Anvi Student' }
      },
      {
        _id: 's2',
        seatCode: 'CSE-S02',
        department: 'CSE',
        status: 'occupied',
        currentOccupant: { studentId: 'other-user-999', studentName: 'Other Student' }
      },
      {
        _id: 's3',
        seatCode: 'CSE-S03',
        department: 'CSE',
        status: 'available',
        currentOccupant: {}
      }
    ];

    const studentSeats = extractUserSeatReservations(seats, {
      user: { id: 'user-123', role: 'student' },
      isAdmin: false
    });
    assert.equal(studentSeats.length, 1);
    assert.equal(studentSeats[0].itemKind, 'seat');
    assert.equal(studentSeats[0].seatCode, 'CSE-S01');
    assert.equal(studentSeats[0].resourceName, 'Seat CSE-S01');
    assert.equal(studentSeats[0].status, 'active');

    const adminSeats = extractUserSeatReservations(seats, {
      user: { id: 'admin-1', role: 'library_admin' },
      isAdmin: true
    });
    assert.equal(adminSeats.length, 2);
  });

  test('mergeResourceAndSeatReservations combines seats and resources without duplicates', () => {
    const seatItem = normalizeSeatReservation({
      _id: 's1',
      seatCode: 'CSE-S01',
      department: 'CSE',
      status: 'occupied',
      currentOccupant: { studentId: 'u1', studentName: 'Anvi' }
    });
    const resourceItems = [
      { _id: 'r1', customId: 'RSV001', resourceId: 'RES001', resourceName: 'Algorithms', status: 'active' },
      { _id: 'r1-dup', customId: 'RSV001', resourceId: 'RES001', resourceName: 'Algorithms', status: 'active' }
    ];

    const merged = mergeResourceAndSeatReservations(resourceItems, [seatItem, seatItem]);
    assert.equal(merged.length, 2);
    assert.equal(merged[0].itemKind, 'seat');
    assert.equal(merged[1].itemKind, 'resource');
    assert.equal(merged[1].customId, 'RSV001');
  });
});
