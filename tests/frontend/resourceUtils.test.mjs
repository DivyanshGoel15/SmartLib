import { describe, test } from 'node:test';
import assert from 'node:assert/strict';

import {
  getAvailabilityMeta,
  getResourceId,
  mergeDepartmentOptions
} from '../../frontend/src/features/resources/resourceUtils.js';
import {
  ACADEMIC_DEPARTMENTS,
  ACADEMIC_YEARS,
  EXAM_YEARS,
  RESOURCE_DEPARTMENTS
} from '../../frontend/src/constants/library.js';

describe('Frontend Resource Helpers & Shared Constants', () => {
  test('shared constants expose expected academic departments and years', () => {
    assert.deepEqual(ACADEMIC_DEPARTMENTS, ['CSE', 'ECE', 'Mechanical', 'Civil', 'Management']);
    assert.ok(RESOURCE_DEPARTMENTS.includes('AI & ML'));
    assert.deepEqual(ACADEMIC_YEARS, ['1st Year', '2nd Year', '3rd Year', '4th Year']);
    assert.equal(EXAM_YEARS[0], 'All Years');
  });

  test('getResourceId resolves customId, id, or _id consistently', () => {
    assert.equal(getResourceId({ customId: 'RES001', id: 'x', _id: 'y' }), 'RES001');
    assert.equal(getResourceId({ id: 'x', _id: 'y' }), 'x');
    assert.equal(getResourceId({ _id: 'y' }), 'y');
    assert.equal(getResourceId(null), null);
  });

  test('mergeDepartmentOptions deduplicates and sorts discovered departments', () => {
    const merged = mergeDepartmentOptions(['CSE', 'ECE'], [
      { department: 'Physics' },
      { department: 'CSE' },
      { department: '' }
    ]);
    assert.deepEqual(merged, ['CSE', 'ECE', 'Physics']);
  });

  test('getAvailabilityMeta classifies available, low stock, out of stock, and unverified states', () => {
    const available = getAvailabilityMeta({ totalQuantity: 10, availableQuantity: 8 });
    assert.equal(available.statusLabel, 'Available');
    assert.equal(available.statusClass, 'available');
    assert.equal(available.issuedCopies, 2);
    assert.equal(available.percentage, 80);

    const low = getAvailabilityMeta({ totalQuantity: 10, availableQuantity: 3 });
    assert.equal(low.statusLabel, 'Low Stock');
    assert.equal(low.statusClass, 'low');
    assert.equal(low.progressClass, 'low');

    const empty = getAvailabilityMeta({ totalQuantity: 5, availableQuantity: 0 });
    assert.equal(empty.statusLabel, 'Out of Stock');
    assert.equal(empty.statusClass, 'empty');
    assert.equal(empty.isAvailable, false);

    const unverified = getAvailabilityMeta({ name: 'Incomplete Item' });
    assert.equal(unverified.statusLabel, 'Availability Unverified');
    assert.equal(unverified.hasAvailable, false);
    assert.equal(unverified.isAvailable, false);
  });
});
