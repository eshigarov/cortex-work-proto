/* cortex-work: общие оболочки рабочего места (рейл, топбар, виджеты, шторка) */
window.W = (function () {
  const ic = window.ic;

  const rail = (items, active, face) => `
  <aside class="cw-rail">
    <span class="cw-logo">C</span>
    ${items.map((it) => it === '-' ? '<span class="cw-rail-sep"></span>' : `<button class="cw-railbtn${it.id === active ? ' on' : ''}" title="${it.t}">${ic(it.i, 17)}${it.dot ? '<i class="rdot"></i>' : ''}</button>`).join('')}
    <span class="sp"></span>
    <button class="cw-railbtn" title="Настройки">${ic('settings', 16)}</button>
    <span class="cw-face">${face}</span>
  </aside>`;

  const RAIL_HR = [
    { id: 'overview', i: 'overview', t: 'Обзор найма' },
    { id: 'funnel', i: 'funnel', t: 'Воронка и источники' },
    { id: 'candidates', i: 'users', t: 'Кандидаты' },
    { id: 'vacancies', i: 'briefcase', t: 'Вакансии' },
    { id: 'interviews', i: 'ppr', t: 'Интервью' },
    '-',
    { id: 'ontology', i: 'ontology', t: 'Онтология найма' },
    { id: 'memory', i: 'memory', t: 'Память компании' },
    { id: 'agent', i: 'sparkle', t: 'ИИ-агент', dot: true }
  ];
  const RAIL_DEALER = [
    { id: 'overview', i: 'overview', t: 'Пульт коммерческого' },
    { id: 'money', i: 'wallet', t: 'Деньги и касса' },
    { id: 'stock', i: 'box', t: 'Склад и товары' },
    { id: 'clients', i: 'users', t: 'Клиенты' },
    { id: 'team', i: 'trend', t: 'Команда' },
    { id: 'logistics', i: 'truck', t: 'Доставка' },
    '-',
    { id: 'memory', i: 'memory', t: 'Память компании' },
    { id: 'agent', i: 'sparkle', t: 'ИИ-агент', dot: true }
  ];

  const top = (crumb) => `
  <header class="cw-top">
    <button class="cw-view">Мой обзор ${ic('chevDown', 13)}</button>
    <span class="cw-crumb">${crumb}</span>
    <div class="sp"></div>
    <div class="cw-find">${ic('search', 13)}<span>Найти или спросить…</span><kbd>⌘K</kbd></div>
    <button class="cw-icobtn cw-theme" title="Тема: светлая / тёмная"><span class="t-light">${ic('moon', 15)}</span><span class="t-dark">${ic('sun', 15)}</span></button>
    <button class="cw-icobtn" title="Плотность">${ic('tune', 15)}</button>
    <button class="cw-btn sm">${ic('settings', 13)} Настроить</button>
    <button class="cw-icobtn">${ic('bell', 15)}<i class="bdot"></i></button>
    <span class="cw-avatar">${crumb.indexOf('HR') === 0 ? 'ОР' : 'КД'}</span>
  </header>`;

  const w = (title, body, opts = {}) => `
    <section class="cw-w">
      <div class="cw-w-h"><span class="drag">${ic('drag', 14)}</span><h3>${title}</h3>${opts.h || ''}${opts.sub ? `<span class="sub">${opts.sub}</span>` : ''}<button class="more">${ic('more', 14)}</button></div>
      <div class="cw-w-b${opts.flush ? ' flush' : ''}">${body}</div>${opts.f ? `<div class="cw-w-f">${opts.f}</div>` : ''}
    </section>`;

  const kpi = (label, value, unit, sub, tone) => `
    <div class="cw-kpi"><span class="k-l">${label}</span><div class="k-v">${value}${unit ? `<small>${unit}</small>` : ''}</div><span class="k-s ${tone || ''}">${sub}</span></div>`;

  const tabs = (items, extra) => `
    <div class="cw-tabs">
      ${items.map((t) => typeof t === 'string' ? `<button>${t}</button>` : `<button class="${t.on ? 'on' : ''}">${t.label}${t.c !== undefined ? ` <em class="${t.warn ? 'warn' : ''}">${t.c}</em>` : ''}</button>`).join('')}
      ${extra ? `<div class="cw-tabs-r">${extra}</div>` : ''}
    </div>`;

  const sheetTabs = (active) => `
    <div class="cw-sheet-tabs">
      <button class="${active === 'ai' ? 'on' : ''}">${ic('sparkle', 13)} Ассистент</button>
      <button class="${active === 'view' ? 'on' : ''}">${ic('tune', 13)} Вид</button>
    </div>`;

  const sheetAI = (o) => `
  <aside class="cw-sheet">
    ${sheetTabs('ai')}
    <div class="cw-sheet-body">
      <div class="cw-chat">${o.chat}</div>
      ${o.sugg ? `<div class="cw-sugg">${o.sugg.map((s) => `<button>${s}</button>`).join('')}</div>` : ''}
      <div class="cw-input">${ic('sparkle', 13)}<span>${o.input || 'Спросите про данные, план или риски…'}</span><span class="send">${ic('arrowRight', 13)}</span></div>
      <p class="cw-sheet-foot">${o.foot || 'Ответы ассистента — демо. Он видит те же данные, что и экран.'}</p>
    </div>
  </aside>`;

  const bubbleAI = (html, kv) => `
    <div class="cw-msg"><span class="ai">${ic('sparkle', 12)}</span><div class="cw-bubble">${html}${kv ? `<div class="kv">${kv}</div>` : ''}</div></div>`;
  const bubbleMe = (html) => `<div class="cw-msg"><span class="me">ДС</span><div class="cw-bubble user">${html}</div></div>`;

  const sheetView = (o) => {
    const tg = (label, on) => `<div class="cw-toggle"><span>${label}</span><span class="cw-switch${on ? ' on' : ''}"></span></div>`;
    return `
    <aside class="cw-sheet">
      ${sheetTabs('view')}
      <div class="cw-sheet-body">
        <div class="cw-set">
          <div class="cw-set-h"><b>Вид рабочего места</b><span>сохраняется для вас</span></div>
          <div class="cw-field"><span class="lab">Плотность</span><div class="cw-opts"><button>Компактно</button><button class="on">Стандарт</button><button>Просторно</button></div></div>
          <div class="cw-field"><span class="lab">Тема</span><div class="cw-opts"><button class="on">Светлая</button><button>Тёмная</button><button>Авто</button></div></div>
          <div class="cw-field"><span class="lab">Роль · пресет виджетов</span><div class="cw-rolechips">${o.roles.map((r, i) => `<button class="${i === o.roleIndex ? 'on' : ''}">${r}</button>`).join('')}</div></div>
          <div class="cw-field"><span class="lab">Виджеты на «Мой обзор»</span>
            <div class="cw-toggles">${o.widgets.map((w) => tg(w[0], w[1])).join('')}</div>
          </div>
          <button class="cw-btn primary sm wide">${ic('check', 13)} Сохранить вид</button>
          <button class="cw-btn sm wide">Сбросить по умолчанию</button>
        </div>
        <div class="cw-set-sep"></div>
        <div class="cw-context">
          <div class="ch"><i></i>${o.ctxTitle}</div>
          ${o.ctx.map((c) => `<div class="cf"><span>${c[0]}</span><b>${c[1]}</b></div>`).join('')}
        </div>
      </div>
    </aside>`;
  };

  return { rail, RAIL_HR, RAIL_DEALER, top, w, kpi, tabs, sheetAI, sheetView, bubbleAI, bubbleMe };
})();
