'use strict';

// Read-only diagnostics. Never creates or changes accounting records.
const BarakahReconciliation = (() => {
  function analyse(data, currency) {
    const transactions = new Map(data.transactions.map(x => [x.id, x]));
    const obligations = new Map(data.obligations.map(x => [x.id, x]));
    const issues = [];
    const allocatedTransactions = new Map();
    const allocatedObligations = new Map();

    const add = (message, ref) => issues.push({
      message, ref: String(ref || '').slice(0, 8)
    });

    const settlements = data.settlements.filter(s => {
      const o = obligations.get(s.obligation_id);
      const t = transactions.get(s.transaction_id);
      return o?.currency === currency || t?.currency === currency;
    });

    for (const s of settlements) {
      const o = obligations.get(s.obligation_id);
      const t = transactions.get(s.transaction_id);
      const value = Number(s.amount);

      if (!o || !t) {
        add('تسوية مرتبطة بسجل غير موجود في البيانات المحمّلة', s.id);
        continue;
      }

      if (!Number.isFinite(value) || value <= 0) {
        add('قيمة تسوية غير صالحة', s.id);
        continue;
      }

      if (o.currency !== t.currency) {
        add('عملة المستحق لا تطابق عملة الحركة', s.id);
      }

      if (o.direction === 'receivable' && t.kind !== 'income') {
        add('تحصيل مستحق مرتبط بحركة ليست دخلًا', s.id);
      }

      if (o.direction === 'payable' && t.kind !== 'expense') {
        add('سداد مستحق مرتبط بحركة ليست مصروفًا', s.id);
      }

      allocatedTransactions.set(
        t.id, (allocatedTransactions.get(t.id) || 0) + value
      );
      allocatedObligations.set(
        o.id, (allocatedObligations.get(o.id) || 0) + value
      );
    }

    for (const t of data.transactions) {
      if (t.currency !== currency) continue;

      if ((allocatedTransactions.get(t.id) || 0) >
          Number(t.amount) + 0.000001) {
        add('مجموع التسويات يتجاوز مبلغ الحركة', t.id);
      }
    }

    for (const o of data.obligations) {
      if (o.currency !== currency) continue;

      if ((allocatedObligations.get(o.id) || 0) >
          Number(o.original_amount) + 0.000001) {
        add('مجموع التسويات يتجاوز مبلغ المستحق', o.id);
      }
    }

    const unlinked = data.transactions.filter(t =>
      t.currency === currency &&
      (t.kind === 'income' || t.kind === 'expense') &&
      !allocatedTransactions.has(t.id)
    ).length;

    return { issues, unlinked, settlementCount: settlements.length };
  }

  return { analyse };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = BarakahReconciliation;
}
if (typeof window !== 'undefined') {
  window.BarakahReconciliation = BarakahReconciliation;
}
