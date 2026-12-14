'use strict';

(() => {
  // Nested pages and their parent pages.
  const parentPages = {
    debtDetails: 'obligations'
  };

  const previousRender = render;

  function updateNavigation() {
    const title = document.querySelector('#pageTitle');
    const bar = title?.parentElement;
    const space = document.querySelector('#spaceLabel');

    if (!bar || !title) return;

    // Avoid repeating "مالية الشغل • مالية الشغل".
    if (space && state.workspace) {
      const name = String(state.workspace.name || '').trim();
      const type = state.workspace.kind === 'home'
        ? 'مالية المنزل'
        : 'مالية الشغل';

      space.textContent = name === type
        ? name
        : type + ' • ' + name;
    }

    // One consistent title in the top bar.
    const duplicate = document.querySelector(
      '.bank-debts .bank-page-head h2'
    );
    if (duplicate) duplicate.remove();

    // Remove old in-content back button on debt details.
    if (state.page === 'debtDetails') {
      const oldBack = document.querySelector(
        '.bank-detail > button[data-pagegoto="obligations"]'
      );
      if (oldBack) oldBack.remove();
    }

    document.querySelector('#barakahBackButton')?.remove();

    const parent = parentPages[state.page];
    if (!parent) return;

    const back = document.createElement('button');
    back.id = 'barakahBackButton';
    back.type = 'button';
    back.className = 'barakah-back';
    back.setAttribute('aria-label', 'رجوع');
    back.innerHTML = `
      <span aria-hidden="true">→</span>
      <span>رجوع</span>
    `;

    back.onclick = () => goPage(parent);
    bar.append(back);

    // Make the detail page title more descriptive.
    if (state.page === 'debtDetails') {
      title.textContent = 'كشف حساب الدين';
    }
  }

  render = function(...args) {
    const result = previousRender.apply(this, args);
    updateNavigation();
    return result;
  };

  // Styling shared by the banking interface.
  const style = document.createElement('style');
  style.id = 'barakah-navigation-style';
  style.textContent = `
    .topbar {
      align-items: center;
    }

    #pageTitle {
      margin: 4px 0 0;
      line-height: 1.3;
    }

    .bank-page-head {
      min-height: auto;
      align-items: center;
      margin-bottom: 10px;
    }

    .bank-page-head p {
      margin: 0;
      font-size: 14px;
      color: #68837c;
    }

    .barakah-back {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      margin-top: 10px;
      padding: 7px 13px;
      border: 1px solid #d9e7e1;
      border-radius: 11px;
      background: #f2f8f5;
      color: #17624e;
      font: inherit;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
    }

    .barakah-back:hover {
      background: #e3f1e9;
    }

    .bank-detail > .bank-debt-hero {
      margin-top: 8px;
    }

    @media (max-width: 600px) {
      #pageTitle {
        font-size: 22px;
      }

      .barakah-back {
        min-height: 38px;
      }

      .bank-page-head {
        gap: 10px;
      }
    }
  `;
  document.head.append(style);
})();
