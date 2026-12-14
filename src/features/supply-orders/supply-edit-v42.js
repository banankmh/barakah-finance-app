'use strict';

// V4.2: editable supply records.
// Supabase enforces permissions and records audit history.
(() => {
  let selectedItemId = null;
  let selectedBatchId = null;

  async function updateRecord(table, recordId, changes, expectedRevision) {
    if (!isEditable()) {
      throw Error('لا تملكين صلاحية تعديل هذه المساحة');
    }

    const query = new URLSearchParams({
      id: 'eq.' + recordId,
      workspace_id: 'eq.' + workspace(),
      revision: BarakahSupplyConcurrency.revisionFilter(expectedRevision)
    });

    const result = await api('/rest/v1/' + table + '?' + query, {
      method: 'PATCH',
      headers: { Prefer: 'return=representation' },
      body: changes
    });

    if (!Array.isArray(result) || result.length !== 1) {
      throw Error('السجل تغيّر أو لم تعد لديك صلاحية تعديله. حدّثي الصفحة قبل المحاولة.');
    }

    return result[0];
  }

  const originalSchema = editorSchema;

  editorSchema = function(action) {
    if (action === 'editSupplyItem') {
      const item = list('supply_order_items')
        .find(x => x.id === selectedItemId);

      if (!item) throw Error('الصنف غير موجود');
      const openedRevision =
        BarakahSupplyConcurrency.expectedRevision(item.revision);

      return {
        title: 'تعديل البضاعة',
        fields: [
          field('item_name', 'اسم الصنف', 'text', null,
            { default: item.item_name }),
          field('unit', 'الوحدة', 'text', null,
            { default: item.unit }),
          field('planned_quantity', 'الكمية المطلوبة منّا', 'number',
            null, { default: item.planned_quantity, step: '0.001' }),
          field('delivered_quantity', 'الكمية اللي سلمناها', 'number',
            null, { default: item.delivered_quantity, step: '0.001' }),
          field('selling_unit_price', 'سعر بيع القطعة', 'number',
            null, { default: item.selling_unit_price, step: '0.01' })
        ],
        save: async values => {
          const v = BarakahSupplyValidation.validateItem(values);

          return updateRecord('supply_order_items', item.id, {
            item_name: values.item_name.trim(),
            unit: values.unit.trim(),
            planned_quantity: v.planned,
            delivered_quantity: v.delivered,
            selling_unit_price: v.sellingPrice
          }, openedRevision);
        }
      };
    }

    if (action === 'editSupplyBatch') {
      const batch = list('supply_purchase_batches')
        .find(x => x.id === selectedBatchId);

      if (!batch) throw Error('دفعة الشراء غير موجودة');
      const openedBatchRevision =
        BarakahSupplyConcurrency.expectedRevision(batch.revision);

      return {
        title: 'تعديل عملية شراء',
        fields: [
          field('purchased_on', 'تاريخ الشراء', 'date',
            null, { default: batch.purchased_on }),
          field('supplier_id', 'المورد', 'select',
            options(list('parties')),
            { default: batch.supplier_id || '', required: false }),
          field('quantity', 'كم اشترينا؟', 'number',
            null, { default: batch.quantity, step: '0.001' }),
          field('purchase_unit_price', 'سعر شراء القطعة', 'number',
            null, { default: batch.purchase_unit_price, step: '0.01' }),
          field('receipt_ref', 'رقم الفاتورة', 'text',
            null, { default: batch.receipt_ref || '', required: false })
        ],
        save: async values => {
          const v = BarakahSupplyValidation.validateBatch(values);

          return updateRecord('supply_purchase_batches', batch.id, {
            purchased_on: values.purchased_on,
            supplier_id: values.supplier_id || null,
            quantity: v.quantity,
            purchase_unit_price: v.unitPrice,
            receipt_ref: values.receipt_ref || null
          }, openedBatchRevision);
        }
      };
    }

    return originalSchema(action);
  };

  const originalBind = bindContent;

  bindContent = function() {
    originalBind();

    document.querySelectorAll('[data-action="editSupplyItem"]')
      .forEach(button => {
        button.onclick = () => {
          selectedItemId = button.dataset.id;
          openEditor('editSupplyItem');
        };
      });

    document.querySelectorAll('[data-action="editSupplyBatch"]')
      .forEach(button => {
        button.onclick = () => {
          selectedBatchId = button.dataset.id;
          openEditor('editSupplyBatch');
        };
      });
  };
})();
