'use strict';

const BarakahSupplyValidation = {
  number(value, label, positive = false) {
    if (value === '' || value === null || value === undefined) {
      throw Error(label + ': القيمة مطلوبة');
    }

    const number = Number(value);

    if (!Number.isFinite(number) ||
        (positive ? number <= 0 : number < 0)) {
      throw Error(label + ': قيمة غير صحيحة');
    }

    return number;
  },

  validateItem(values) {
    if (!String(values.item_name || '').trim()) {
      throw Error('اسم الصنف مطلوب');
    }

    const planned = this.number(
      values.planned_quantity, 'الكمية المطلوبة', true
    );

    const delivered = this.number(
      values.delivered_quantity, 'الكمية الموردة'
    );

    const sellingPrice = this.number(
      values.selling_unit_price, 'سعر البيع'
    );

    if (delivered > planned) {
      throw Error('الكمية الموردة أكبر من المطلوبة');
    }

    return { planned, delivered, sellingPrice };
  },

  validateBatch(values) {
    return {
      quantity: this.number(
        values.quantity, 'الكمية المشتراة', true
      ),
      unitPrice: this.number(
        values.purchase_unit_price, 'سعر الشراء'
      )
    };
  }
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = BarakahSupplyValidation;
}

if (typeof window !== 'undefined') {
  window.BarakahSupplyValidation = BarakahSupplyValidation;
}
