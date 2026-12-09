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
import {
  ACADEMIC_YEARS as UTILS_ACADEMIC_YEARS,
  DEPARTMENTS as UTILS_DEPARTMENTS
} from '../../frontend/src/utils/constants.js';
import {
  formatDate,
  formatRoleLabel,
  parseDate
} from '../../frontend/src/utils/formatters.js';

describe('Frontend Resource Helpers & Shared Constants', () => {
  test('shared constants expose expected academic departments and years', () => {
    assert.deepEqual(ACADEMIC_DEPARTMENTS, ['CSE', 'ECE', 'Mechanical', 'Civil', 'Management']);
    assert.ok(RESOURCE_DEPARTMENTS.includes('AI & ML'));
    assert.deepEqual(ACADEMIC_YEARS, ['1st Year', '2nd Year', '3rd Year', '4th Year']);
    assert.equal(EXAM_YEARS[0], 'All Years');
    assert.deepEqual(UTILS_DEPARTMENTS, ACADEMIC_DEPARTMENTS);
    assert.deepEqual(UTILS_ACADEMIC_YEARS, ACADEMIC_YEARS);
  });

  test('formatters parse YYYY-MM-DD in local calendar without off-by-one drift and format roles', () => {
    const parsed = parseDate('2026-12-09');
    assert.ok(parsed instanceof Date);
    assert.equal(parsed.getFullYear(), 2026);
    assert.equal(parsed.getMonth(), 11);
    assert.equal(parsed.getDate(), 9);
    assert.equal(parseDate('2026-02-31'), null);
    assert.equal(formatDate('invalid-date'), '—');
    assert.equal(formatRoleLabel('library_admin'), 'Library Admin');
    assert.equal(formatRoleLabel('faculty'), 'Faculty');
    assert.equal(formatRoleLabel('student'), 'Student');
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
