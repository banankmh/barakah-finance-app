'use strict';

(() => {
  const nav = document.querySelector('#nav');
  const sidebar = document.querySelector('.sidebar');
  const picker = document.querySelector('#workspaceSelect');
  if (!nav || !sidebar || !picker) return;

  const mainPages = [
    ['dashboard', 'الرئيسية'],
    ['transactions', 'الحركات المالية'],
    ['purchases', 'مشترياتنا'],
    ['obligations', 'الفلوس إلنا وعلينا'],
    ['projects', 'الشغل والطلبات'],
    ['reports', 'التقارير']
  ];

  const icons = {
    dashboard: '⌂',
    transactions: '⇄',
    purchases: '▤',
    obligations: '◷',
    projects: '▣',
    reports: '▥'
  };

  const ordered = new Set();

  for (const [page, title] of mainPages) {
    const button = nav.querySelector(
      'button[data-page="' + page + '"]'
    );

    if (!button) continue;

    button.innerHTML =
      icons[page] + ' <span>' + title + '</span>';

    nav.append(button);
    ordered.add(page);
  }

  const more = document.createElement('details');
  more.className = 'v49-more';
  more.innerHTML = `
    <summary>المزيد من التفاصيل</summary>
    <div class="v49-more-links"></div>
  `;

  const extra = more.querySelector('.v49-more-links');

  const names = {
    parties: 'الأشخاص والمؤسسات',
    accounts: 'البنوك والصندوق',
    reviewNotes: 'مراجعة معاملات إمداد',
    financialOverview: 'الملخص المالي المتقدم',
    settings: 'الإعدادات'
  };

  const remainder = Array.from(
    nav.querySelectorAll('button[data-page]')
  ).filter(button => !ordered.has(button.dataset.page));

  for (const button of remainder) {
    const label = names[button.dataset.page];

    if (label) {
      button.innerHTML = '› <span>' + label + '</span>';
    }

    extra.append(button);
  }

  nav.after(more);

  const selectorLabel = picker.previousElementSibling;

  if (selectorLabel?.classList.contains('sidebar-label')) {
    selectorLabel.textContent = 'مصدر البيانات الحالي';
  }

  const helper = document.createElement('p');
  helper.className = 'v49-source-note';
  helper.textContent =
    'اختيار المصدر مؤقت حتى نوحّد الحسابات دون خلط الأموال.';
  picker.after(helper);

  const addSpace = document.querySelector('#newWorkspace');
  if (addSpace) {
    addSpace.style.display = 'none';
  }

  const oldRender = render;

  render = function(...args) {
    const result = oldRender.apply(this, args);

    const currentPage = state.page;
    const isExtra = remainder.some(
      button => button.dataset.page === currentPage
    );

    if (isExtra) more.open = true;

    document.title = 'بركة | ' +
      (titleMap[currentPage] || 'الرئيسية');

    return result;
  };

  const style = document.createElement('style');
  style.textContent = `
    .v49-more {
      margin: 10px 0 14px;
      border-top: 1px solid rgba(255,255,255,.14);
      padding-top: 10px;
    }

    .v49-more summary {
      cursor: pointer;
      padding: 12px 14px;
      border-radius: 12px;
      font-weight: 700;
      color: #d3e7de;
    }

    .v49-more summary:hover {
      background: rgba(255,255,255,.08);
    }

    .v49-more-links {
      display: grid;
      gap: 3px;
      padding-top: 7px;
    }

    .v49-more-links button {
      width: 100%;
      border-radius: 11px;
    }

    .v49-source-note {
      font-size: 11px;
      line-height: 1.7;
      color: #c0d4cb;
      padding: 4px 9px 8px;
      margin: 0;
    }

    .sidebar #nav button {
      min-height: 43px;
    }

    @media (max-width: 700px) {
      .v49-more summary {
        padding-block: 14px;
      }
    }
  `;

  document.head.append(style);
})();
