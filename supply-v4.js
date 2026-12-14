
'use strict';

// BARAKAH V4 — Supply Orders & Purchase Batches
// Works with existing app.js and Supabase tables.

titleMap.supply = 'البضاعة والأرباح';
tables.push('supply_order_items', 'supply_purchase_batches');

const supplyNav = document.createElement('button');
supplyNav.dataset.page = 'supply';
supplyNav.innerHTML = '▤ <span>البضاعة والأرباح</span>';

const projectsNav = document.querySelector(
  '#nav button[data-page="projects"]'
);

if (projectsNav) projectsNav.after(supplyNav);
else document.querySelector('#nav').append(supplyNav);

supplyNav.onclick = () => {
  if (state.workspace?.kind !== 'work') {
    toast('هذه الصفحة مخصصة لمساحة الشغل.');
    return;
  }
  goPage('supply');
};

function supplyProfitPage() {
  if (state.workspace?.kind !== 'work') {
    return '<div class="panel empty">اختاري مساحة الشغل.</div>';
  }

  const items = list('supply_order_items');
  const batches = list('supply_purchase_batches');
  const projects = list('projects');
  const parties = list('parties');

  const rows = items.map(item => {
    const related = batches.filter(
      batch => batch.order_item_id === item.id
    );

    const { average, delivered, revenue, profit } =
      BarakahSupplyProfit.calculate(item, related);

    const batchDetails = related.map(batch => `
      <div style="padding:6px 0;font-size:13px">
        ${escapeHTML(batch.purchased_on)} —
        ${escapeHTML(nameOf(parties, batch.supplier_id))} —
        ${Number(batch.quantity)} ×
        ${money(batch.purchase_unit_price, batch.currency)}
        ${isEditable() ? `<button class="btn"
          data-action="editSupplyBatch" data-id="${batch.id}">
          تعديل الدفعة
        </button>` : ''}
      </div>
    `).join('');

    return `
      <div class="panel" style="margin-bottom:16px">
        <div class="section-header">
          <div>
            <h2>${escapeHTML(item.item_name)}</h2>
            <small>
              ${escapeHTML(nameOf(projects, item.project_id))}
              — ${escapeHTML(item.currency)}
            </small>
          </div>
          ${isEditable() ? `<button class="btn"
            data-action="editSupplyItem" data-id="${item.id}">
            تعديل البضاعة
          </button>` : ''}
          ${isEditable() ? `<button class="btn primary"
            data-action="supplyBatch"
            data-item="${item.id}">
            + عملية شراء
          </button>` : ''}
        </div>

        <div class="stats">
          <div class="stat">
            <span class="tag">الكمية اللي سلمناها</span>
            <strong>${delivered}</strong>
          </div>
          <div class="stat">
            <span class="tag">متوسط تكلفة القطعة</span>
            <strong>
              ${average === null ? 'غير متوفرة' :
                money(average, item.currency)}
            </strong>
          </div>
          <div class="stat">
            <span class="tag">قيمة البضاعة بسعر البيع</span>
            <strong>${money(revenue, item.currency)}</strong>
          </div>
          <div class="stat">
            <span class="tag">الربح المبدئي</span>
            <strong>
              ${profit === null ? 'تكلفة غير مكتملة' :
                money(profit, item.currency)}
            </strong>
          </div>
        </div>

        <h3>مرات شراء البضاعة</h3>
        ${batchDetails || '<p>لا توجد دفعات شراء مسجلة.</p>'}

        ${item.is_nonprofit ?
          '<p class="muted">هذا الصنف محدد كبند بدون ربح.</p>' : ''}

        <p class="muted tiny">
          هذا ربح مبدئي، ولا يشمل المصاريف
          الإضافية أو حساب التحصيلات النقدية.
        </p>
      </div>
    `;
  }).join('');

  return `
    <div class="section-header">
      <h2>البضاعة اللي بنشتغل فيها</h2>
      ${isEditable() ? `<button class="btn primary" data-action="supplyItem">
        + إضافة بضاعة
      </button>` : ''}
    </div>
    <div class="notice">
      لكل صنف سعر بيع مستقل. يمكنك تسجيل عدة دفعات شراء
      بأسعار مختلفة. تسجيل الدفعة هنا لا يسجل صرفًا نقديًا.
    </div>
    ${rows || `
      <div class="panel empty">
        لا توجد أصناف بعد. أنشئي مشروع توريد أولًا،
        ثم اضغطي إضافة بضاعة.
      </div>
    `}
  `;
}

