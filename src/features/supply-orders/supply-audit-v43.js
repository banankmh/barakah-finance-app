'use strict';

// Read-only supply audit history. Permissions enforced by Supabase RLS.
(() => {
  titleMap.supplyAudit = 'سجل تعديلات التوريد';

  const nav = document.createElement('button');
  nav.dataset.page = 'supplyAudit';
  nav.innerHTML = '◷ <span>سجل تعديلات التوريد</span>';
  supplyNav.after(nav);

  // Open the audit page when the navigation button is clicked.
  nav.onclick = () => {
    if (state.workspace?.kind !== 'work') {
      toast('هذه الصفحة مخصصة لمساحة الشغل.');
      return;
    }
    goPage('supplyAudit');
  };

  const audit = {
    workspaceId: null,
    rows: [],
    loading: false,
    error: ''
  };

  function formatValue(value, key, currency) {
    if (value === null || value === undefined || value === '') {
      return '—';
    }
    if (typeof value === 'boolean') {
      return value ? 'نعم' : 'لا';
    }
    if (key.includes('price')) {
      return escapeHTML(money(value, currency || 'ILS'));
    }
    if (key === 'supplier_id') {
      return escapeHTML(
        nameOf(list('parties'), value) !== '—'
          ? nameOf(list('parties'), value)
          : short(value)
      );
    }
    return escapeHTML(String(value));
  }

  function auditPage() {
    if (state.workspace?.kind !== 'work') {
      return '<div class="panel empty">اختاري مساحة الشغل.</div>';
    }

    const current = audit.workspaceId === workspace();
    const rows = current ? audit.rows : [];

    const entries = rows.map(entry => {
      const changes = BarakahAuditDiff.changedFields(entry);
      const before = entry.old_data || {};
      const after = entry.new_data || {};
      const currency = after.currency || before.currency || 'ILS';

      const item = entry.source_table === 'supply_order_items'
        ? list('supply_order_items').find(x => x.id === entry.record_id)
        : list('supply_order_items').find(
            x => x.id === (after.order_item_id || before.order_item_id)
          );

      const recordName = entry.source_table === 'supply_order_items'
        ? (item?.item_name || before.item_name || short(entry.record_id))
        : (item?.item_name || 'دفعة شراء');

      const typeLabel = entry.source_table === 'supply_order_items'
        ? 'تعديل صنف'
        : 'تعديل دفعة شراء';

      const actor = entry.actor_id === state.session?.user?.id
        ? 'أنتِ'
        : short(entry.actor_id);

      const date = new Date(entry.changed_at).toLocaleString(
        'ar', { dateStyle: 'medium', timeStyle: 'short' }
      );

      const details = changes.map(change => `
        <div style="padding:8px 0;border-bottom:1px solid #e5e7eb">
          <strong>${escapeHTML(change.label)}</strong>
          <div style="font-size:13px">
            <span>من: ${formatValue(change.before, change.key, currency)}</span>
            <span> ← </span>
            <span>إلى: ${formatValue(change.after, change.key, currency)}</span>
          </div>
        </div>
      `).join('');

      return `
        <article class="panel" style="margin-bottom:12px">
          <div class="section-header">
            <div>
              <h3>${escapeHTML(typeLabel)} — ${escapeHTML(recordName)}</h3>
              <small>${escapeHTML(date)} | المستخدم: ${escapeHTML(actor)}</small>
            </div>
          </div>
          ${details || '<p class="muted">لا توجد تغييرات في الحقول المعروضة.</p>'}
        </article>
      `;
    }).join('');

    return `
      <div class="section-header">
        <h2>سجل تعديلات التوريد</h2>
        <button class="btn" type="button" id="auditReload">
          تحديث السجل
        </button>
      </div>
      <div class="notice">
        يعرض آخر 100 تعديل في مساحة العمل الحالية، للقراءة فقط.
        لا يمكن تعديل سجل التدقيق من هذه الصفحة.
      </div>
      ${audit.loading ? '<div class="panel">جارٍ تحميل السجل...</div>' : ''}
      ${audit.error ? `<div class="panel empty">${escapeHTML(audit.error)}</div>` : ''}
      ${!audit.loading && !audit.error
        ? entries || '<div class="panel empty">لا توجد تعديلات مسجلة.</div>'
        : ''}
    `;
  }

  async function loadAudit() {
    if (audit.loading || !workspace()) return;

    const currentWorkspace = workspace();
    audit.loading = true;
    audit.error = '';

    if (state.page === 'supplyAudit') render();

    try {
      const query = new URLSearchParams({
        select: 'id,source_table,record_id,actor_id,changed_at,old_data,new_data',
        workspace_id: 'eq.' + currentWorkspace,
        order: 'changed_at.desc',
        limit: '100'
      });

      const result = await api(
        '/rest/v1/supply_change_audit?' + query
      );

      if (workspace() !== currentWorkspace) return;

      audit.rows = Array.isArray(result) ? result : [];
      audit.workspaceId = currentWorkspace;
    } catch (error) {
      if (workspace() !== currentWorkspace) return;

      audit.rows = [];
      audit.workspaceId = currentWorkspace;
      audit.error = 'تعذر تحميل السجل: ' + errMessage(error);
    } finally {
      audit.loading = false;
      if (state.page === 'supplyAudit') render();
    }
  }

  const oldListPage = listPage;

  listPage = function() {
    return state.page === 'supplyAudit'
      ? auditPage()
      : oldListPage();
  };

  const oldBindContent = bindContent;

  bindContent = function() {
    oldBindContent();

    if (state.page !== 'supplyAudit') return;

    const reload = document.querySelector('#auditReload');
    if (reload) {
      reload.onclick = () => { void loadAudit(); };
    }

    if (audit.workspaceId !== workspace() && !audit.loading) {
      void loadAudit();
    }
  };

  const oldRender = render;

  render = function() {
    if (state.workspace?.kind !== 'work' &&
        state.page === 'supplyAudit') {
      state.page = 'dashboard';
    }

    nav.hidden = state.workspace?.kind !== 'work';
    oldRender();
  };
})();
