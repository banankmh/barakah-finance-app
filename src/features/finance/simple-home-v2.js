'use strict';

(() => {
  if (!tables.includes('import_review_notes')) {
    tables.push('import_review_notes');
  }

  const oldListPage = listPage;
  const oldBind = bindContent;

  const e = value => escapeHTML(String(value ?? ''));

  function homeCard(title, value, hint, page) {
    return `
      <article class="bh-card">
        <span class="bh-label">${e(title)}</span>
        <strong class="bh-number">${e(value)}</strong>
        <small>${e(hint)}</small>
        <button type="button" class="mini-btn"
          data-pagegoto="${page}">التفاصيل</button>
      </article>`;
  }

  function simpleHome() {
    const currency = state.currency;
    const debts = list('obligations')
      .filter(x => x.currency === currency);

    const debtAmount = debts
      .filter(x => x.direction === 'payable')
      .reduce((s, x) => s + Math.max(0, obligationOpen(x)), 0);

    const owedAmount = debts
      .filter(x => x.direction === 'receivable')
      .reduce((s, x) => s + Math.max(0, obligationOpen(x)), 0);

    const notes = list('import_review_notes');
    const pending = notes.filter(x => x.review_status !== 'مؤكد');

    const imdad = notes.find(x =>
      x.source_key === 'imdad-2026-12-20'
    );

    const imdadValue = imdad?.amount == null
      ? 'غير متوفر'
      : money(imdad.amount, imdad.currency || 'ILS');

    return `
      <div class="bh-home">
        <div class="bh-top">
          <div>
            <h2>وضع فلوسنا</h2>
            <p>كل المهم في مكان واحد</p>
          </div>
          <label>
            العملة
            <select id="bhCurrency">
              ${['ILS','USD','JOD'].map(c =>
                `<option value="${c}"
                  ${c === currency ? 'selected' : ''}>
                  ${c}
                </option>`
              ).join('')}
            </select>
          </label>
        </div>

        <section class="bh-safe">
          <span>الخط الأخضر — المسموح نصرفه</span>
          <strong>غير محسوب بعد</strong>
          <p>
            بنحتاج نتأكد من الأموال الخاصة،
            وفلوس المؤسسات، والالتزامات.
          </p>
          <button type="button" class="mini-btn"
            data-pagegoto="accounts">
            تفاصيل الحسابات
          </button>
        </section>

        <div class="bh-grid">
          ${homeCard(
            'علينا للناس',
            money(debtAmount, currency),
            'ديون مسجلة في بركة فقط',
            'obligations'
          )}
          ${homeCard(
            'إلنا عند الناس',
            money(owedAmount, currency),
            'مستحقات مسجلة في بركة فقط',
            'obligations'
          )}
          ${homeCard(
            'فلوسنا الخاصة',
            'غير محددة',
            'الحساب البنكي قد يحتوي أموال مؤسسات',
            'accounts'
          )}
          ${homeCard(
            'معاملات تحتاج مراجعة',
            String(pending.length),
            'غير محتسبة ضمن الرصيد',
            'reviewNotes'
          )}
        </div>

        ${state.workspace?.kind === 'work' && imdad ? `
          <section class="bh-imdad">
            <div>
              <h3>مؤسسة إمداد — فراس</h3>
              <p>
                الرصيد المكتوب لصالح المؤسسة:
                <strong>${e(imdadValue)}</strong>
              </p>
              <small>
                قيد المراجعة، غير مسجل كدين معتمد.
              </small>
            </div>
            <button type="button" class="btn"
              data-pagegoto="reviewNotes">
              كشف التفاصيل
            </button>
          </section>
        ` : ''}

        <div class="bh-actions">
          <button type="button" class="btn"
            data-pagegoto="transactions">
            الحركات المالية
          </button>
          <button type="button" class="btn"
            data-pagegoto="obligations">
            كل الديون
          </button>
          <button type="button" class="btn"
            data-pagegoto="reports">
            التقارير
          </button>
        </div>
      </div>
    `;
  }

  listPage = function() {
    if (state.page === 'dashboard' && state.workspace) {
      return simpleHome();
    }
    return oldListPage();
  };

  bindContent = function() {
    oldBind();
    if (state.page !== 'dashboard') return;

    const select = document.querySelector('#bhCurrency');
    if (select) {
      select.onchange = () => {
        state.currency = select.value;
        render();
      };
    }
  };

  const style = document.createElement('style');
  style.textContent = `
    .bh-home{display:grid;gap:18px}
    .bh-top{display:flex;justify-content:space-between;
      align-items:center;gap:12px;flex-wrap:wrap}
    .bh-top h2{margin:0}
    .bh-top p,.bh-imdad p{color:#718b88;margin:5px 0}
    .bh-top label{display:grid;gap:4px;font-size:12px}
    .bh-safe{border:1px solid #b8daca;border-radius:18px;
      padding:24px;background:#eff8f2;display:grid;gap:9px;
      color:#174c3a}
    .bh-safe strong{font-size:clamp(22px,3vw,34px)}
    .bh-safe p{margin:0;font-size:13px}
    .bh-safe button{justify-self:start}
    .bh-grid{display:grid;
      grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
    .bh-card{border:1px solid #e0e9e6;background:white;
      border-radius:17px;padding:20px;display:grid;gap:9px}
    .bh-label{font-weight:700}
    .bh-number{font-size:clamp(18px,2.5vw,28px);
      overflow-wrap:anywhere}
    .bh-card small,.bh-imdad small{color:#718b88}
    .bh-card button{justify-self:start}
    .bh-imdad{display:flex;justify-content:space-between;
      gap:16px;align-items:center;flex-wrap:wrap;
      padding:20px;border:1px solid #e0e9e6;
      border-radius:17px;background:white}
    .bh-imdad h3{margin:0}
    .bh-actions{display:flex;gap:9px;flex-wrap:wrap}
    @media(max-width:600px){
      .bh-grid{grid-template-columns:1fr}
      .bh-card{padding:15px}
      .bh-safe{padding:18px}
    }
  `;
  document.head.append(style);
})();
