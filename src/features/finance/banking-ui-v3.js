'use strict';

(() => {
  titleMap.debtDetails = 'تفاصيل الدين';

  const oldPage = listPage;
  const oldBind = bindContent;

  let selectedDebt = null;
  const esc = value => escapeHTML(String(value ?? ''));

  function debtDetails() {
    const debt = list('obligations')
      .find(x => x.id === selectedDebt);

    if (!debt) {
      return `<section class="panel">
        <h2>اختاري دينًا من القائمة</h2>
        <button class="btn" data-pagegoto="obligations">
          العودة للديون
        </button>
      </section>`;
    }

    const party = nameOf(list('parties'), debt.party_id);
    const linked = list('obligation_settlements')
      .filter(s => s.obligation_id === debt.id);

    const remaining = obligationOpen(debt);
    const paid = Number(debt.original_amount) - remaining;
    const isImdad = debt.description?.includes(
      'IMDAD-2026-12-10-FINAL'
    );

    const notes = isImdad
      ? list('import_review_notes')
        .filter(x => String(x.source_key || '')
          .startsWith('imdad-2026-12-'))
        .sort((a,b) => a.source_key.localeCompare(b.source_key))
      : [];

    return `
      <div class="bank-detail">
        <button class="btn quiet"
          data-pagegoto="obligations">رجوع لكل الديون</button>

        <section class="bank-debt-hero">
          <div>
            <span class="bank-overline">كشف الحساب</span>
            <h2>${esc(party)}</h2>
            <p>${debt.direction === 'payable'
              ? 'مبلغ علينا لهذه الجهة'
              : 'مبلغ إلنا عند هذه الجهة'}</p>
          </div>
          <div>
            <span class="bank-overline">المبلغ المتبقي</span>
            <strong>${esc(money(remaining, debt.currency))}</strong>
          </div>
        </section>

        <div class="bank-detail-grid">
          <div class="bank-mini">
            <span>المبلغ الأصلي</span>
            <strong>${esc(money(debt.original_amount, debt.currency))}</strong>
          </div>
          <div class="bank-mini">
            <span>المبلغ المرتبط بدفعات</span>
            <strong>${esc(money(paid, debt.currency))}</strong>
          </div>
          <div class="bank-mini">
            <span>موعد الدفع</span>
            <strong>${esc(debt.due_on || 'غير محدد')}</strong>
          </div>
        </div>

        <section class="panel">
          <h3>سبب الدين والملاحظات</h3>
          <p>${esc(debt.description)}</p>
          ${isImdad ? `
            <div class="notice warn">
              هذا رصيد تسوية من ملاحظات إمداد.
              يحتاج مراجعة زوجك قبل اعتباره حسابًا نهائيًا.
              لم نسجل مقابله صرفًا بنكيًا جديدًا.
            </div>
            <button class="btn"
              data-pagegoto="reviewNotes">
              مراجعة ملاحظات إمداد الأصلية
            </button>
          ` : ''}
        </section>

        <section class="panel">
          <h3>الدفعات المرتبطة بهذا الدين</h3>
          ${linked.length ? `
            <div class="bank-detail-list">
              ${linked.map(s => `
                <div>
                  <span>دفعة مرتبطة</span>
                  <strong>${esc(money(s.amount, debt.currency))}</strong>
                </div>
              `).join('')}
            </div>` :
            '<p class="muted">لا توجد دفعات مرتبطة بهذا الدين بعد.</p>'}
        </section>

        ${isImdad ? `
          <section class="panel">
            <h3>البنود المستوردة من ملاحظات إمداد</h3>
            <p class="muted">
              هذه تفاصيل مرجعية، وليست ديونًا إضافية.
            </p>
            <div class="bank-detail-list">
              ${notes.map(n => `
                <div>
                  <span>
                    ${esc(n.item_date || 'تاريخ غير محدد')}
                    — ${esc(n.item_text)}
                  </span>
                  <strong>${n.amount == null
                    ? '—'
                    : esc(money(n.amount, n.currency || 'ILS'))}</strong>
                </div>
              `).join('')}
            </div>
          </section>` : ''}
      </div>`;
  }

  function debtList() {
    const currency = state.currency;
    const debts = list('obligations')
      .filter(o => o.currency === currency);

    const payables = debts.filter(o => o.direction === 'payable');
    const receivables = debts.filter(o => o.direction === 'receivable');

    const total = items => items.reduce(
      (sum,o) => sum + Math.max(0,obligationOpen(o)), 0
    );

    const rows = debts.map(o => {
      const party = nameOf(list('parties'), o.party_id);
      const isReview = o.description?.includes(
        'IMDAD-2026-12-10-FINAL'
      );
      return `
        <div class="bank-debt-row">
          <div>
            <strong>${esc(party)}</strong>
            <span>${o.direction === 'payable'
              ? 'علينا'
              : 'إلنا'}${isReview ? ' · بحاجة لمراجعة' : ''}</span>
          </div>
          <div class="bank-debt-amount">
            <strong>${esc(money(
              Math.max(0,obligationOpen(o)), o.currency
            ))}</strong>
            <button type="button" class="mini-btn"
              data-debt-detail="${esc(o.id)}">
              كشف الحساب
            </button>
          </div>
        </div>`;
    }).join('');

    return `
      <div class="bank-debts">
        <div class="bank-page-head">
          <div>
            <h2>الفلوس إلنا وعلينا</h2>
            <p>كل الجهات والديون في مكان واحد</p>
          </div>
          <button class="btn primary"
            data-action="obligation">+ دين جديد</button>
        </div>

        <label class="bank-currency-label">
          العملة
          <select id="bankDebtCurrency">
            ${['ILS','USD','JOD'].map(c => `
              <option value="${c}" ${c === currency
                ? 'selected' : ''}>${c}</option>`).join('')}
          </select>
        </label>

        <div class="bank-detail-grid">
          <div class="bank-mini">
            <span>إجمالي الديون علينا</span>
            <strong>${esc(money(total(payables),currency))}</strong>
          </div>
          <div class="bank-mini">
            <span>إجمالي الديون إلنا</span>
            <strong>${esc(money(total(receivables),currency))}</strong>
          </div>
        </div>

        <section class="panel">
          <h3>كشوف الجهات</h3>
          ${rows || '<p class="muted">لا توجد ديون بهذه العملة.</p>'}
        </section>
      </div>`;
  }

  listPage = function() {
    if (state.page === 'debtDetails') return debtDetails();
    if (state.page === 'obligations') return debtList();
    return oldPage();
  };

  bindContent = function() {
    oldBind();

    if (state.page === 'obligations') {
      const currency = document.querySelector('#bankDebtCurrency');
      if (currency) currency.onchange = () => {
        state.currency = currency.value;
        render();
      };

      document.querySelectorAll('[data-debt-detail]')
        .forEach(btn => btn.onclick = () => {
          selectedDebt = btn.dataset.debtDetail;
          goPage('debtDetails');
        });

      const add = document.querySelector(
        '.bank-debts [data-action="obligation"]'
      );
      if (add) add.onclick = () => openEditor('obligation');
    }
  };

  const styles = document.createElement('style');
  styles.textContent = `
    /* Banking-inspired design for Barakah */
    #content{max-width:1280px;margin-inline:auto}
    .bh-home,.bank-debts,.bank-detail{gap:20px}
    .bh-top h2,.bank-page-head h2{
      font-size:clamp(25px,3vw,32px);letter-spacing:-.6px}
    .bh-top p,.bank-page-head p{margin:5px 0;color:#69817c}
    .bh-safe{
      background:linear-gradient(120deg,#123f37,#19745f)!important;
      color:#fff!important;border:0!important;
      box-shadow:0 14px 32px rgba(12,58,49,.15);
      border-radius:22px!important;min-height:175px;
      justify-content:center
    }
    .bh-safe strong{color:#fff;font-size:clamp(26px,4vw,42px)}
    .bh-safe p{color:#d7f0e7!important}
    .bh-safe .mini-btn{
      background:rgba(255,255,255,.14)!important;
      color:white!important;border-color:rgba(255,255,255,.25)!important
    }
    .bh-card,.bh-imdad,.bank-mini,.bank-debt-hero{
      border-radius:20px!important;
      box-shadow:0 5px 22px rgba(26,55,49,.035)
    }
    .bh-card{padding:23px!important;min-height:145px}
    .bh-card .bh-number{color:#123f37}
    .bh-card .mini-btn{
      border:0;background:#eff5f2;color:#176b55;
      padding:7px 15px;border-radius:10px
    }
    .bh-imdad{border-inline-start:4px solid #2d8d74!important}
    .bh-actions{justify-content:flex-start}
    .bh-actions .btn{border-radius:13px}
    .bank-page-head{display:flex;align-items:center;
      justify-content:space-between;gap:12px;flex-wrap:wrap}
    .bank-detail-grid{display:grid;
      grid-template-columns:repeat(auto-fit,minmax(190px,1fr));
      gap:13px;margin:16px 0}
    .bank-mini{background:white;border:1px solid #e0e9e6;
      padding:20px;display:grid;gap:10px}
    .bank-mini span{font-size:12px;color:#647d77}
    .bank-mini strong{font-size:clamp(18px,2vw,25px);color:#123f37}
    .bank-currency-label{display:flex;align-items:center;gap:12px}
    .bank-debt-row,.bank-detail-list>div{
      display:flex;justify-content:space-between;align-items:center;
      gap:14px;padding:17px 4px;border-bottom:1px solid #e7eeea
    }
    .bank-debt-row>div:first-child{display:grid;gap:6px}
    .bank-debt-row span{font-size:12px;color:#738681}
    .bank-debt-amount{display:grid;justify-items:end;gap:9px}
    .bank-debt-amount strong{font-size:18px}
    .bank-debt-hero{background:#123f37;color:white;
      padding:28px;display:flex;justify-content:space-between;
      gap:18px;align-items:center;flex-wrap:wrap}
    .bank-debt-hero h2{font-size:28px;margin:6px 0}
    .bank-debt-hero p{color:#c6e2d8}
    .bank-debt-hero strong{font-size:clamp(24px,3vw,34px)}
    .bank-overline{color:#c6e2d8;font-size:12px}
    .bank-detail-list{max-height:420px;overflow:auto}
    .bank-detail-list>div>span{overflow-wrap:anywhere}
    .bank-detail-list>div>strong{white-space:nowrap}
    .bank-detail .panel{margin-top:16px}
    @media(max-width:600px){
      .bh-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
      .bh-card{min-height:130px;padding:14px!important}
      .bh-card .bh-number{font-size:19px}
      .bank-detail-grid{grid-template-columns:1fr 1fr}
      .bank-debt-hero{padding:21px}
    }
  `;
  document.head.append(styles);
})();
