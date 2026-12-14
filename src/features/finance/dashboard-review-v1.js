'use strict';

(() => {
  const originalListPage = listPage;

  function reviewDashboard() {
    if (state.workspace?.kind !== 'work') return '';

    const notes = list('import_review_notes');
    const imdad = notes.filter(n =>
      String(n.source_key || '').startsWith('imdad-2026-12-')
    );
    const pending = notes.filter(n =>
      n.review_status !== 'مؤكد'
    );
    const finalRecord = imdad.find(n =>
      n.source_key === 'imdad-2026-12-20'
    );

    const value = finalRecord?.amount == null
      ? 'غير متوفر'
      : money(finalRecord.amount, finalRecord.currency || 'ILS');

    const unpaid = list('obligations').filter(o =>
      o.direction === 'payable' && obligationOpen(o) > 0
    ).length;

    const dueToUs = list('obligations').filter(o =>
      o.direction === 'receivable' && obligationOpen(o) > 0
    ).length;

    return `
      <section class="panel" style="margin-bottom:18px">
        <div class="section-header">
          <h2>وضع فلوسنا وشغلنا</h2>
          <span class="muted">ملخص سريع</span>
        </div>

        <div class="notice warn">
          <strong>الخط الأخضر: لم يُحسب بعد</strong>
          <p>
            قبل معرفة الفلوس الخاصة وأموال المؤسسات
            والديون غير المسجلة، لا يمكن تحديد
            مبلغ آمن للصرف.
          </p>
        </div>

        <div class="stats">
          <div class="stat">
            <span class="tag">ملاحظات تنتظر المراجعة</span>
            <strong>${pending.length}</strong>
            <small>ليست حركات نقدية معتمدة</small>
          </div>
          <div class="stat">
            <span class="tag">حركات مالية مسجلة</span>
            <strong>${list('transactions').length}</strong>
            <small>كل الفترات</small>
          </div>
          <div class="stat">
            <span class="tag">ديون علينا مسجلة</span>
            <strong>${unpaid}</strong>
            <small>عدد الديون المفتوحة فقط</small>
          </div>
          <div class="stat">
            <span class="tag">ديون إلنا مسجلة</span>
            <strong>${dueToUs}</strong>
            <small>عدد المستحقات المفتوحة فقط</small>
          </div>
        </div>
      </section>

      <section class="panel" style="margin-bottom:18px">
        <div class="section-header">
          <h2>مؤسسة إمداد — فراس</h2>
          <button type="button" class="btn"
            data-pagegoto="reviewNotes">
            مراجعة المعاملات
          </button>
        </div>

        <div class="stats">
          <div class="stat">
            <span class="tag">البنود المحفوظة</span>
            <strong>${imdad.length}</strong>
            <small>قابلة للمراجعة والتعديل</small>
          </div>
          <div class="stat">
            <span class="tag">الرصيد الختامي المكتوب لصالح إمداد</span>
            <strong>${escapeHTML(value)}</strong>
            <small>
              من الملاحظة الأصلية، وليس رصيد البنك
            </small>
          </div>
        </div>

        <p class="muted">
          هذه البيانات تجريبية وتحتاج مراجعة زوجك.
          لن تُضاف للأرباح أو النقد تلقائيًا.
        </p>
      </section>
    `;
  }

  listPage = function() {
    const existing = originalListPage();
    if (state.page !== 'dashboard') return existing;
    return reviewDashboard() + existing;
  };
})();