const previousListPage = listPage;

listPage = function () {
  if (state.page === 'supply') return supplyProfitPage();
  return previousListPage();
};

const previousEditorSchema = editorSchema;

editorSchema = function (action) {
  const ws = workspace();

  if (action === 'supplyItem') {
    return {
      title: 'إضافة بضاعة توريد',
      fields: [
        field('project_id', 'طلب التوريد', 'select',
          options(list('projects'), 'اختاري المشروع').slice(1)),
        field('item_name', 'اسم الصنف'),
        field('unit', 'الوحدة', 'text', null,
          { default: 'قطعة' }),
        field('planned_quantity', 'الكمية المطلوبة منّا',
          'number', null, { step: '0.001' }),
        field('delivered_quantity', 'الكمية اللي سلمناها',
          'number', null, { default: '0', step: '0.001' }),
        field('selling_unit_price', 'سعر بيع القطعة',
          'number', null, { step: '0.01' })
      ],
      save: async v => {
        const project = list('projects').find(
          x => x.id === v.project_id
        );

        if (!project) throw Error('اختاري مشروعًا صحيحًا');

        const { planned, delivered, sellingPrice } =
          BarakahSupplyValidation.validateItem(v);

        return insert('supply_order_items', {
          workspace_id: ws,
          project_id: project.id,
          item_name: v.item_name.trim(),
          unit: v.unit,
          planned_quantity: planned,
          delivered_quantity: delivered,
          selling_unit_price: sellingPrice,
          currency: project.currency,
          created_by: state.session.user.id
        });
      }
    };
  }

  if (action === 'supplyBatch') {
    const itemId = window.barakahSelectedSupplyItem;

    return {
      title: 'تسجيل عملية شراء',
      fields: [
        field('purchased_on', 'تاريخ الشراء', 'date',
          null, { default: iso() }),
        field('supplier_id', 'المورد', 'select',
          options(list('parties')), { required: false }),
        field('quantity', 'الكمية المشتراة', 'number',
          null, { step: '0.001' }),
        field('purchase_unit_price', 'سعر شراء القطعة',
          'number', null, { step: '0.01' }),
        field('receipt_ref', 'رقم الفاتورة', 'text',
          null, { required: false })
      ],
      save: async v => {
        const item = list('supply_order_items').find(
          x => x.id === itemId
        );

        if (!item) throw Error('لم يتم العثور على الصنف');

        const { quantity, unitPrice } =
          BarakahSupplyValidation.validateBatch(v);

        return insert('supply_purchase_batches', {
          workspace_id: ws,
          order_item_id: item.id,
          supplier_id: v.supplier_id || null,
          purchased_on: v.purchased_on,
          quantity,
          purchase_unit_price: unitPrice,
          currency: item.currency,
          receipt_ref: v.receipt_ref || null,
          created_by: state.session.user.id
        });
      }
    };
  }

  return previousEditorSchema(action);
};


const previousBindContent = bindContent;

bindContent = function () {
  previousBindContent();

  document.querySelectorAll('[data-action="supplyBatch"]')
    .forEach(button => {
      button.onclick = () => {
        window.barakahSelectedSupplyItem = button.dataset.item;

        openEditor('supplyBatch');

        // المورد اختياري، ولا يجب منع الحفظ بدونه
        const supplierField =
          document.querySelector(
            '#editor select[name="supplier_id"]'
          );

        if (supplierField) {
          supplierField.required = false;
          supplierField.value = '';
          supplierField.removeAttribute('required');
        }
      };
    });
};


const previousRender = render;

render = function () {
  if (state.workspace?.kind !== 'work' && state.page === 'supply') {
    state.page = 'dashboard';
  }

  supplyNav.hidden = state.workspace?.kind !== 'work';
  previousRender();
};
