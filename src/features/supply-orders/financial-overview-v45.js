'use strict';

(() => {
  titleMap.financialOverview = 'الملخص المالي المتقدم';

  const nav = document.createElement('button');
  nav.dataset.page = 'financialOverview';
  nav.innerHTML = '▥ <span>الملخص المالي المتقدم</span>';

  const reportsNav = document.querySelector(
    '#nav button[data-page="reports"]'
  );
  if (reportsNav) reportsNav.after(nav);
  else document.querySelector('#nav').append(nav);

  nav.onclick = () => goPage('financialOverview');

  function renderFinancialOverview() {
    const data = {
      accounts: list('accounts'),
      transactions: list('transactions'),
      obligations: list('obligations'),
      settlements: list('obligation_settlements'),
      items: state.workspace?.kind === 'work'
        ? list('supply_order_items') : [],
      batches: state.workspace?.kind === 'work'
        ? list('supply_purchase_batches') : []
    };

    const currencies = [...new Set([
      ...data.accounts.map(x => x.currency),
      ...data.transactions.map(x => x.currency),
      ...data.obligations.map(x => x.currency),
      ...data.items.map(x => x.currency),
      ...data.batches.map(x => x.currency)
    ].filter(Boolean))].sort();

    if (!currencies.length) {
      return '<div class="panel empty">لا توجد بيانات مالية لعرضها بعد.</div>';
    }

    const content = currencies.map(currency => {
      const summary = BarakahFinancialSummary.calculate(data, currency);

      const stat = (label, value) => `
        <div class="stat">
          <span class="tag">${label}</span>
          <strong>${value === null
            ? 'غير مكتمل'
            : money(value, currency)}</strong>
        </div>`;

      const supply = state.workspace?.kind === 'work'
        ? `<h3>التوريدات — تقديرات غير نقدية</h3>
          <div class="stats">
            ${stat('قيمة البيع التقديرية', summary.supplyRevenue)}
            ${stat('تكلفة جميع دفعات الشراء المسجلة', summary.supplyPurchases)}
            ${stat('الربح الإجمالي التقديري', summary.estimatedProfit)}
          </div>
          ${summary.incomplete
            ? `<p class="muted">هناك ${summary.incomplete} صنف بتكلفة غير مكتملة.</p>`
            : ''}
          <p class="muted tiny">
            هذه الأرقام ليست مبالغ محصلة أو مدفوعة تلقائيًا.
            ولا تُضاف إلى الرصيد النقدي.
          </p>`
        : '';

      return `
        <section class="panel" style="margin-bottom:16px">
          <h2>العملة: ${escapeHTML(currency)}</h2>
          <h3>الأرصدة والحركات النقدية</h3>
          <div class="stats">
            ${stat('إجمالي الأرصدة الافتتاحية', summary.opening)}
            ${stat('الحركات الواردة', summary.cashIn)}
            ${stat('الحركات الصادرة', summary.cashOut)}
            ${stat('الرصيد المحسوب', summary.cashBalance)}
          </div>
          <h3>الديون والمستحقات</h3>
          <div class="stats">
            ${stat('المستحق لكم', summary.receivables)}
            ${stat('المستحق عليكم', summary.payables)}
          </div>
          ${supply}
          ${summary.warnings.length
            ? '<p class="notice warn">تحذير: توجد تسويات تتجاوز مبلغ المستحق.</p>'
            : ''}
        </section>`;
    }).join('');

    return `
      <div class="section-header">
        <h2>الملخص المالي المتقدم</h2>
      </div>
      <div class="notice">
        يعرض القيم المسجلة في مساحة العمل الحالية فقط،
        دون تحويل بين العملات ودون افتراض أن البيع تحصيل نقدي
        أو أن الشراء دفعة نقدية.
      </div>
      ${content}
      <div class="notice warn">
        هذا ملخص أولي للمراجعة، وليس ميزانية عمومية
        أو كشف أرباح وخسائر محاسبيًا معتمدًا.
        العمليات غير المرتبطة لا تتم مطابقتها تلقائيًا.
      </div>`;
  }

  const originalListPage = listPage;

  listPage = function() {
    if (state.page === 'financialOverview') {
      return renderFinancialOverview();
    }
    return originalListPage();
  };
})();
