'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

global.BarakahSupplyProfit =
  require('../src/features/supply-orders/domain/profit.js');

const { calculate } =
  require('../src/features/supply-orders/domain/financial-summary.js');

function base() {
  return {
    accounts: [],
    transactions: [],
    obligations: [],
    settlements: [],
    items: [],
    batches: []
  };
}

test('keeps currencies separate', () => {
  const data = base();
  data.accounts = [
    { currency: 'ILS', opening_balance: 100 },
    { currency: 'USD', opening_balance: 200 }
  ];

  assert.equal(calculate(data, 'ILS').cashBalance, 100);
  assert.equal(calculate(data, 'USD').cashBalance, 200);
});

test('cash balance uses transactions and opening balances', () => {
  const data = base();
  data.accounts = [{ currency: 'ILS', opening_balance: 100 }];
  data.transactions = [
    { currency: 'ILS', kind: 'income', amount: 40 },
    { currency: 'ILS', kind: 'expense', amount: 15 }
  ];

  assert.equal(calculate(data, 'ILS').cashBalance, 125);
});

test('unpaid supply purchase does not reduce cash', () => {
  const data = base();
  data.items = [{
    id: 'a', currency: 'ILS',
    delivered_quantity: 2, selling_unit_price: 20
  }];
  data.batches = [{
    order_item_id: 'a', currency: 'ILS',
    quantity: 2, purchase_unit_price: 10
  }];

  const result = calculate(data, 'ILS');

  assert.equal(result.cashBalance, 0);
  assert.equal(result.supplyPurchases, 20);
  assert.equal(result.estimatedProfit, 20);
});

test('settlements reduce the outstanding obligation', () => {
  const data = base();
  data.obligations = [{
    id: 'd1', currency: 'ILS',
    direction: 'payable', original_amount: 100
  }];
  data.settlements = [{ obligation_id: 'd1', amount: 30 }];

  assert.equal(calculate(data, 'ILS').payables, 70);
});

test('incomplete supply cost does not claim profit', () => {
  const data = base();
  data.items = [{
    id: 'a', currency: 'ILS',
    delivered_quantity: 10, selling_unit_price: 20
  }];

  assert.equal(calculate(data, 'ILS').estimatedProfit, null);
});
