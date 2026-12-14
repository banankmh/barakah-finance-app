'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { validate } = require(
  '../src/features/finance/payment-link-validation.js'
);

const debt = {
  id: 'd1', currency: 'ILS', direction: 'payable',
  original_amount: 100
};
const payment = {
  id: 't1', currency: 'ILS', kind: 'expense',
  amount: 80
};

test('allows a valid partial payment', () => {
  assert.equal(validate(debt, payment, 50, []), 50);
});

test('rejects an amount larger than cash payment', () => {
  assert.throws(() => validate(debt, payment, 90, []));
});

test('rejects wrong direction', () => {
  assert.throws(() => validate(
    { ...debt, direction: 'receivable' }, payment, 20, []
  ));
});

test('rejects the same debt/payment link twice', () => {
  assert.throws(() => validate(debt, payment, 10, [
    { obligation_id: 'd1', transaction_id: 't1', amount: 5 }
  ]));
});

test('rejects amounts exceeding remaining debt', () => {
  assert.throws(() => validate(debt, payment, 20, [
    { obligation_id: 'd1', transaction_id: 'other', amount: 90 }
  ]));
});

test('rejects currency mismatch', () => {
  assert.throws(() => validate(
    debt, { ...payment, currency: 'USD' }, 10, []
  ));
});
