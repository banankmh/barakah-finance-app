'use strict';

const BarakahFinancialSummary = (() => {
  const inflows = new Set([
    'income', 'transfer_in', 'advance_in', 'refund_in'
  ]);
  const outflows = new Set([
    'expense', 'transfer_out', 'advance_out', 'refund_out'
  ]);

  function amount(value) {
    const n = Number(value);
    if (!Number.isFinite(n)) throw Error('قيمة مالية غير صحيحة');
    return n;
  }

  function total(rows, fn) {
    return rows.reduce((sum, row) => sum + fn(row), 0);
  }

  function calculate(data, currency) {
    const accounts = data.accounts.filter(x => x.currency === currency);
    const transactions = data.transactions.filter(x => x.currency === currency);
    const obligations = data.obligations.filter(x => x.currency === currency);
    const settlements = data.settlements;
    const items = data.items.filter(x => x.currency === currency);
    const batches = data.batches.filter(x => x.currency === currency);

    const opening = total(accounts, x => amount(x.opening_balance));

    const cashIn = total(
      transactions.filter(x => inflows.has(x.kind)),
      x => amount(x.amount)
    );
    const cashOut = total(
      transactions.filter(x => outflows.has(x.kind)),
      x => amount(x.amount)
    );

    const receivables = [];
    const payables = [];
    const warnings = [];

    for (const obligation of obligations) {
      const paid = total(
        settlements.filter(x => x.obligation_id === obligation.id),
        x => amount(x.amount)
      );

      const remaining = amount(obligation.original_amount) - paid;

      if (remaining < -0.000001) {
        warnings.push('تسويات تتجاوز مبلغ مستحق مسجل');
      }

      if (obligation.direction === 'receivable') {
        receivables.push(remaining);
      } else if (obligation.direction === 'payable') {
        payables.push(remaining);
      }
    }

    let supplyRevenue = 0;
    let supplyPurchases = 0;
    let estimatedProfit = 0;
    let incomplete = 0;

    for (const item of items) {
      const related = batches.filter(x => x.order_item_id === item.id);
      const result = BarakahSupplyProfit.calculate(item, related);

      supplyRevenue += result.revenue;

      if (result.profit === null) {
        incomplete++;
      } else {
        estimatedProfit += result.profit;
      }
    }

    supplyPurchases = total(
      batches, x => amount(x.quantity) * amount(x.purchase_unit_price)
    );

    return {
      currency,
      opening,
      cashIn,
      cashOut,
      cashBalance: opening + cashIn - cashOut,
      receivables: total(receivables, x => x),
      payables: total(payables, x => x),
      supplyRevenue,
      supplyPurchases,
      estimatedProfit: incomplete ? null : estimatedProfit,
      incomplete,
      warnings
    };
  }

  return { calculate };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = BarakahFinancialSummary;
}
if (typeof window !== 'undefined') {
  window.BarakahFinancialSummary = BarakahFinancialSummary;
}
