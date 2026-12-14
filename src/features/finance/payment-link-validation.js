'use strict';

const BarakahPaymentLinkValidation = (() => {
  function validate(obligation, transaction, amount, settlements) {
    if (!obligation || !transaction) {
      throw Error('اختاري الدين والدفعة.');
    }

    const value = Number(amount);

    if (amount === '' || amount === null ||
        !Number.isFinite(value) || value <= 0) {
      throw Error('اكتبي مبلغًا أكبر من صفر.');
    }

    if (obligation.currency !== transaction.currency) {
      throw Error('عملة الدفعة مختلفة عن عملة الدين.');
    }

    const expectedKind = obligation.direction === 'receivable'
      ? 'income'
      : obligation.direction === 'payable' ? 'expense' : null;

    if (!expectedKind || transaction.kind !== expectedKind) {
      throw Error('نوع الدفعة لا يناسب هذا الدين.');
    }

    if (obligation.party_id && transaction.party_id &&
        obligation.party_id !== transaction.party_id) {
      throw Error('الجهة مختلفة عن الجهة المسجلة في الدين.');
    }

    if (obligation.project_id && transaction.project_id &&
        obligation.project_id !== transaction.project_id) {
      throw Error('المشروع مختلف عن المشروع المسجل في الدين.');
    }

    if (settlements.some(s =>
      s.obligation_id === obligation.id &&
      s.transaction_id === transaction.id)) {
      throw Error('هذه الدفعة مرتبطة بهذا الدين بالفعل.');
    }

    const linkedDebt = settlements
      .filter(s => s.obligation_id === obligation.id)
      .reduce((sum, s) => sum + Number(s.amount), 0);

    const linkedCash = settlements
      .filter(s => s.transaction_id === transaction.id)
      .reduce((sum, s) => sum + Number(s.amount), 0);

    const debtRemaining = Number(obligation.original_amount) - linkedDebt;
    const cashRemaining = Number(transaction.amount) - linkedCash;

    if (value > Math.min(debtRemaining, cashRemaining) + 0.000001) {
      throw Error('المبلغ أكبر من المبلغ المتبقي المتاح.');
    }

    return value;
  }

  return { validate };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = BarakahPaymentLinkValidation;
}

if (typeof window !== 'undefined') {
  window.BarakahPaymentLinkValidation = BarakahPaymentLinkValidation;
}
