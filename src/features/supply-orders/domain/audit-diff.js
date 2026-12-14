'use strict';

// Pure audit comparison: no database or DOM dependencies.
const BarakahAuditDiff = (() => {
  const names = Object.freeze({
    item_name: 'اسم الصنف',
    unit: 'الوحدة',
    planned_quantity: 'الكمية المطلوبة',
    delivered_quantity: 'الكمية اللي سلمناها',
    selling_unit_price: 'سعر بيع القطعة',
    quantity: 'كمية الشراء',
    purchase_unit_price: 'سعر شراء القطعة',
    purchased_on: 'تاريخ الشراء',
    supplier_id: 'المورد',
    receipt_ref: 'رقم الفاتورة',
    is_nonprofit: 'بدون ربح',
    notes: 'ملاحظات'
  });

  const itemFields = [
    'item_name', 'unit', 'planned_quantity',
    'delivered_quantity', 'selling_unit_price',
    'is_nonprofit', 'notes'
  ];

  const batchFields = [
    'purchased_on', 'supplier_id', 'quantity',
    'purchase_unit_price', 'receipt_ref', 'notes'
  ];

  function changedFields(entry) {
    const fields = entry.source_table === 'supply_order_items'
      ? itemFields
      : entry.source_table === 'supply_purchase_batches'
        ? batchFields
        : [];

    const before = entry.old_data || {};
    const after = entry.new_data || {};

    return fields.filter(key =>
      JSON.stringify(before[key] ?? null) !==
      JSON.stringify(after[key] ?? null)
    ).map(key => ({
      key,
      label: names[key],
      before: before[key] ?? null,
      after: after[key] ?? null
    }));
  }

  return { changedFields };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = BarakahAuditDiff;
}

if (typeof window !== 'undefined') {
  window.BarakahAuditDiff = BarakahAuditDiff;
}
