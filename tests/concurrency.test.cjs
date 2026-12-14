'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const guard = require(
  '../src/features/supply-orders/domain/concurrency.js'
);

test('accepts valid revision', () => {
  assert.equal(guard.expectedRevision(1), 1);
  assert.equal(guard.expectedRevision(7), 7);
});

test('constructs an exact revision filter', () => {
  assert.equal(guard.revisionFilter(12), 'eq.12');
});

test('rejects missing or invalid revisions', () => {
  for (const value of [null, undefined, '', 0, -1, 1.5, 'abc']) {
    assert.throws(() => guard.expectedRevision(value));
  }
});
