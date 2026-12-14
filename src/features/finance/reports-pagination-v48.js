'use strict';

(() => {
  const previousPage = listPage;
  const previousBind = bindContent;
  const esc = value => escapeHTML(String(value ?? ''));

  let reviewSearch = '';
  let reviewSize = 5;
  let reviewPage = 1;

  // All-time financial position, kept separate from cash movements.
  function financeReport() {
    if (state.workspace?.kind !== 'work') return '';

    const currency = state.currency;
    const notes = list('import_review_notes');
    const items = list('supply_order_items')
      .filter(item => item.currency === currency);
    const batches = list('supply_purchase_batches');

    const debts = list('obligations')
      .filter(item => item.currency === currency);

    const totalDebt = direction => debts
      .filter(item => item.direction === direction)
      .reduce((sum, item) =>
        sum + Math.max(0, obligationOpen(item)), 0);

    let revenue = 0;
    let purchaseCost = 0;
    let profit = 0;
    let incomplete = 0;

    for (const item of items) {
      const related = batches.filter(batch =>
        batch.order_item_id === item.id
      );

      const result = BarakahSupplyProfit.calculate(
        item, related
      );

      revenue += result.revenue;
      purchaseCost += result.totalCost;

      if (result.profit === null) {
        incomplete++;
      } else {
        profit += result.profit;
      }
    }

    const imdad = notes.filter(note =>
      String(note.source_key || '')
        .startsWith('imdad-2026-12-')
    );

    const pending = notes.filter(note =>
      note.review_status !== 'مؤكد'
    );

    const payable = totalDebt('payable');
    const receivable = totalDebt('receivable');

    const metric = (name, value, info) => `
      <div class="v48-metric">
        <span>${esc(name)}</span>
        <strong>${esc(value)}</strong>
        <small>${esc(info)}</small>
      </div>`;

    return `
      <section class="v48-report">
        <div class="v48-heading">
          <div>
            <h2>ملخص كل الحسابات</h2>
            <p>
              الديون والتوريدات والملاحظات،
              منفصلة عن حركة الصندوق.
            </p>
          </div>
          <span>جميع التواريخ · ${esc(currency)}</span>
        </div>

        <h3>الفلوس إلنا وعلينا</h3>
        <div class="v48-grid">
          ${metric(
            'ديون علينا مسجلة',
            money(payable, currency),
            'تشمل إمداد إذا كانت بنفس العملة'
          )}
          ${metric(
            'ديون إلنا مسجلة',
            money(receivable, currency),
            'المتبقي غير المسدد'
          )}
        </div>

        <h3>التوريدات والأرباح التقديرية</h3>
        <div class="v48-grid">
          ${metric(
            'قيمة البيع المتوقعة',
            money(revenue, currency),
            'ليست فلوسًا مقبوضة'
          )}
          ${metric(
            'تكلفة دفعات الشراء',
            money(purchaseCost, currency),
            'ليست بالضرورة مصروفًا نقديًا'
          )}
          ${metric(
            'الربح المبدئي',
            incomplete ? 'تكاليف غير مكتملة'
              : money(profit, currency),
            `${items.length} صنف · الربح تقديري`
          )}
        </div>

        <h3>الملاحظات المستوردة للمراجعة</h3>
        <div class="v48-grid">
          ${metric(
            'بنود إمداد',
            String(imdad.length),
            'تفاصيل مرجعية، لا نضيف قيمتها مرتين'
          )}
          ${metric(
            'بنود تنتظر المراجعة',
            String(pending.length),
            'لم تتحول تلقائيًا لحركات مالية'
          )}
        </div>

        <p class="v48-warning">
          دين إمداد المسجل مأخوذ من التسوية المكتوبة،
          وما زال بحاجة لمراجعة زوجك.
          والأرقام هنا تشمل جميع التواريخ،
          بينما التقرير النقدي أدناه يتبع فترة التقرير المختارة.
        </p>
      </section>
    `;
  }

  listPage = function() {
    if (state.page === 'reports') {
      return financeReport() + previousPage();
    }
    return previousPage();
  };

  // Pagination is display-only: never edits or truncates stored data.
  function paginateReviews() {
    const root = document.querySelector('#content');
    const table = root?.querySelector('table');
    const tbody = table?.querySelector('tbody');

    if (!table || !tbody) return;

    const rows = Array.from(tbody.querySelectorAll('tr'));

    if (!rows.length) return;

    const toolbar = document.createElement('div');
    toolbar.className = 'v48-toolbar';
    toolbar.innerHTML = `
      <label>
        بحث في المعاملات
        <input id="v48-search" type="search"
          placeholder="ابحثي بالاسم أو المبلغ أو التاريخ">
      </label>
      <label>
        عدد البنود في الصفحة
        <select id="v48-size">
          <option value="5">5</option>
          <option value="10">10</option>
          <option value="20">20</option>
        </select>
      </label>
    `;

    const pager = document.createElement('div');
    pager.className = 'v48-pager';
    pager.innerHTML = `
      <button type="button" id="v48-prev"
        class="mini-btn">السابق</button>
      <span id="v48-info"></span>
      <button type="button" id="v48-next"
        class="mini-btn">التالي</button>
    `;

    table.parentElement.before(toolbar);
    table.parentElement.after(pager);

    const search = toolbar.querySelector('#v48-search');
    const size = toolbar.querySelector('#v48-size');
    const previous = pager.querySelector('#v48-prev');
    const next = pager.querySelector('#v48-next');
    const info = pager.querySelector('#v48-info');

    search.value = reviewSearch;
    size.value = String(reviewSize);

    function update() {
      const term = reviewSearch.trim().toLocaleLowerCase();

      const matches = rows.filter(row =>
        row.textContent.toLocaleLowerCase().includes(term)
      );

      const totalPages = Math.max(
        1, Math.ceil(matches.length / reviewSize)
      );

      reviewPage = Math.max(
        1, Math.min(reviewPage, totalPages)
      );

      const start = (reviewPage - 1) * reviewSize;
      const visible = new Set(
        matches.slice(start, start + reviewSize)
      );

      for (const row of rows) {
        row.hidden = !visible.has(row);
        row.style.display = visible.has(row) ? '' : 'none';
      }

      previous.disabled = reviewPage <= 1;
      next.disabled = reviewPage >= totalPages;

      info.textContent = matches.length
        ? `صفحة ${reviewPage} من ${totalPages} · ${matches.length} بند`
        : 'لا توجد نتائج مطابقة';
    }

    search.oninput = () => {
      reviewSearch = search.value;
      reviewPage = 1;
      update();
    };

    size.onchange = () => {
      reviewSize = Number(size.value);
      reviewPage = 1;
      update();
    };

    previous.onclick = () => {
      reviewPage--;
      update();
    };

    next.onclick = () => {
      reviewPage++;
      update();
    };

    update();
  }

  bindContent = function() {
    previousBind();

    if (state.page === 'reviewNotes') {
      paginateReviews();
    }
  };

  const style = document.createElement('style');
  style.textContent = `
    .v48-report {
      background:#fff;
      border:1px solid #e0eae5;
      border-radius:20px;
      padding:24px;
      margin-bottom:22px;
    }
    .v48-heading {
      display:flex;
      align-items:start;
      justify-content:space-between;
      flex-wrap:wrap;
      gap:12px;
      margin-bottom:22px;
    }
    .v48-heading h2 {margin:0 0 7px}
    .v48-heading p,.v48-heading>span {
      color:#748b83;
      font-size:13px;
      margin:0;
    }
    .v48-report h3 {
      font-size:17px;
      margin:22px 0 12px;
    }
    .v48-grid {
      display:grid;
      grid-template-columns:repeat(
        auto-fit,minmax(180px,1fr)
      );
      gap:12px;
    }
    .v48-metric {
      display:grid;
      gap:9px;
      padding:19px;
      border:1px solid #e1ebe6;
      border-radius:16px;
      background:#fafcfb;
    }
    .v48-metric span {
      color:#58786d;
      font-size:13px;
    }
    .v48-metric strong {
      color:#153f34;
      font-size:clamp(19px,2vw,26px);
      overflow-wrap:anywhere;
    }
    .v48-metric small {
      color:#81928c;
    }
    .v48-warning {
      color:#87602d;
      background:#fff6e8;
      border-radius:12px;
      padding:14px;
      font-size:13px;
      line-height:1.8;
      margin:20px 0 0;
    }
    .v48-toolbar {
      display:flex;
      flex-wrap:wrap;
      align-items:end;
      gap:12px;
      margin:18px 0;
    }
    .v48-toolbar label {
      display:grid;
      gap:5px;
      font-size:13px;
      flex:1;
      min-width:170px;
    }
    .v48-toolbar input,
    .v48-toolbar select {
      padding:11px 12px;
      border:1px solid #dce9e2;
      border-radius:11px;
      background:white;
      width:100%;
    }
    .v48-pager {
      display:flex;
      justify-content:center;
      align-items:center;
      gap:16px;
      margin:20px 0;
      flex-wrap:wrap;
    }
    .v48-pager button:disabled {
      opacity:.4;
      cursor:not-allowed;
    }
  `;
  document.head.append(style);
})();
