'use strict';

// Links an existing cash movement to an existing debt.
// Does NOT create a second income or expense.
(() => {
  const originalSchema = editorSchema;

  editorSchema = function(action) {
    if (action !== 'linkPaymentToDebt') {
      return originalSchema(action);
    }

    const ws = workspace();
    const debts = list('obligations').filter(d =>
      obligationOpen(d) > 0.000001
    );
    const payments = list('transactions').filter(t =>
      t.kind === 'income' || t.kind === 'expense'
    );

    const debtOptions = debts.map(d => ({
      value: d.id,
      label: (d.direction === 'receivable'
        ? 'فلوس إلنا'
        : 'فلوس علينا') + ' — ' +
        nameOf(list('parties'), d.party_id) +
        ' — المتبقي: ' + money(obligationOpen(d), d.currency)
    }));

    const paymentOptions = payments.map(t => ({
      value: t.id,
      label: t.occurred_on + ' — ' +
        (t.kind === 'income' ? 'فلوس دخلت' : 'فلوس طلعت') +
        ' — ' + money(t.amount, t.currency) +
        ' — ' + t.description
    }));

    return {
      title: 'ربط دفعة بدين',
      fields: [
        field('obligation_id', 'اختاري الدين',
          'select', debtOptions),
        field('transaction_id', 'اختاري الفلوس المسجلة',
          'select', paymentOptions),
        field('amount', 'كم من الدفعة نربط بهذا الدين؟',
          'number', null, { step: '0.01' })
      ],
      save: async values => {
        if (!isEditable() || workspace() !== ws) {
          throw Error('تغيّرت مساحة العمل أو الصلاحيات.');
        }

        const debt = debts.find(d => d.id === values.obligation_id);
        const payment = payments.find(t =>
          t.id === values.transaction_id
        );

        const value = BarakahPaymentLinkValidation.validate(
          debt, payment, values.amount,
          list('obligation_settlements')
        );

        return api('/rest/v1/rpc/link_existing_payment_v451', {
          method: 'POST',
          body: {
            p_workspace_id: ws,
            p_obligation_id: debt.id,
            p_transaction_id: payment.id,
            p_amount: value
          }
        });
      }
    };
  };

  const previousBind = bindContent;

  bindContent = function() {
    previousBind();

    if (state.page !== 'obligations' || !isEditable()) return;

    const header = document.querySelector('#content .section-header');
    if (!header || header.querySelector('#linkPaymentButton')) return;

    const button = document.createElement('button');
    button.className = 'btn';
    button.type = 'button';
    button.id = 'linkPaymentButton';
    button.textContent = 'ربط دفعة بدين';

    button.onclick = () => {
      if (!list('obligations').some(d => obligationOpen(d) > 0)) {
        toast('ما في ديون متبقية لربط دفعة بها.');
        return;
      }
      if (!list('transactions').some(t =>
        t.kind === 'income' || t.kind === 'expense')) {
        toast('سجّلي أولًا الفلوس المستلمة أو المدفوعة.');
        return;
      }
      openEditor('linkPaymentToDebt');
    };

    header.append(button);
  };
})();
