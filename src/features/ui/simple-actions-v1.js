'use strict';

(() => {
  const originalRender = render;

  const pageActions = {
    dashboard: {
      label: '+ عملية جديدة',
      menu: true
    },
    transactions: {
      label: '+ حركة مالية',
      action: 'transaction'
    },
    obligations: {
      label: '+ دين جديد',
      action: 'obligation'
    },
    purchases: {
      label: '+ شراء جديد',
      action: 'purchase'
    }
  };

  let menu = null;

  function closeMenu() {
    if (menu) menu.remove();
    menu = null;
  }

  function openMenu() {
    closeMenu();

    const button = document.querySelector('#quickAdd');
    if (!button) return;

    menu = document.createElement('div');
    menu.className = 'barakah-action-menu';
    menu.setAttribute('role', 'menu');

    const actions = [
      ['فلوس دخلت أو طلعت', () => openEditor('transaction')],
      ['دين جديد', () => openEditor('obligation')],
      ['شراء جديد', () => openEditor('purchase')],
      ['مراجعة المعاملات', () => goPage('reviewNotes')]
    ];

    for (const [label, callback] of actions) {
      const option = document.createElement('button');
      option.type = 'button';
      option.textContent = label;
      option.className = 'barakah-action-option';
      option.setAttribute('role', 'menuitem');

      option.onclick = () => {
        closeMenu();
        callback();
      };

      menu.append(option);
    }

    document.body.append(menu);

    const rect = button.getBoundingClientRect();

    menu.style.top = Math.min(
      rect.bottom + 8,
      window.innerHeight - menu.offsetHeight - 12
    ) + 'px';

    menu.style.left = Math.max(
      12,
      Math.min(
        rect.left,
        window.innerWidth - menu.offsetWidth - 12
      )
    ) + 'px';

    menu.querySelector('button')?.focus();
  }

  function updateActions() {
    closeMenu();

    const topButton = document.querySelector('#quickAdd');
    if (!topButton) return;

    const config = pageActions[state.page];

    topButton.hidden = !config;
    topButton.style.display = config ? '' : 'none';

    if (!config) return;

    topButton.textContent = config.label;
    topButton.disabled = !state.workspace || !isEditable();

    topButton.onclick = () => {
      if (config.menu) {
        openMenu();
      } else {
        openEditor(config.action);
      }
    };

    // Avoid a second "Add" button inside these pages.
    const inner = document.querySelector(
      '#content [data-action="' + config.action + '"]'
    );

    if (inner && !config.menu) {
      inner.hidden = true;
      inner.style.display = 'none';
    }
  }

  render = function(...args) {
    const result = originalRender.apply(this, args);
    updateActions();
    return result;
  };

  document.addEventListener('click', event => {
    if (!menu) return;

    if (
      !menu.contains(event.target) &&
      !document.querySelector('#quickAdd')?.contains(event.target)
    ) {
      closeMenu();
    }
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeMenu();
  });

  const style = document.createElement('style');
  style.textContent = `
    .barakah-action-menu {
      position: fixed;
      z-index: 10000;
      min-width: 230px;
      padding: 8px;
      border-radius: 16px;
      background: #ffffff;
      border: 1px solid #e1ebe6;
      box-shadow: 0 16px 45px rgba(12, 49, 40, .18);
      display: grid;
      gap: 4px;
      direction: rtl;
    }

    .barakah-action-option {
      border: 0;
      background: transparent;
      padding: 13px 14px;
      border-radius: 10px;
      text-align: right;
      cursor: pointer;
      font: inherit;
      color: #153f34;
    }

    .barakah-action-option:hover,
    .barakah-action-option:focus-visible {
      background: #edf7f2;
    }

    #quickAdd {
      border-radius: 13px;
      white-space: nowrap;
    }

    #quickAdd:focus-visible,
    .barakah-action-option:focus-visible {
      outline: 2px solid #27856c;
      outline-offset: 2px;
    }
  `;

  document.head.append(style);
})();
