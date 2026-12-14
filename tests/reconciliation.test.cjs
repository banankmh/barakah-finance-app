'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { analyse } = require(
  '../src/features/supply-orders/domain/reconciliation.js'
);

function sample() {
  return {
    transactions: [
      { id: 't1', currency: 'ILS', kind: 'income', amount: 100 }
    ],
    obligations: [
      { id: 'o1', currency: 'ILS', direction: 'receivable', original_amount: 100 }
    ],
    settlements: [
      { id: 's1', obligation_id: 'o1', transaction_id: 't1', amount: 60 }
    ]
  };
}

test('valid matching produces no issues', () => {
  const result = analyse(sample(), 'ILS');
  assert.equal(result.issues.length, 0);
  assert.equal(result.unlinked, 0);
});

test('catches wrong transaction direction', () => {
  const data = sample();
  data.transactions[0].kind = 'expense';
  assert.ok(analyse(data, 'ILS').issues.some(
    x => x.message.includes('ليست دخلًا')
  ));
});

test('catches currency mismatch', () => {
  const data = sample();
  data.transactions[0].currency = 'USD';
  assert.ok(analyse(data, 'ILS').issues.some(
    x => x.message.includes('عملة المستحق')
  ));
});

test('catches settlement exceeding transaction', () => {
  const data = sample();
  data.settlements[0].amount = 110;
  const issues = analyse(data, 'ILS').issues;
  assert.ok(issues.some(x => x.message.includes('مبلغ الحركة')));
  assert.ok(issues.some(x => x.message.includes('مبلغ المستحق')));
});

test('counts ordinary unlinked cash separately', () => {
  const data = sample();
  data.settlements = [];
  assert.equal(analyse(data, 'ILS').unlinked, 1);
});
