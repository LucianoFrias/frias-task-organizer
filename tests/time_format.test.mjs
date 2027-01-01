import test from 'node:test';
import assert from 'node:assert/strict';
import { formatDate } from '../src/renderer/utils/timeFormat.js';

test('formats the local date as dd/mm/yyyy without the time', () => {
  const value = new Date(2026, 0, 5, 14, 35).toISOString();
  assert.equal(formatDate(value), '05/01/2026');
});

test('returns an empty string for missing or invalid dates', () => {
  assert.equal(formatDate(''), '');
  assert.equal(formatDate(undefined), '');
  assert.equal(formatDate('invalid date'), '');
});
