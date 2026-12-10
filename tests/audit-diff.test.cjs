'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const audit = require('../src/features/supply-orders/domain/audit-diff.js');

test('detects sale price change', () => {
  const fields = audit.changedFields({
    source_table: 'supply_order_items',
    old_data: { selling_unit_price: 5, item_name: 'بندورة' },
    new_data: { selling_unit_price: 5.2, item_name: 'بندورة' }
  });
  assert.equal(fields.length, 1);
  assert.equal(fields[0].key, 'selling_unit_price');
});

test('detects purchase price change', () => {
  const fields = audit.changedFields({
    source_table: 'supply_purchase_batches',
    old_data: { quantity: 40, purchase_unit_price: 4.5 },
    new_data: { quantity: 40, purchase_unit_price: 4.75 }
  });
  assert.equal(fields.length, 1);
  assert.equal(fields[0].key, 'purchase_unit_price');
});

test('does not expose identity fields', () => {
  const fields = audit.changedFields({
    source_table: 'supply_order_items',
    old_data: { workspace_id: 'a', created_by: 'x' },
    new_data: { workspace_id: 'b', created_by: 'y' }
  });
  assert.deepEqual(fields, []);
});
