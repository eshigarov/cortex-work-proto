/* cortex-work: общие оболочки рабочего места (рейл, топбар, виджеты, шторка) */
window.W = (function () {
  const ic = window.ic;
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const rail = (items, active, face, domain) => {
    const open = !!(window.ST && window.ST.railOpen);
    const btn = (it) => `<button class="cw-railbtn${it.id === active ? ' on' : ''}" data-nav="${domain}/${it.id}" title="${esc(it.t)}">${ic(it.i, 17)}${open ? `<span class="lbl">${esc(it.t)}</span>` : ''}${it.dot ? '<i class="rdot"></i>' : ''}</button>`;
    const body = items.map((it) => it === '-' ? (open ? '' : '<span class="cw-rail-sep"></span>') : (open && it.sec ? `<div class="cw-rail-sec">${esc(it.sec)}</div>` : '') + btn(it)).join('');
    return `
  <aside class="cw-rail${open ? ' open' : ''}">
    ${open
      ? `<div class="cw-rail-head"><span class="cw-logo">C</span><b class="cw-brand">cortex work</b><span class="sp"></span><button class="cw-railbtn cw-rail-toggle" data-act="toggleRail" title="Свернуть меню">${ic('chevLeft', 16)}</button></div>`
      : `<span class="cw-logo">C</span><button class="cw-railbtn cw-rail-toggle" data-act="toggleRail" title="Развернуть меню">${ic('chevRight', 16)}</button>`}
    ${body}
    <span class="sp"></span>
    <button class="cw-railbtn" data-act="settings" title="Настройки">${ic('settings', 16)}${open ? '<span class="lbl">Настройки</span>' : ''}</button>
    <span class="cw-face">${face}</span>
  </aside>`;
  };

  const RAIL_HR = [
    { id: 'overview', i: 'overview', t: 'Обзор найма', sec: 'Найм' },
    { id: 'funnel', i: 'funnel', t: 'Воронка и источники' },
    { id: 'candidates', i: 'users', t: 'Кандидаты' },
    { id: 'vacancies', i: 'briefcase', t: 'Вакансии' },
    { id: 'interviews', i: 'ppr', t: 'Интервью' },
    { id: 'ontology', i: 'ontology', t: 'Онтология найма', sec: 'Знания' },
    { id: 'memory', i: 'memory', t: 'Память компании' },
    { id: 'process', i: 'flow', t: 'Процессы · process mining' },
    { id: 'overview', i: 'sparkle', t: 'ИИ-агент', dot: true, sec: 'Помощник' }
  ];
  const RAIL_DEALER = [
    { id: 'overview', i: 'overview', t: 'Пульт коммерческого', sec: 'Коммерция' },
    { id: 'money', i: 'wallet', t: 'Деньги и касса' },
    { id: 'stock', i: 'box', t: 'Склад и товары' },
    { id: 'clients', i: 'users', t: 'Клиенты' },
    { id: 'team', i: 'trend', t: 'Команда' },
    { id: 'logistics', i: 'truck', t: 'Доставка' },
    { id: 'overview', i: 'sparkle', t: 'ИИ-агент', dot: true, sec: 'Помощник' }
  ];

  const top = (crumb, domain) => `
  <header class="cw-top">
    <button class="cw-view" data-act="views">Мой обзор ${ic('chevDown', 13)}</button>
    <span class="cw-crumb">${crumb}</span>
    <div class="sp"></div>
    <div class="cw-find" data-act="search">${ic('search', 13)}<span>Найти или спросить…</span><kbd>⌘K</kbd></div>
    <button class="cw-icobtn cw-theme" data-act="toggleTheme" title="Тема: светлая / тёмная"><span class="t-light">${ic('moon', 15)}</span><span class="t-dark">${ic('sun', 15)}</span></button>
    <button class="cw-icobtn" data-menu="density" title="Плотность">${ic('tune', 15)}</button>
    <button class="cw-btn sm" data-set="${domain}.sheet=view">${ic('settings', 13)} Настроить</button>
    <button class="cw-icobtn" data-modal="signals" title="Сигналы">${ic('bell', 15)}<i class="bdot"></i></button>
    <span class="cw-avatar">${crumb.indexOf('HR') === 0 ? 'ОР' : 'КД'}</span>
  </header>`;

  const w = (title, body, opts = {}) => `
    <section class="cw-w">
      <div class="cw-w-h"><span class="drag">${ic('drag', 14)}</span><h3>${title}</h3>${opts.h || ''}${opts.sub ? `<span class="sub">${opts.sub}</span>` : ''}<button class="more" data-act="widgetMore">${ic('more', 14)}</button></div>
      <div class="cw-w-b${opts.flush ? ' flush' : ''}">${body}</div>${opts.f ? `<div class="cw-w-f">${opts.f}</div>` : ''}
    </section>`;

  const kpi = (label, value, unit, sub, tone) => `
    <div class="cw-kpi"><span class="k-l">${label}</span><div class="k-v">${value}${unit ? `<small>${unit}</small>` : ''}</div><span class="k-s ${tone || ''}">${sub}</span></div>`;

  const tabs = (items, domain, extra) => `
    <div class="cw-tabs">
      ${items.map((t) => `<button class="${t.on ? 'on' : ''}" data-nav="${domain}/${t.nav}">${t.label}${t.c !== undefined ? ` <em class="${t.warn ? 'warn' : ''}">${t.c}</em>` : ''}</button>`).join('')}
      ${extra ? `<div class="cw-tabs-r">${extra}</div>` : ''}
    </div>`;

  const chip = (html, menuKey, active) => `<button class="cw-chip${active ? ' active' : ''}" data-menu="${menuKey}">${html} ${ic('chevDown', 12)}</button>`;
  const filter = (prefix, value, menuKey, icon) => `<button class="cw-filter${value !== 'Все' ? ' active' : ''}" data-menu="${menuKey}">${icon ? ic(icon, 13) : ''}${prefix ? prefix + ': ' : ''}<b>${esc(value)}</b> ${ic('chevDown', 12)}</button>`;

  const seg = (options, current, setPath) => `<div class="cw-seg">${options.map((o) => `<button class="${o === current ? 'on' : ''}" data-set="${setPath}=${esc(o)}">${esc(o)}</button>`).join('')}</div>`;

  const sheetTabs = (active, domain) => `
    <div class="cw-sheet-tabs">
      <button class="${active === 'ai' ? 'on' : ''}" data-set="${domain}.sheet=ai">${ic('sparkle', 13)} Ассистент</button>
      <button class="${active === 'view' ? 'on' : ''}" data-set="${domain}.sheet=view">${ic('tune', 13)} Вид</button>
      <button class="cw-sheet-x" data-act="sheetToggle" data-domain="${domain}" title="Свернуть панель">${ic('chevRight', 14)}</button>
    </div>`;
  const sheetCollapsed = (domain) => `
  <aside class="cw-sheet collapsed">
    <button class="cw-sheet-open" data-act="sheetToggle" data-domain="${domain}" title="Развернуть панель «Ассистент · Вид»">
      ${ic('chevLeft', 14)}<span>Ассистент · Вид</span>
    </button>
  </aside>`;

  const extraChat = (domain, screen) => {
    const st = window.ST, key = domain + ':' + screen;
    const arr = (st[domain].chat && st[domain].chat[key]) || [];
    return arr.map((m) => m.who === 'me' ? `<div class="cw-msg"><span class="me">ДС</span><div class="cw-bubble user">${m.html}</div></div>` : `<div class="cw-msg"><span class="ai">${ic('sparkle', 12)}</span><div class="cw-bubble">${m.html}${m.kv ? `<div class="kv">${m.kv}</div>` : ''}</div></div>`).join('');
  };

  const VIEW_DEFAULTS = {
    hr: () => ({
      domain: 'hr', roles: ['Рекрутер', 'Нанимающий', 'HR-директор'],
      widgets: [['Воронка найма', true], ['Риски найма', true], ['Вакансии', true], ['Интервью', true], ['Ассистент', true]],
      ctxTitle: 'Текущий срез · HR · Найм',
      ctx: [['Период', window.ST.hr.period], ['Подразделение', window.ST.hr.dept === 'Все' ? 'Все' : window.ST.hr.dept], ['Роль', window.ST.hr.role], ['Кандидатов в воронке', String(window.HR_DATA.candidates.length)], ['Открытых вакансий', String(window.HR_DATA.vacancies.length)]]
    }),
    dealer: () => ({
      domain: 'dealer', roles: ['Коммерческий директор', 'Руководитель продаж', 'Финансы'],
      widgets: [['Выручка и план', true], ['Сигналы', true], ['Товарные группы', true], ['Команда', true], ['Кассовый прогноз', true], ['Ассистент', true]],
      ctxTitle: 'Ноябрь 2026 · Дилер стройматериалов',
      ctx: [['Касса 12.12', '−4,2 млн ₽'], ['Дебиторка', '41,2 млн ₽'], ['Просрочено', '13,1 млн ₽'], ['Склад', '87,4 млн ₽'], ['Сценарий', window.ST.dealer.scenario]]
    })
  };

  const sheetAI = (o) => {
    if ((window.ST[o.domain] || {}).sheetCollapsed) return sheetCollapsed(o.domain);
    if ((window.ST[o.domain] || {}).sheet === 'view') return sheetView(o.view || VIEW_DEFAULTS[o.domain]());
    return `
  <aside class="cw-sheet">
    ${sheetTabs((window.ST[o.domain] || {}).sheet || 'ai', o.domain)}
    <div class="cw-sheet-body">
      <div class="cw-chat">${o.chat}${extraChat(o.domain, o.screen)}</div>
      ${o.sugg ? `<div class="cw-sugg">${o.sugg.map((s) => `<button data-ask="${esc(s)}">${esc(s)}</button>`).join('')}</div>` : ''}
      <div class="cw-input">${ic('sparkle', 13)}<input class="cw-chat-input" data-ask-input placeholder="${esc(o.input || 'Спросите про данные, план или риски…')}"><button class="send" data-act="askInput">${ic('arrowRight', 13)}</button></div>
      <p class="cw-sheet-foot">${o.foot || 'Ответы ассистента — демо. Он видит те же данные, что и экран.'}</p>
    </div>
  </aside>`;
  };

  const bubbleAI = (html, kv) => `
    <div class="cw-msg"><span class="ai">${ic('sparkle', 12)}</span><div class="cw-bubble">${html}${kv ? `<div class="kv">${kv}</div>` : ''}</div></div>`;
  const bubbleMe = (html) => `<div class="cw-msg"><span class="me">ДС</span><div class="cw-bubble user">${html}</div></div>`;

  const sheetView = (o) => {
    if ((window.ST[o.domain] || {}).sheetCollapsed) return sheetCollapsed(o.domain);
    const st = window.ST, dom = st[o.domain] || {};
    const tg = (label, on) => `<div class="cw-toggle"><span>${label}</span><span class="cw-switch${on ? ' on' : ''}" data-act="toggleWidget" data-w="${esc(label)}"></span></div>`;
    const density = dom.density || 'Стандарт';
    const themeOpt = st.theme === 'dark' ? 'Тёмная' : 'Светлая';
    return `
    <aside class="cw-sheet">
      ${sheetTabs((window.ST[o.domain] || {}).sheet || 'view', o.domain)}
      <div class="cw-sheet-body">
        <div class="cw-set">
          <div class="cw-set-h"><b>Вид рабочего места</b><span>сохраняется для вас</span></div>
          <div class="cw-field"><span class="lab">Плотность</span><div class="cw-opts">${['Компактно', 'Стандарт', 'Просторно'].map((x) => `<button class="${density === x ? 'on' : ''}" data-set="${o.domain}.density=${x}">${x}</button>`).join('')}</div></div>
          <div class="cw-field"><span class="lab">Тема</span><div class="cw-opts">${['Светлая', 'Тёмная', 'Авто'].map((x) => `<button class="${themeOpt === x ? 'on' : ''}" data-act="setTheme" data-theme="${x === 'Тёмная' ? 'dark' : 'light'}">${x}</button>`).join('')}</div></div>
          <div class="cw-field"><span class="lab">Роль · пресет виджетов</span><div class="cw-rolechips">${o.roles.map((r) => `<button class="${st[o.domain].role === r ? 'on' : ''}" data-set="${o.domain}.role=${esc(r)}">${esc(r)}</button>`).join('')}</div></div>
          <div class="cw-field"><span class="lab">Виджеты на «Мой обзор»</span>
            <div class="cw-toggles">${o.widgets.map((x) => tg(x[0], (dom.widgets || {})[x[0]] !== false && x[1])).join('')}</div>
          </div>
          <button class="cw-btn primary sm wide" data-act="saveView">${ic('check', 13)} Сохранить вид</button>
          <button class="cw-btn sm wide" data-act="resetView">Сбросить по умолчанию</button>
        </div>
        <div class="cw-set-sep"></div>
        <div class="cw-context">
          <div class="ch"><i></i>${o.ctxTitle}</div>
          ${o.ctx.map((c) => `<div class="cf"><span>${c[0]}</span><b>${c[1]}</b></div>`).join('')}
        </div>
      </div>
    </aside>`;
  };

  return { rail, RAIL_HR, RAIL_DEALER, top, w, kpi, tabs, chip, filter, seg, sheetAI, sheetView, bubbleAI, bubbleMe, esc, extraChat, sheetTabs };
})();
