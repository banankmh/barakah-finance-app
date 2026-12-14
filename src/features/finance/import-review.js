'use strict';

window.BarakahReview = (() => {
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;',
    '"':'&quot;', "'":'&#39;'
  }[c]));

  function page() {
    const rows = list('import_review_notes')
      .slice()
      .sort((a,b) => a.source_key.localeCompare(b.source_key));

    return `
      <section class="panel">
        <div class="section-header">
          <h2>ملاحظات مؤسسة إمداد — فراس</h2>
          <strong>${rows.length} بند</strong>
        </div>
        <div class="notice warn">
          هذه مسودات للمراجعة فقط. لا تدخل في رصيد الصندوق،
          أو الديون، أو المبلغ الآمن للصرف.
        </div>
        ${rows.length ? `
          <div style="overflow-x:auto">
            <table style="width:100%">
              <thead><tr>
                <th>التاريخ</th><th>البيان</th>
                <th>المبلغ</th><th>الحالة</th><th>تعديل</th>
              </tr></thead>
              <tbody>
                ${rows.map(r => `
                  <tr>
                    <td>${esc(r.item_date || 'غير محدد')}</td>
                    <td>
                      <strong>${esc(r.item_text)}</strong>
                      <div class="muted">${esc(r.comment)}</div>
                    </td>
                    <td>${r.amount === null ? '—' :
                      money(r.amount, r.currency || 'ILS')}</td>
                    <td>${esc(r.review_status)}</td>
                    <td><button type="button" class="mini-btn"
                      data-review-id="${esc(r.id)}">تعديل</button></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>` :
          '<p>لا توجد ملاحظات في مساحة العمل هذه.</p>'}
      </section>
      <dialog id="reviewEdit">
        <form id="reviewForm" class="stack">
          <header class="dialog-head">
            <h2>تعديل ملاحظة</h2>
            <button type="button" id="reviewClose"
              class="close">×</button>
          </header>
          <div class="form-grid">
            <label>التاريخ
              <input name="item_date" type="date">
            </label>
            <label>المبلغ
              <input name="amount" type="number" min="0" step="0.01">
            </label>
            <label>العملة
              <select name="currency">
                <option value="">غير محددة</option>
                <option value="ILS">شيكل</option>
                <option value="USD">دولار</option>
                <option value="JOD">دينار</option>
              </select>
            </label>
            <label>حالة المراجعة
              <select name="review_status">
                <option>بحاجة لمراجعة</option>
                <option>مؤكد</option>
                <option>غير واضح</option>
              </select>
            </label>
            <label class="wide">وصف المعاملة
              <textarea name="item_text" required rows="2"></textarea>
            </label>
            <label class="wide">ملاحظات وتصحيحات
              <textarea name="comment" rows="3"></textarea>
            </label>
          </div>
          <footer class="form-footer">
            <button type="button" class="btn quiet"
              id="reviewOriginal">النص الأصلي</button>
            <button type="submit" class="btn primary"
              id="reviewSave">حفظ التعديل</button>
          </footer>
        </form>
      </dialog>`;
  }

  function bind() {
    let current = null;
    const dialog = document.querySelector('#reviewEdit');
    const form = document.querySelector('#reviewForm');
    if (!dialog || !form) return;

    document.querySelectorAll('[data-review-id]').forEach(btn => {
      btn.disabled = !isEditable();
      btn.onclick = () => {
        current = list('import_review_notes')
          .find(x => x.id === btn.dataset.reviewId);
        if (!current) return;

        for (const field of [
          'item_date', 'item_text', 'amount',
          'currency', 'review_status', 'comment'
        ]) {
          form.elements[field].value = current[field] ?? '';
        }
        dialog.showModal();
      };
    });

    document.querySelector('#reviewClose').onclick =
      () => dialog.close();

    document.querySelector('#reviewOriginal').onclick = () => {
      const original = list('import_review_notes')
        .find(x => x.source_original)?.source_original;
      if (original) {
        const w = window.open('', '_blank');
        if (w) {
          const pre = w.document.createElement('pre');
          pre.dir = 'rtl';
          pre.style.whiteSpace = 'pre-wrap';
          pre.textContent = original;
          w.document.body.append(pre);
        } else {
          toast('اسمحي بفتح نافذة لعرض النص الأصلي.');
        }
      } else toast('النص الأصلي غير متوفر.');
    };

    form.onsubmit = async event => {
      event.preventDefault();
      if (!current || !isEditable()) return;

      const ws = workspace();
      const data = new FormData(form);
      const rawAmount = String(data.get('amount')).trim();
      const value = rawAmount === '' ? null : Number(rawAmount);

      if (value !== null &&
          (!Number.isFinite(value) || value < 0)) {
        toast('راجعي المبلغ المدخل.');
        return;
      }

      const text = String(data.get('item_text')).trim();
      if (!text) {
        toast('وصف المعاملة مطلوب.');
        return;
      }

      const payload = {
        item_date: data.get('item_date') || null,
        item_text: text,
        amount: value,
        currency: data.get('currency') || null,
        review_status: data.get('review_status'),
        comment: String(data.get('comment') || ''),
        updated_at: new Date().toISOString()
      };

      const save = document.querySelector('#reviewSave');
      save.disabled = true;

      try {
        const result = await api(
          '/rest/v1/import_review_notes?id=eq.' +
          encodeURIComponent(current.id) +
          '&workspace_id=eq.' + encodeURIComponent(ws),
          {
            method: 'PATCH',
            headers: {Prefer:'return=representation'},
            body: payload
          }
        );
        if (!Array.isArray(result) || result.length !== 1) {
          throw Error('لم يتم تأكيد حفظ التعديل.');
        }

        dialog.close();
        state.tables.import_review_notes =
          await fetchRows('import_review_notes', {workspace_id:ws});

        if (workspace() === ws) render();
        toast('تم حفظ تعديل الملاحظة.');
      } catch (err) {
        toast('تعذر حفظ التعديل: ' + errMessage(err));
      } finally {
        save.disabled = false;
      }
    };
  }

  return {page, bind};
})();


// BARAKAH IMDAD REVIEW — stable page integration.
(() => {
  titleMap.reviewNotes = 'مراجعة معاملات إمداد';

  if (!tables.includes('import_review_notes')) {
    tables.push('import_review_notes');
  }

  const nav = document.querySelector(
    '#nav button[data-page="reviewNotes"]'
  );

  if (nav) {
    nav.onclick = async () => {
      const currentWorkspace = workspace();

      try {
        state.tables.import_review_notes = await fetchRows(
          'import_review_notes',
          { workspace_id: currentWorkspace }
        );

        if (workspace() === currentWorkspace) {
          goPage('reviewNotes');
        }
      } catch (error) {
        toast('تعذر تحميل ملاحظات إمداد: ' + errMessage(error));
      }
    };
  }

  const oldListPage = listPage;

  listPage = function() {
    if (state.page === 'reviewNotes') {
      return window.BarakahReview.page();
    }
    return oldListPage();
  };

  const oldBindContent = bindContent;

  bindContent = function() {
    oldBindContent();
    if (state.page === 'reviewNotes') {
      window.BarakahReview.bind();
    }
  };
})();
