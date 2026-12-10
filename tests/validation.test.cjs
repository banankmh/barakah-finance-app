'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const validation = require(
  '../src/features/supply-orders/domain/validation.js'
);

test('valid purchase batch', () => {
  assert.deepEqual(
    validation.validateBatch({
      quantity: '60',
      purchase_unit_price: '4.5'
    }),
    { quantity: 60, unitPrice: 4.5 }
  );
});

test('reject zero purchase quantity', () => {
  assert.throws(() => validation.validateBatch({
    quantity: '0',
    purchase_unit_price: '4'
  }));
});

test('reject invalid purchase prices', () => {
  for (const price of ['', '-1', 'abc', 'Infinity']) {
    assert.throws(() => validation.validateBatch({
      quantity: '10',
      purchase_unit_price: price
    }));
  }
});

test('reject delivered quantity above planned', () => {
  assert.throws(() => validation.validateItem({
    item_name: 'بندورة',
    planned_quantity: '100',
    delivered_quantity: '120',
    selling_unit_price: '5'
  }));
});

test('accept valid supply item', () => {
  assert.deepEqual(validation.validateItem({
    item_name: 'بندورة',
    planned_quantity: '100',
    delivered_quantity: '100',
    selling_unit_price: '5'
  }), {
    planned: 100,
    delivered: 100,
    sellingPrice: 5
  });
});
