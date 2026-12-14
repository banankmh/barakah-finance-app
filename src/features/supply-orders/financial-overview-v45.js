'use strict';

(() => {
  titleMap.financialOverview = 'ملخص فلوسنا';

  const nav = document.createElement('button');
  nav.dataset.page = 'financialOverview';
  nav.innerHTML = '▥ <span>ملخص فلوسنا</span>';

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
      const matching = BarakahReconciliation.analyse(data, currency);
      const matchingDetails = matching.issues.slice(0, 20).map(issue =>
        `<p class="muted">${escapeHTML(issue.message)} — ${escapeHTML(issue.ref)}</p>`
      ).join('');
      const matchingView = `
        <h3>فحص الدفعات والديون</h3>
        <p>دفعات مرتبطة بديون: ${matching.settlementCount}</p>
        <p>فلوس دخلت أو طلعت بدون ربط بدين:
          ${matching.unlinked}
        </p>
        <p>أمور تحتاج انتباه: ${matching.issues.length}</p>
        ${matchingDetails}
        ${matching.issues.length > 20
          ? '<p class="muted">توجد ملاحظات إضافية غير معروضة.</p>' : ''}
        <p class="muted tiny">
          الحركات غير المرتبطة ليست خطأ بالضرورة؛
          فقد تكون مصروفات أو إيرادات عادية.
        </p>`;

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
            ${stat('قيمة البضاعة بسعر البيع', summary.supplyRevenue)}
            ${stat('تكلفة شراء البضاعة', summary.supplyPurchases)}
            ${stat('الربح المبدئي', summary.estimatedProfit)}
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
          <h3>الفلوس اللي دخلت وطلعت</h3>
          <div class="stats">
            ${stat('رصيد البداية', summary.opening)}
            ${stat('فلوس دخلت', summary.cashIn)}
            ${stat('فلوس طلعت', summary.cashOut)}
            ${stat('الرصيد حسب السجلات', summary.cashBalance)}
          </div>
          <h3>الفلوس إلنا وعلينا</h3>
          <div class="stats">
            ${stat('فلوس إلنا عند الناس', summary.receivables)}
            ${stat('فلوس علينا للناس', summary.payables)}
          </div>
          ${matchingView}
          ${supply}
          ${summary.warnings.length
            ? '<p class="notice warn">تحذير: توجد تسويات تتجاوز مبلغ المستحق.</p>'
            : ''}
        </section>`;
    }).join('');

    return `
      <div class="section-header">
        <h2>ملخص فلوسنا</h2>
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
