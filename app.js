/* cortex-work: состояние, роутер, меню, модалки, действия, ассистент */
(function () {
  const H = window.HR_DATA, D = window.DEALER_DATA, O = window.HR_ONTO;
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const $ = (sel, root) => (root || document).querySelector(sel);

  window.ST = {
    d: 'hr', s: 'overview', theme: (new URLSearchParams(location.search).get('theme') === 'dark' ? 'dark' : 'light'), railOpen: false,
    menu: null, modal: null, scrollChat: false,
    hr: {
      role: 'Рекрутер', period: '01.09–24.11.2026', dept: 'Все', source: 'Все', risk: 'Все', stage: 'Все',
      sort: 'score', vacPrio: 'Все', ivStatus: 'Все', ivType: 'Все', memStage: 'Все', memType: 'Все', memPage: 1,
      ontoSel: '', ontoShow: 'Классы', ontoRel: 'Связи', ontoLayer: 'all', ontoMode: '2D', ontoSpin: true, ontoLabelsAll: false,
      memView: 'Лента', memScope: 'Все', memTopic: 'all', memNode: null, memMode: '2D', memSpin: true, memLabelsAll: false,
      procView: 'Карта', procAct: 'A05', procDept: 'Все',
      segOverview: 'Этапы', segFunnel: 'Кандидаты', selCand: 'C-400',
      sheet: 'ai', sheetCollapsed: false, density: 'Стандарт', widgets: {}, chat: {}
    },
    dealer: {
      role: 'Коммерческий директор', period: 'Все недели', teamFilter: 'Все 7', signals: 'Все 6', segOverview: 'Недели',
      scenario: 'Базовый', segMoney: 'Пятидневки', debtorFilter: 'Все',
      group: 'Все', stockFilter: 'Все', marginFilter: 'Все', segStock: 'Покрытие',
      clientSeg: 'Все', clientSort: 'выручка ↓', teamSort: 'выполнение ↑', lvStatus: 'Все',
      sheet: 'ai', sheetCollapsed: false, density: 'Стандарт', widgets: {}, chat: {}
    }
  };
  const ST = window.ST;

  /* ---------- MENUS ---------- */
  const depts = Array.from(new Set(H.vacancies.map((v) => v.dept)));
  const sources = Array.from(new Set(H.candidates.map((c) => c.source)));
  const segNames = Array.from(new Set(D.clients.map((c) => c.segment)));
  const menu = (title, key, path, options) => ({ title, items: options.map((o) => ({ label: typeof o === 'string' ? o : o.label, set: path + '=' + (typeof o === 'string' ? o : o.value), on: String(eval('ST.' + path)) === String(typeof o === 'string' ? o : o.value) })) });
  const MENUS = {
    'hr.role': () => menu('Роль', 'hr.role', 'hr.role', ['Рекрутер', 'Нанимающий', 'HR-директор']),
    'hr.period': () => menu('Период', 'hr.period', 'hr.period', ['01.09–24.11.2026', 'Сентябрь–октябрь', 'Октябрь–ноябрь']),
    'hr.dept': () => menu('Подразделение', 'hr.dept', 'hr.dept', ['Все'].concat(depts)),
    'hr.source': () => menu('Источник', 'hr.source', 'hr.source', ['Все'].concat(sources)),
    'hr.risk': () => menu('Риск', 'hr.risk', 'hr.risk', ['Все', 'низкий', 'средний', 'высокий']),
    'hr.sort': () => menu('Сортировка', 'hr.sort', 'hr.sort', ['скоринг ↓', 'дней в этапе ↓', 'имя А–Я'].map((l, i) => ({ label: l, value: ['score', 'days', 'name'][i] }))),
    'hr.vacPrio': () => menu('Приоритет', 'hr.vacPrio', 'hr.vacPrio', ['Все', 'высокий', 'средний', 'низкий']),
    'hr.ivStatus': () => menu('Статус', 'hr.ivStatus', 'hr.ivStatus', ['Все', 'запланировано', 'проведено', 'отменено']),
    'hr.ivType': () => menu('Тип', 'hr.ivType', 'hr.ivType', ['Все', 'скрининг', 'техническое', 'финал', 'оффер-встреча']),
    'hr.memStage': () => menu('Этап', 'hr.memStage', 'hr.memStage', ['Все'].concat(H.stages)),
    'hr.memType': () => menu('Тип события', 'hr.memType', 'hr.memType', ['Все', 'Отклик', 'Скрининг', 'Интервью', 'Финал', 'Оффер', 'Отказ']),
    'hr.ontoShow': () => menu('Показать', 'hr.ontoShow', 'hr.ontoShow', ['Классы', 'Экземпляры']),
    'hr.ontoRel': () => menu('Связи', 'hr.ontoRel', 'hr.ontoRel', ['Связи', 'Триплеты']),
    'hr.ontoLayer': () => ({ title: 'Полоса онтологии', items: [{ label: 'Все полосы', set: 'hr.ontoLayer=all', on: ST.hr.ontoLayer === 'all' }].concat(O.layers.map((l) => ({ label: l.label, set: 'hr.ontoLayer=' + l.id, on: ST.hr.ontoLayer === l.id }))) }),
    'hr.memTopic': () => ({ title: 'Тема памяти', items: [{ label: 'Все темы', set: 'hr.memTopic=all', on: ST.hr.memTopic === 'all' }].concat((window.HR_MEMORY ? window.HR_MEMORY.topics : []).map((t) => ({ label: t.label + ' · ' + t.count, set: 'hr.memTopic=' + t.id, on: ST.hr.memTopic === t.id }))) }),
    'dealer.role': () => menu('Роль', 'dealer.role', 'dealer.role', ['Коммерческий директор', 'Руководитель продаж', 'Финансы']),
    'dealer.period': () => menu('Период', 'dealer.period', 'dealer.period', ['Все недели', '1–14 нояб', '15–30 нояб']),
    'dealer.teamFilter': () => menu('Команда', 'dealer.teamFilter', 'dealer.teamFilter', ['Все 7', 'Топ-3 отставших', 'Выше 90%']),
    'dealer.signals': () => menu('Сигналы', 'dealer.signals', 'dealer.signals', ['Все 6', 'Только алармы']),
    'dealer.scenario': () => menu('Сценарий', 'dealer.scenario', 'dealer.scenario', ['Базовый', 'Собрать долг 60+', 'Перенести платёж']),
    'dealer.debtorFilter': () => menu('Должники', 'dealer.debtorFilter', 'dealer.debtorFilter', ['Все', 'Просрочено 60+']),
    'dealer.group': () => menu('Группа', 'dealer.group', 'dealer.group', ['Все', 'Газобетон', 'Кирпич', 'ЖБИ', 'Брусчатка']),
    'dealer.stockFilter': () => menu('Склад', 'dealer.stockFilter', 'dealer.stockFilter', ['Все', 'Дефицит', 'Затоваривание', 'Норма']),
    'dealer.marginFilter': () => menu('Маржа', 'dealer.marginFilter', 'dealer.marginFilter', ['Все', '≥ 25%', '< 20%']),
    'dealer.clientSeg': () => menu('Сегмент', 'dealer.clientSeg', 'dealer.clientSeg', ['Все'].concat(segNames)),
    'dealer.clientSort': () => menu('Сортировка', 'dealer.clientSort', 'dealer.clientSort', ['выручка ↓', 'маржа ↓', 'тренд ↓']),
    'dealer.teamSort': () => menu('Сортировка', 'dealer.teamSort', 'dealer.teamSort', ['выполнение ↑', 'план ↓', 'маржа ↓']),
    'dealer.lvStatus': () => menu('Статус машин', 'dealer.lvStatus', 'dealer.lvStatus', ['Все', 'в рейсе', 'погрузка', 'ремонт']),
    'dealer.lvPeriod': () => menu('Период', 'dealer.lvPeriod', 'dealer.lvPeriod', ['Ноябрь 2026']),
    'density': () => menu('Плотность', 'density', ST.d + '.density', ['Компактно', 'Стандарт', 'Просторно']),
    'views': () => ({ title: 'Мои обзоры', items: [
      { label: 'HR · Обзор найма', nav: 'hr/overview' }, { label: 'HR · Воронка', nav: 'hr/funnel' }, { label: 'HR · Кандидаты', nav: 'hr/candidates' },
      { label: 'Пульт коммерческого', nav: 'dealer/overview' }, { label: 'Пульт · Деньги и касса', nav: 'dealer/money' }, { label: 'Пульт · Склад и товары', nav: 'dealer/stock' }
    ] })
  };

  /* ---------- helpers ---------- */
  function setPath(expr) {
    const i = expr.indexOf('=');
    const path = expr.slice(0, i).split('.');
    const val = expr.slice(i + 1);
    let obj = ST;
    for (let k = 0; k < path.length - 1; k++) obj = obj[path[k]];
    obj[path[path.length - 1]] = val;
  }
  function toast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg; el.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('show'), 2400);
  }
  function navigate(d, s) {
    ST.d = d; ST.s = s; ST.modal = null; ST.menu = null;
    history.pushState({}, '', '#/' + d + '/' + s);
    render();
  }
  function applySet(exprs) { String(exprs).split(';').forEach((e) => setPath(e)); if (String(exprs).indexOf('hr.') === 0) ST.hr.memPage = 1; ST.menu = null; render(); }

  /* ---------- render ---------- */
  function render() {
    const root = document.getElementById('root');
    const fn = window.SCREENS[ST.d] && window.SCREENS[ST.d][ST.s];
    if (!fn) { root.innerHTML = '<p style="font:14px sans-serif;padding:24px">Экран не найден: ' + esc(ST.d) + '/' + esc(ST.s) + '</p>'; return; }
    root.innerHTML = fn();
    const el = root.querySelector('.cw');
    if (el) { el.dataset.theme = ST.theme; el.classList.toggle('rail-open', !!ST.railOpen); }
    document.documentElement.dataset.theme = ST.theme;
    if (window.AFTER_RENDER_CB) { try { window.AFTER_RENDER_CB(); } catch (err) {} }
    if (ST.scrollChat) {
      ST.scrollChat = false;
      const chat = root.querySelector('.cw-chat'); if (chat) chat.scrollTop = chat.scrollHeight;
    }
    renderPop(); renderModal();
  }

  /* ---------- menus ---------- */
  function openMenu(key, btn) {
    if (ST.menu && ST.menu.key === key) { ST.menu = null; renderPop(); return; }
    const def = MENUS[key] && MENUS[key]();
    if (!def) return;
    const r = btn.getBoundingClientRect();
    ST.menu = { key, def, x: Math.min(r.left, window.innerWidth - 240), y: r.bottom + 6 };
    renderPop();
  }
  function renderPop() {
    const pop = document.getElementById('pop');
    if (!ST.menu) { pop.innerHTML = ''; pop.style.display = 'none'; return; }
    const def = ST.menu.def;
    pop.style.display = 'block';
    pop.style.left = ST.menu.x + 'px'; pop.style.top = ST.menu.y + 'px';
    pop.innerHTML = '<div class="cw-menu"><div class="mk">' + esc(def.title) + '</div>' + def.items.map((it) =>
      it.nav ? '<button class="mi" data-nav="' + esc(it.nav) + '">' + esc(it.label) + '</button>' :
        '<button class="mi' + (it.on ? ' on' : '') + '" data-set="' + esc(it.set) + '">' + (it.on ? '&#10003; ' : '') + esc(it.label) + '</button>').join('') + '</div>';
  }

  /* ---------- modals ---------- */
  const field = (label, inner) => '<div class="fld"><label>' + label + '</label>' + inner + '</div>';
  const inp = (name, value, ph) => '<input class="cw-input" name="' + name + '" value="' + esc(value || '') + '" placeholder="' + esc(ph || '') + '">';
  const sel = (name, options, value) => '<select class="cw-select" name="' + name + '">' + options.map((o) => '<option' + (String(o) === String(value) ? ' selected' : '') + '>' + esc(o) + '</option>').join('') + '</select>';
  const pill = (t, c) => '<span class="cw-badge ' + (c || '') + '">' + esc(t) + '</span>';

  function modalDef(key, ds) {
    const h = ST.hr, dl = ST.dealer;
    const findVac = (id) => H.vacancies.find((v) => v.id === id);
    switch (key) {
      case 'newVacancy': return {
        title: 'Создать вакансию', size: 'sm',
        body: field('Название', inp('title', '', 'Например, Инженер по надёжности')) + field('Подразделение', sel('dept', depts, 'Производство')) + field('Грейд', sel('grade', ['специалист', 'руководитель', 'рабочий'], 'специалист')) + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">' + field('Город', inp('city', 'Пермь')) + field('Вилка', inp('salary', '', '180–220 тыс.')) + '</div>' + '<div class="cw-note">Вакансия появится в списке и в воронке, приоритет — средний.</div>',
        actions: [{ label: 'Отмена', act: 'closeModal' }, { label: 'Создать', act: 'createVacancy', primary: true }]
      };
      case 'vacancy': { const v = findVac(ds.id); return { title: v.title, body: '<div class="cw-fields">' +
        [['ID', v.id], ['Подразделение', v.dept], ['Грейд', v.grade], ['Приоритет', v.priority], ['Открыта', v.daysOpen + ' дн'], ['Найдено', v.found + ' / ' + v.target], ['Город', v.city], ['Вилка', v.salary]].map((x) => '<div><span>' + x[0] + '</span><b>' + esc(x[1]) + '</b></div>').join('') +
        '</div><div class="cw-note">Кандидатов под вакансию: ' + H.candidates.filter((c) => c.vacancy === v.id).length + '.</div>',
        actions: [{ label: 'Закрыть', act: 'closeModal' }, { label: 'Кандидаты вакансии', act: 'gotoCands', ds: { id: v.id }, primary: true }] }; }
      case 'interview': { const iv = H.interviews.find((x) => x.id === ds.id); return { title: 'Интервью · ' + iv.candidate, body: '<div class="cw-fields">' +
        [['Кандидат', iv.candidate], ['Вакансия', iv.role], ['Дата', iv.date + ' · ' + iv.time], ['Тип', iv.type], ['Интервьюер', iv.interviewer], ['Оценка', iv.score], ['Статус', iv.status]].map((x) => '<div><span>' + x[0] + '</span><b>' + esc(x[1]) + '</b></div>').join('') + '</div>',
        actions: [{ label: 'Закрыть', act: 'closeModal' }] }; }
      case 'scheduleInterview': {
        const cs = H.candidates.map((c) => c.name); const cur = ds.cand ? (H.candidates.find((c) => c.id === ds.cand) || {}).name : cs[0];
        return { title: 'Назначить интервью', body: field('Кандидат', sel('candidate', cs, cur)) + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">' + field('Дата', '<input class="cw-input" type="date" name="date" value="2026-11-27">') + field('Время', '<input class="cw-input" type="time" name="time" value="14:00">') + '</div>' + field('Тип', sel('type', ['скрининг', 'техническое', 'финал', 'оффер-встреча'], 'техническое')) + field('Интервьюер', sel('interviewer', ['Р. Смирнов', 'Т. Орлова', 'Е. Белова', 'Нанимающий'], 'Р. Смирнов')),
          actions: [{ label: 'Отмена', act: 'closeModal' }, { label: 'Назначить', act: 'addInterview', primary: true }] };
      }
      case 'offer': { const c = H.candidates.find((x) => x.id === ds.cand); return { title: 'Оффер · ' + c.name, body: '<p>Отправить оффер <b>' + esc(c.name) + '</b> (скоринг ' + c.score + ') на роль <b>' + esc(c.role) + '</b> с вилкой <b>' + esc(c.salary) + '</b>?</p><div class="cw-note">' + esc(c.note) + '</div>',
        actions: [{ label: 'Отмена', act: 'closeModal' }, { label: 'Отправить оффер', act: 'sendOffer', ds: { cand: c.id }, primary: true }] }; }
      case 'candMore': { const c = H.candidates.find((x) => x.id === ds.cand); return { title: c.name, body: '<div class="cw-fields">' +
        [['ID', c.id], ['Вакансия', c.vacancy + ' · ' + c.role], ['Этап', c.stage + ' · ' + c.daysInStage + ' дн'], ['Скоринг', c.score], ['Источник', c.source], ['Город', c.city], ['Вилка', c.salary], ['Риск', c.risk]].map((x) => '<div><span>' + x[0] + '</span><b>' + esc(x[1]) + '</b></div>').join('') + '</div><div class="cw-note">' + esc(c.note) + '</div>',
        actions: [{ label: 'Закрыть', act: 'closeModal' }] }; }
      case 'signal': { const sig = window.HR_SIGNALS[ds.idx]; return { title: sig.title, body: '<p>' + esc(sig.why) + '</p><div class="cw-fields"><div><span>Эффект</span><b>' + esc(sig.effect) + '</b></div><div><span>Срок</span><b>' + esc(sig.deadline) + '</b></div><div><span>Уверенность</span><b>' + sig.score + '%</b></div></div><div class="cw-note">Действие: ' + esc(sig.action) + '.</div>',
        actions: [{ label: 'Закрыть', act: 'closeModal' }, { label: 'Создать наряд', act: 'signalDone', primary: true }] }; }
      case 'allSignals': return { title: 'Сигналы найма', body: '<div class="cw-list">' + window.HR_SIGNALS.map((s, i) => '<div class="cw-lrow col"><div class="top"><span class="nm">' + esc(s.title) + '</span><span class="gap"></span><span class="vl"><b>' + s.score + '</b></span></div><div class="sub">' + esc(s.effect) + ' · ' + esc(s.deadline) + '</div></div>').join('') + '</div>', actions: [{ label: 'Закрыть', act: 'closeModal' }] };
      case 'rejections': return { title: 'Причины отказов', body: '<div class="cw-list">' + H.rejections.map((r) => '<div class="cw-lrow"><span class="nm">' + esc(r.reason) + '</span><span class="gap"></span><span class="vl"><b>' + r.count + '</b></span></div>').join('') + '</div>', actions: [{ label: 'Закрыть', act: 'closeModal' }] };
      case 'ontoClass': {
        const c = O.classes.find((x) => x.id === ds.id);
        const l = O.layers.find((x) => x.id === c.layer);
        const byId = Object.fromEntries(O.classes.map((x) => [x.id, x.name]));
        const out = O.relations.filter((r0) => r0.s === c.id).slice(0, 4).map((r0) => c.name + ' —' + r0.rel + '→ ' + (byId[r0.t] || r0.t) + ' (' + r0.card + ')');
        const inc = O.relations.filter((r0) => r0.t === c.id).slice(0, 4).map((r0) => (byId[r0.s] || r0.s) + ' —' + r0.rel + '→ ' + c.name);
        const mem = window.HR_MEMORY ? window.HR_MEMORY.nodes.filter((n) => (n.links || []).indexOf(c.id) >= 0) : [];
        const props = (c.props || []).map((p) => p.id + ': ' + p.type).join(', ');
        return { title: c.name, body:
          '<div class="cw-fields"><div><span>Полоса</span><b>' + esc(l ? l.label : c.layer) + '</b></div><div><span>Тип</span><b>' + esc(c.kind) + '</b></div><div><span>Экземпляров в ABox</span><b>' + c.n + '</b></div><div><span>Записей памяти</span><b>' + mem.length + '</b></div></div>' +
          '<p>' + esc(c.desc) + '</p>' + (props ? '<div class="cw-note">Свойства: ' + esc(props) + '</div>' : '') +
          '<div class="cw-note">Исходящие: ' + esc(out.join('; ') || '—') + '</div><div class="cw-note">Входящие: ' + esc(inc.join('; ') || '—') + '</div>',
          actions: [{ label: 'Закрыть', act: 'closeModal' }, { label: 'Показать связи', act: 'ontoLinks' }, { label: 'В память', act: 'gotoMemory', primary: true }] }; }
      case 'memRecord': { const n0 = (window.HR_MEMORY ? window.HR_MEMORY.nodes : []).find((x) => x.id === ds.id); if (!n0) return null; const t = window.HR_MEMORY.topics.find((x) => x.id === n0.topic); return { title: n0.label, body: '<div class="cw-fields"><div><span>Тип</span><b>' + esc(n0.kind) + '</b></div><div><span>Тема</span><b>' + esc(t ? t.label : n0.topic) + '</b></div><div><span>Дата</span><b>' + esc(n0.at) + '</b></div><div><span>Источник</span><b>' + esc(n0.src) + '</b></div></div><p>' + esc(n0.note) + '</p>' + ((n0.links || []).length ? '<div class="cw-note">Классы онтологии: ' + esc(n0.links.join(', ')) + '</div>' : ''), actions: [{ label: 'Закрыть', act: 'closeModal' }] }; }
      case 'event': { const e = H.feed.find((x) => x.id === ds.id); return { title: e.candidate + ' · ' + e.text, body: '<div class="cw-fields"><div><span>Дата</span><b>' + e.date + '</b></div><div><span>Этап</span><b>' + esc(e.stage) + '</b></div><div><span>Роль</span><b>' + esc(e.role) + '</b></div><div><span>Событие</span><b>' + esc(e.id) + '</b></div></div>', actions: [{ label: 'Закрыть', act: 'closeModal' }] }; }
      case 'good': { const g = D.goods.find((x) => x.group === ds.id); return { title: g.group, body: '<div class="cw-fields"><div><span>Выручка</span><b>' + g.rev + ' млн ₽ (' + g.share + '%)</b></div><div><span>Склад</span><b>' + Number(g.stock).toLocaleString('ru-RU') + ' ' + esc(g.unit) + '</b></div><div><span>Покрытие</span><b>' + g.cover + ' дн</b></div><div><span>Оборот</span><b>' + g.days + ' дн</b></div><div><span>Маржа</span><b>' + g.margin + '%</b></div><div><span>Тренд</span><b>' + (g.trend > 0 ? '+' : '') + g.trend + '%</b></div></div><div class="cw-note">' + (g.cover <= 14 ? 'Дефицит: нужна предоплата заводу или альтернативный поставщик.' : g.cover >= 45 ? 'Затоваривание: скидка по складу закрывает месяц.' : 'Покрытие в норме.') + '</div>', actions: [{ label: 'Закрыть', act: 'closeModal' }, { label: 'Заявка заводу', act: 'openModalFrom', ds: { key: 'factoryOrder' }, primary: true }] }; }
      case 'alert': { const a = D.alerts[ds.idx]; return { title: a.title, body: '<p>' + esc(a.text) + '</p>', actions: [{ label: 'Закрыть', act: 'closeModal' }] }; }
      case 'signals': if (ST.d === 'hr') return { title: 'Сигналы найма', body: '<div class="cw-list">' + window.HR_SIGNALS.map((s) => '<div class="cw-lrow col"><div class="top"><span class="nm">' + esc(s.title) + '</span><span class="gap"></span>' + pill(s.tone === 'alarm' ? 'аларм' : 'внимание', s.tone === 'alarm' ? 'alarm' : 'warn') + '</div><div class="sub" style="white-space:normal">' + esc(s.why) + '</div></div>').join('') + '</div>', actions: [{ label: 'Закрыть', act: 'closeModal' }] };
      return { title: 'Сигналы дня', body: '<div class="cw-list">' + D.alerts.map((a, i) => '<div class="cw-lrow col"><div class="top"><span class="nm">' + esc(a.title) + '</span><span class="gap"></span>' + pill(a.tone === 'alarm' ? 'аларм' : 'внимание', a.tone === 'alarm' ? 'alarm' : 'warn') + '</div><div class="sub" style="white-space:normal">' + esc(a.text) + '</div></div>').join('') + '</div>', actions: [{ label: 'Закрыть', act: 'closeModal' }] };
      case 'debtor': { const d0 = D.money.debtors.find((x) => x.name === ds.id); return { title: d0.name, body: '<div class="cw-fields"><div><span>Долг</span><b>' + d0.sum + ' млн ₽</b></div><div><span>Просрочка</span><b>' + d0.days + ' дн</b></div><div><span>Менеджер</span><b>' + esc(d0.manager) + '</b></div></div><p>' + esc(d0.note) + '</p>', actions: [{ label: 'Закрыть', act: 'closeModal' }, { label: 'Письмо-напоминание', act: 'remind', primary: true }] }; }
      case 'allDebtors': return { title: 'Должники', body: '<div class="cw-list">' + D.money.debtors.map((d0) => '<div class="cw-lrow col"><div class="top"><span class="nm">' + esc(d0.name) + '</span><span class="gap"></span><span class="vl"><b>' + d0.sum + ' млн ₽</b> · ' + d0.days + ' дн</span></div><div class="sub">' + esc(d0.note) + '</div></div>').join('') + '</div>', actions: [{ label: 'Закрыть', act: 'closeModal' }] };
      case 'factory': { const f = D.factories.find((x) => x.name === ds.id); return { title: f.name, body: '<div class="cw-fields"><div><span>Группа</span><b>' + esc(f.group) + '</b></div><div><span>Плечо</span><b>' + esc(f.lead) + '</b></div><div><span>Цена</span><b>' + f.price + '% от базовой</b></div></div><p>' + esc(f.reliability) + '</p>', actions: [{ label: 'Закрыть', act: 'closeModal' }, { label: 'Заявка заводу', act: 'openModalFrom', ds: { key: 'factoryOrder' }, primary: true }] }; }
      case 'factoryOrder': return { title: 'Заявка заводу', body: field('Завод', sel('factory', D.factories.map((f) => f.name), D.factories[0].name)) + field('Группа', sel('group', ['Газобетон (ГСБ)', 'Кирпич керамический', 'Кирпич силикатный', 'ЖБИ'], 'Газобетон (ГСБ)')) + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">' + field('Объём, поддонов', inp('qty', '4200')) + field('Нужно к дате', '<input class="cw-input" type="date" name="need" value="2026-12-08">') + '</div>' + '<div class="cw-note">Заказы на ГСБ — 11 000 поддонов, на складе 1 840. Покрытие 12 дней.</div>',
        actions: [{ label: 'Отмена', act: 'closeModal' }, { label: 'Отправить заявку', act: 'sendFactoryOrder', primary: true }] };
      case 'channel': { const c = D.channels.find((x) => x.label === ds.id); return { title: c.label, body: '<div class="cw-fields"><div><span>Выручка</span><b>' + c.value + ' млн ₽</b></div><div><span>Конверсия</span><b>' + c.conv + '%</b></div><div><span>Объём</span><b>' + esc(c.note) + '</b></div></div>', actions: [{ label: 'Закрыть', act: 'closeModal' }] }; }
      case 'client': { const c = D.clients.find((x) => x.name === ds.id); return { title: c.name, body: '<div class="cw-fields"><div><span>Сегмент</span><b>' + esc(c.segment) + '</b></div><div><span>Выручка</span><b>' + c.revenue + ' млн ₽</b></div><div><span>Маржа</span><b>' + c.margin + '%</b></div><div><span>Условия</span><b>' + esc(c.term) + '</b></div><div><span>Тренд</span><b>' + (c.trend > 0 ? '+' : '') + c.trend + '%</b></div></div>', actions: [{ label: 'Закрыть', act: 'closeModal' }] }; }
      case 'newClient': return { title: 'Добавить клиента', body: field('Название', inp('name', '', 'ООО «Новый клиент»')) + field('Сегмент', sel('segment', segNames, segNames[0])) + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">' + field('Выручка, млн ₽', inp('revenue', '5')) + field('Маржа, %', inp('margin', '20')) + '</div>' + field('Условия', sel('term', ['отсрочка 14', 'отсрочка 30', 'отсрочка 45', 'отсрочка 60', 'предоплата 50%', 'оплата сразу'], 'отсрочка 30')),
        actions: [{ label: 'Отмена', act: 'closeModal' }, { label: 'Добавить', act: 'addClient', primary: true }] };
      case 'member': { const t = D.team.find((x) => x.name === ds.id); const pct = Math.round(t.fact / t.plan * 100); return { title: t.name, body: '<div class="cw-fields"><div><span>Направление</span><b>' + esc(t.role) + '</b></div><div><span>План</span><b>' + t.plan + ' млн ₽</b></div><div><span>Факт</span><b>' + t.fact + ' млн ₽ (' + pct + '%)</b></div><div><span>Маржа</span><b>' + t.margin + '%</b></div><div><span>Клиенты</span><b>' + t.clients + '</b></div><div><span>Звонки</span><b>' + t.calls + '</b></div><div><span>Конверсия</span><b>' + t.conv + '%</b></div><div><span>Долг</span><b>' + t.debt + ' млн ₽</b></div></div>', actions: [{ label: 'Закрыть', act: 'closeModal' }] }; }
      case 'teamPlan': return { title: 'Согласовать план команды', body: '<p>План <b>168 млн ₽</b>, факт <b>148,6 млн ₽</b> (88%). Согласовать план на декабрь в объёме 180 млн ₽ с учётом дефицита ГСБ?</p><div class="cw-note">После согласования команда увидит обновлённые цели в пеналах.</div>', actions: [{ label: 'Отмена', act: 'closeModal' }, { label: 'Согласовать', act: 'approvePlan', primary: true }] };
      case 'vehicle': { const v = D.logistics.vehicles.find((x) => x.id === ds.id); return { title: 'Машина ' + v.id, body: '<div class="cw-fields"><div><span>Водитель</span><b>' + esc(v.driver) + '</b></div><div><span>Маршрут</span><b>' + esc(v.route) + '</b></div><div><span>Груз</span><b>' + esc(v.cargo) + '</b></div><div><span>Пробег</span><b>' + v.km + ' км</b></div><div><span>Статус</span><b>' + esc(v.status) + '</b></div></div>', actions: [{ label: 'Закрыть', act: 'closeModal' }] }; }
      case 'route': return { title: 'Назначить рейс', body: field('Машина', sel('vehicle', D.logistics.vehicles.map((v) => v.id + ' · ' + v.driver), D.logistics.vehicles[0].id + ' · ' + D.logistics.vehicles[0].driver)) + field('Направление', sel('to', D.logistics.routes.map((r) => r.to), D.logistics.routes[0].to)) + field('Груз, т', inp('tons', '18')) + field('Дата', '<input class="cw-input" type="date" name="date" value="2026-11-28">'),
        actions: [{ label: 'Отмена', act: 'closeModal' }, { label: 'Назначить', act: 'assignRoute', primary: true }] };
      case 'summary': return { title: 'Сводка для коммерческого директора · ноябрь', body: '<div class="cw-list">' + [
        'Выручка 148,6 млн ₽ (+12,4% к октябрю), план 148 млн ₽.',
        'Маржа 26,4% (−1,3 п.п.): стройобъекты 18,9% против подрядчиков 24,6%.',
        'Касса 12.12: −4,2 млн ₽, если не собрать 6,8 млн долгов 60+ дней. Платёж по кредитной линии 8,4 млн.',
        'Дефицит ГСБ: заказы 11 000 поддонов, склад 1 840, покрытие 12 дней.',
        'Кирпич: 14 200 тыс. шт, 61 день оборота — скидка 7% по складу закрывает месяц.',
        'Команда: план 168 млн ₽, факт 148,6 млн ₽ (88%); Сергей М. — 72% плана.'
      ].map((t) => '<div class="cw-lrow"><span class="nm" style="white-space:normal;font-weight:400">' + esc(t) + '</span></div>').join('') + '</div>',
        actions: [{ label: 'Закрыть', act: 'closeModal' }, { label: 'Скачать CSV', act: 'exportSummary', primary: true }] };
      case 'payment': return { title: 'Согласовать платёж', body: '<p>Платёж по кредитной линии <b>8,4 млн ₽</b> на <b>12.12</b>. Касса на 12.12 в базовом сценарии: <b>−4,2 млн ₽</b>.</p><div class="cw-note">Если до 12.12 собрать 6,8 млн долгов 60+, разрыв закрывается (+2,6 млн ₽).</div>', actions: [{ label: 'Отмена', act: 'closeModal' }, { label: 'Согласовать', act: 'approvePayment', primary: true }] };
      case 'scenarioHelp': return { title: 'Сценарии кассы', body: '<div class="cw-list"><div class="cw-lrow col"><span class="nm">Базовый</span><div class="sub">Прогноз как есть: 12.12 — −4,2 млн ₽.</div></div><div class="cw-lrow col"><span class="nm">Собрать долг 60+</span><div class="sub">+6,8 млн ₽ к 12.12 (МастерСтрой): 12.12 → +2,6 млн ₽.</div></div><div class="cw-lrow col"><span class="nm">Перенести платёж</span><div class="sub">Платёж 8,4 млн переносится: 12.12 → +4,2 млн ₽.</div></div></div>', actions: [{ label: 'Закрыть', act: 'closeModal' }, { label: 'Собрать долг 60+', act: 'setScenario', ds: { v: 'Собрать долг 60+' }, primary: true }] };
      case 'calendar': return { title: 'Платёжный календарь · декабрь', body: '<div class="cw-fields">' + D.money.forecast.map((f) => '<div><span>' + f.d + '</span><b>' + (f.v < 0 ? '−' + Math.abs(f.v) : '+' + f.v) + ' млн ₽</b></div>').join('') + '</div>', actions: [{ label: 'Закрыть', act: 'closeModal' }] };
      case 'settings': return { title: 'Настройки', body: '<p>Вид рабочего места — в шторке «Вид»: плотность, тема, роль-пресет, виджеты. Тема переключается кнопкой в топбаре.</p>', actions: [{ label: 'Закрыть', act: 'closeModal' }] };
      default: return null;
    }
  }
  function openModal(key, ds) { ST.modal = { key, ds: ds || {} }; renderModal(); }
  function renderModal() {
    const el = document.getElementById('modal');
    if (!ST.modal) { el.style.display = 'none'; el.innerHTML = ''; return; }
    const def = modalDef(ST.modal.key, ST.modal.ds || {});
    if (!def) { ST.modal = null; el.style.display = 'none'; return; }
    el.style.display = 'grid';
    el.innerHTML = '<div class="cw-modal" role="dialog" aria-label="' + esc(def.title) + '"><div class="cw-modal-h"><h3>' + esc(def.title) + '</h3><button class="cw-icobtn" data-act="closeModal">' + window.ic('x', 15) + '</button></div><div class="cw-modal-b">' + def.body + '</div><div class="cw-modal-f">' +
      (def.actions || []).map((a) => '<button class="cw-btn' + (a.primary ? ' primary' : '') + ' sm" data-act="' + a.act + '"' + (a.ds ? ' data-ds="' + esc(JSON.stringify(a.ds)) + '"' : '') + '>' + esc(a.label) + '</button>').join('') + '</div></div>';
  }
  function formVals() {
    const o = {}; document.querySelectorAll('#modal .cw-modal-b [name]').forEach((el) => o[el.name] = el.value); return o;
  }

  /* ---------- actions ---------- */
  const ACTIONS = {
    closeModal() { ST.modal = null; renderModal(); },
    openModalFrom(ds) { openModal(ds.key, ds); },
    gotoCands(ds) { ST.hr.source = 'Все'; ST.hr.stage = 'Все'; ST.hr.dept = 'Все'; ST.hr.risk = 'Все'; navigate('hr', 'candidates'); toast('Показаны кандидаты вакансии ' + ds.id + ' (все этапы)'); },
    createVacancy() {
      const v = formVals();
      const id = 'V-' + (100 + H.vacancies.length + 1);
      H.vacancies.push({ id, title: v.title || 'Новая вакансия', dept: v.dept, grade: v.grade, priority: 'средний', daysOpen: 0, target: 1, found: 0, city: v.city || 'Пермь', salary: v.salary || '—' });
      ST.modal = null; ST.hr.dept = 'Все'; ST.hr.vacPrio = 'Все'; toast('Вакансия создана: ' + id + ' · ' + (v.title || ''));
      navigate('hr', 'vacancies');
    },
    addInterview() {
      const v = formVals();
      const c = H.candidates.find((x) => x.name === v.candidate) || H.candidates[0];
      H.interviews.push({ id: 'IV-' + (300 + H.interviews.length + 1), candidate: c.name, role: c.role, date: v.date, time: v.time, type: v.type, interviewer: v.interviewer, score: 0, status: 'запланировано' });
      ST.modal = null; toast('Интервью назначено: ' + c.name + ' · ' + v.date + ' ' + v.time);
      render();
    },
    sendOffer(ds) {
      const c = H.candidates.find((x) => x.id === ds.cand);
      c.stage = 'оффер'; c.hasOffer = true;
      ST.modal = null; toast('Оффер отправлен: ' + c.name);
      render();
    },
    signalDone() { ST.modal = null; toast('Сигнал взят в работу — наряд создан'); render(); },
    addClient() {
      const v = formVals();
      D.clients.push({ name: v.name || 'ООО «Новый клиент»', segment: v.segment, revenue: +v.revenue || 0, margin: +v.margin || 0, term: v.term, trend: 0 });
      ST.modal = null; toast('Клиент добавлен: ' + (v.name || ''));
      render();
    },
    approvePayment() { ST.modal = null; toast('Платёж 8,4 млн ₽ согласован на 12.12'); render(); },
    approvePlan() { ST.modal = null; toast('План команды на декабрь согласован'); render(); },
    sendFactoryOrder() {
      const v = formVals();
      ST.modal = null; toast('Заявка: ' + v.qty + ' поддонов · ' + v.factory);
      render();
    },
    assignRoute() {
      const v = formVals();
      ST.modal = null; toast('Рейс назначен: ' + v.vehicle.split(' · ')[0] + ' → ' + v.to + ' · ' + v.tons + ' т');
      render();
    },
    remind() { ST.modal = null; toast('Письмо-напоминание отправлено'); render(); },
    exportSummary() {
      ST.modal = null; toast('Сводка выгружена'); downloadCsv('dealerSummary');
    },
    setScenario(ds) { ST.dealer.scenario = ds.v; ST.modal = null; render(); toast('Сценарий: ' + ds.v); },
    setTheme(ds) { ST.theme = ds.theme; render(); },
    toggleTheme() { ST.theme = ST.theme === 'dark' ? 'light' : 'dark'; render(); },
    settings() { openModal('settings'); },
    views(ds, el) { openMenu('views', el); },
    toggleRail() { ST.railOpen = !ST.railOpen; render(); },
    sheetToggle(ds) { const d = (ds && ds.domain) || ST.d; ST[d] = ST[d] || {}; ST[d].sheetCollapsed = !ST[d].sheetCollapsed; render(); toast(ST[d].sheetCollapsed ? 'Панель ассистента свёрнута' : 'Панель ассистента развёрнута'); },
    memClearFilters() { ST.hr.memScope = 'Все'; ST.hr.memTopic = 'all'; ST.hr.memStage = 'Все'; ST.hr.memType = 'Все'; ST.hr.memNode = null; ST.hr.memPage = 1; render(); toast('Фильтры сброшены'); },
    search() { const inp = document.querySelector('[data-ask-input]'); if (inp) { inp.focus(); toast('Спросите ассистента — он видит данные экрана'); } else { document.querySelector('[data-set$="sheet=ai"]') && document.querySelector('[data-set$="sheet=ai"]').click(); } },
    widgetMore() { toast('Настройка виджета — перетаскивание и параметры'); },
    toggleWidget(el) {
      const dom = ST[ST.d]; dom.widgets = dom.widgets || {};
      dom.widgets[el.dataset.w] = !(dom.widgets[el.dataset.w] !== false);
      render(); toast('Виджет: ' + el.dataset.w + ' — ' + (dom.widgets[el.dataset.w] ? 'вкл' : 'выкл'));
    },
    saveView() { toast('Вид сохранён'); },
    resetView() { ST[ST.d].widgets = {}; ST[ST.d].density = 'Стандарт'; render(); toast('Вид сброшен по умолчанию'); },
    askInput() { const inp = document.querySelector('[data-ask-input]'); if (inp && inp.value.trim()) ask(inp.value.trim()); },
    askSugg(el) { ask(el.dataset.q); },
    stageGo(ds) { ST.hr.stage = ds.v; navigate('hr', 'candidates'); },
    memPage(ds) { const d = parseInt(ds.v, 10) || 0; ST.hr.memPage = Math.max(1, (ST.hr.memPage || 1) + d); render(); },
    memStage(ds) { ST.hr.memStage = ds.v; ST.hr.memPage = 1; render(); },
    ontoSel(ds) { ST.hr.ontoSel = ds.v; ST.modal = { key: 'ontoClass', ds: { id: ds.id } }; render(); },
    ontoSpin() { ST.hr.ontoSpin = !ST.hr.ontoSpin; render(); },
    ontoPlay() { if (window.HR_PLAY_TOGGLE) window.HR_PLAY_TOGGLE('onto'); render(); },
    ontoLabels() { ST.hr.ontoLabelsAll = !ST.hr.ontoLabelsAll; render(); },
    ontoReset() { if (window.HR_VIEW_RESET) window.HR_VIEW_RESET('onto'); render(); toast('Вид сброшен'); },
    ontoLayerPick(ds) { ST.hr.ontoLayer = (ST.hr.ontoLayer === ds.v ? 'all' : ds.v); render(); },
    memSpin() { ST.hr.memSpin = !ST.hr.memSpin; render(); },
    memPlay() { if (window.HR_PLAY_TOGGLE) window.HR_PLAY_TOGGLE('mem'); render(); },
    memLabels() { ST.hr.memLabelsAll = !ST.hr.memLabelsAll; render(); },
    memReset() { if (window.HR_VIEW_RESET) window.HR_VIEW_RESET('mem'); render(); toast('Вид сброшен'); },
    ontoClear() { ST.hr.ontoSel = ''; ST.hr.ontoShow = 'Классы'; ST.hr.ontoRel = 'Связи'; render(); },
    ontoLinks() { ST.modal = null; ST.hr.ontoRel = 'Связи'; ST.hr.ontoShow = 'Классы'; render(); },
    gotoMemory() { ST.modal = null; ST.hr.memView = 'Дерево'; ST.hr.memScope = 'Все'; ST.hr.memTopic = 'all'; ST.hr.memNode = null; navigate('hr', 'memory'); },
    memTopic(ds) { ST.hr.memTopic = (ST.hr.memTopic === ds.v ? 'all' : ds.v); ST.hr.memNode = null; render(); },
    memPick(ds) { ST.hr.memNode = ds.v; render(); }
  };

  /* ---------- assistant ---------- */
  function answerFor(domain, screen, q) {
    const lq = q.toLowerCase();
    const has = (arr) => arr.some((k) => lq.indexOf(k) >= 0);
    if (domain === 'dealer') {
      const a = D.agent.answers;
      const pick = (keys) => { for (const x of a) if (keys.some((k) => x.q.toLowerCase().indexOf(k) >= 0)) return x.a; return null; };
      if (has(['касс', '12', 'деньг', 'разрыв'])) return { html: esc(pick(['касс']) || a[1].a), kv: '<span>12.12 <b>−4,2 млн</b></span><span>долги 60+ <b>6,8 млн</b></span>' };
      if (has(['марж', 'теряем', 'прибыл'])) return { html: esc(pick(['марж']) || a[0].a), kv: '<span>стройобъекты <b>18,9%</b></span><span>подрядчики <b>24,6%</b></span>' };
      if (has(['менеджер', 'команд', 'недотяг'])) return { html: esc(pick(['менеджер']) || a[2].a), kv: '<span>Сергей М. <b>72%</b></span><span>Наталья Б. <b>79%</b></span>' };
      if (has(['кирпич', 'склад', 'затовар'])) return { html: esc(pick(['кирпич']) || a[3].a), kv: '<span>склад <b>14 200</b></span><span>оборот <b>61 дн</b></span>' };
      if (has(['доставк', 'рейс', 'машин', 'логист'])) return { html: 'Парк 14 машин: 9 в рейсе, 3 на погрузке, 2 в ремонте. В срок — 91%, средний радиус 84 км, пробег 1 284 км за день.', kv: '<span>в срок <b>91%</b></span><span>рейс <b>9</b></span>' };
      if (has(['долг', 'дебитор'])) return { html: 'Дебиторка 41,2 млн ₽, просрочено 13,1 млн. Крупнейший должник — ООО «МастерСтрой»: 6,8 млн, 62 дня.', kv: '<span>долг <b>41,2 млн</b></span><span>60+ <b>6,8 млн</b></span>' };
      return { html: 'Спросите про кассу 12.12, маржу, склад, команду или доставку — отвечу по данным ноября.', kv: '' };
    }
    // HR
    const PR = window.HR_PROCESS;
    const lnk = (label, attr) => '<button class="cw-linkbtn" ' + attr + '>' + label + '</button>';
    if (PR && has(['процесс', 'узк', 'бутылочн', 'bottleneck', 'сколько жд', 'карта процесса'])) {
      const bs = PR.bottlenecks;
      const b0 = bs[0], b1 = bs[1], b2 = bs[2];
      const html = 'По журналу событий (' + PR.kpis.cases + ' кейсов, ' + PR.kpis.events + ' событий) главное узкое место — <b>' + esc(b0.label) + '</b>: ожидание ' + b0.avgWaitD.toFixed(1) + ' дн при SLA ' + b0.slaH + ' ч, нарушений ' + Math.round(b0.slaViolShare) + '%, сверх SLA ' + Math.round(b0.excessDays) + ' кейсо-дней. Следом: ' + esc(b1.label) + ' (' + b1.avgWaitD.toFixed(1) + ' дн) и ' + esc(b2.label) + ' (' + b2.avgWaitD.toFixed(1) + ' дн). Причина: ' + esc(b0.cause) + '.' +
        '<div class="cw-anslinks">' + lnk('Открыть карту процесса', 'data-nav="hr/process"') + lnk('Операция: ' + esc((PR.activities.find((a) => a.id === b0.activity) || {}).short || b0.activity), 'data-nav="hr/process" data-set="hr.procAct=' + b0.activity + ';hr.procView=Узкие места"') + lnk('Вывод в памяти', 'data-nav="hr/memory" data-set="hr.memView=Выводы"') + '</div>';
      return { html, kv: '<span>кейсов <b>' + PR.kpis.cases + '</b></span><span>событий <b>' + PR.kpis.events + '</b></span><span>ожидание <b>' + PR.kpis.waitShare + '%</b></span><span>нарушений SLA <b>' + PR.kpis.slaViol + '%</b></span>' };
    }
    if (PR && has(['что делать', 'мероприят', 'рекоменд', 'поднять', 'улучш'])) {
      const b0 = PR.bottlenecks[0];
      return { html: 'По узкому месту «' + esc(b0.label) + '»: ' + esc(b0.action) + '. Ожидаемый эффект — снять ' + Math.round(b0.excessDays) + ' кейсо-дней сверх SLA и сократить lead time (сейчас ' + PR.kpis.avgLeadD + ' дн).' +
        '<div class="cw-anslinks">' + lnk('К узким местам', 'data-nav="hr/process" data-set="hr.procView=Узкие места"') + lnk('Выводы в памяти', 'data-nav="hr/memory" data-set="hr.memView=Выводы"') + '</div>',
        kv: '<span>операция <b>' + b0.activity + '</b></span><span>ожидание <b>' + b0.avgWaitD.toFixed(1) + ' дн</b></span><span>SLA <b>' + b0.slaH + ' ч</b></span>' };
    }
    if (has(['угроз', 'срыв', 'ваканс'])) { const v = H.vacancies.filter((x) => x.daysOpen > 45).slice().sort((a, b) => b.daysOpen - a.daysOpen); return { html: 'Под угрозой: ' + v.map((x) => esc(x.title) + ' (' + x.daysOpen + ' дн)').join(', ') + '.' + '<div class="cw-anslinks">' + lnk('Вакансии', 'data-nav="hr/vacancies"') + lnk('Узкие места процесса', 'data-nav="hr/process" data-set="hr.procView=Узкие места"') + '</div>', kv: '<span>дольше 45 дн <b>' + v.length + '</b></span>' }; }
    if (has(['сильн', 'лучш', 'топ', 'кто сильнее'])) { const c = H.candidates.slice().sort((a, b) => b.score - a.score)[0]; return { html: 'Сильнее всех — <b>' + esc(c.name) + '</b>, скоринг ' + c.score + ', этап «' + esc(c.stage) + '», ' + esc(c.role) + '.' + '<div class="cw-anslinks">' + lnk('Кандидаты', 'data-nav="hr/candidates" data-set="hr.selCand=' + c.id + '"') + '</div>', kv: '<span>скоринг <b>' + c.score + '</b></span><span>этап <b>' + esc(c.stage) + '</b></span><span>вилка <b>' + esc(c.salary) + '</b></span>' }; }
    if (has(['отказ'])) { const r = H.rejections[0]; return { html: 'Чаще всего отказывают из-за ожиданий по зарплате — ' + r.count + ' из 77, второй мотив — нет отраслевого опыта (18).' + '<div class="cw-anslinks">' + lnk('Воронка и причины', 'data-nav="hr/funnel"') + lnk('Вывод «вилка ниже рынка»', 'data-nav="hr/memory" data-set="hr.memView=Выводы"') + '</div>', kv: '<span>зарплата <b>' + r.count + '</b></span><span>опыт <b>18</b></span>' }; }
    if (has(['стоит', 'стоим', 'бюджет', 'наём'])) { const cost = H.sources.reduce((s, x) => s + x.cost, 0), hired = H.sources.reduce((s, x) => s + x.hired, 0); return { html: 'Платный найм — ' + Math.round(cost / 1000) + ' тыс ₽ на ' + hired + ' наймов: около ' + Math.round(cost / hired / 1000) + ' тыс ₽ за найм. Агентство — 480 тыс ₽ на 2 найма, реферал — 120 тыс ₽ на 4.' + '<div class="cw-anslinks">' + lnk('Источники', 'data-nav="hr/funnel"') + '</div>', kv: '<span>всего <b>' + Math.round(cost / 1000) + ' тыс ₽</b></span><span>за найм <b>' + Math.round(cost / hired / 1000) + ' тыс ₽</b></span>' }; }
    if (has(['как прошли', 'интервь'])) { const pl = H.interviews.filter((x) => x.status === 'запланировано').length, dn = H.interviews.filter((x) => x.status === 'проведено').length, cn = H.interviews.filter((x) => x.status === 'отменено').length; return { html: 'Интервью в периоде: ' + H.interviews.length + ', запланировано ' + pl + ', проведено ' + dn + ', отменено ' + cn + '.' + '<div class="cw-anslinks">' + lnk('Интервью', 'data-nav="hr/interviews"') + lnk('Узкое место «Финал»', 'data-nav="hr/process" data-set="hr.procAct=A08;hr.procView=Узкие места"') + '</div>', kv: '<span>всего <b>' + H.interviews.length + '</b></span><span>отменено <b>' + cn + '</b></span>' }; }
    if (has(['онтолог'])) return { html: 'Онтология найма: ' + O.classes.length + ' классов, ' + O.instances.length + ' экземпляров, ' + O.links.length + ' связей, ' + O.layers.length + ' слоёв (включая «Процессы»).' + '<div class="cw-anslinks">' + lnk('Онтология', 'data-nav="hr/ontology"') + lnk('Карта процесса', 'data-nav="hr/process"') + '</div>', kv: '<span>классов <b>' + O.classes.length + '</b></span><span>слоёв <b>' + O.layers.length + '</b></span>' };
    if (has(['памят', 'событ'])) return { html: 'В памяти ' + H.feed.length + ' событий найма: скрининг, отказы, офферы. Плюс 5 выводов-разборов по данным.' + '<div class="cw-anslinks">' + lnk('Память', 'data-nav="hr/memory"') + lnk('Выводы', 'data-nav="hr/memory" data-set="hr.memView=Выводы"') + '</div>', kv: '<span>событий <b>' + H.feed.length + '</b></span>' };
    if (has(['вопрос', 'интервью'])) return { html: 'Вопросы на интервью: 1) опыт похожих задач и масштаб; 2) почему уходит с текущего места; 3) срок выхода и ожидания по вилке; 4) как проверял гипотезы; 5) вопросы к команде.', kv: '<span>4–5 вопросов</span>' };
    return { html: 'Демо-ассистент. Спросите про воронку, вакансии, кандидатов, интервью, онтологию или память — или выберите подсказку ниже.', kv: '' };
  }
  function ask(q) {
    const dom = ST[ST.d];
    const key = ST.d + ':' + ST.s;
    dom.chat[key] = dom.chat[key] || [];
    dom.chat[key].push({ who: 'me', html: esc(q) });
    const a = answerFor(ST.d, ST.s, q);
    dom.chat[key].push({ who: 'ai', html: a.html, kv: a.kv });
    ST.scrollChat = true;
    render();
  }

  /* ---------- CSV ---------- */
  const CSVS = {
    hrCandidates: () => ({ name: 'hr-candidates.csv', head: ['id', 'name', 'vacancy', 'role', 'stage', 'daysInStage', 'score', 'source', 'salary', 'city', 'risk'], rows: H.candidates.map((c) => [c.id, c.name, c.vacancy, c.role, c.stage, c.daysInStage, c.score, c.source, c.salary, c.city, c.risk]) }),
    hrVacancies: () => ({ name: 'hr-vacancies.csv', head: ['id', 'title', 'dept', 'grade', 'priority', 'daysOpen', 'target', 'found', 'city', 'salary'], rows: H.vacancies.map((v) => [v.id, v.title, v.dept, v.grade, v.priority, v.daysOpen, v.target, v.found, v.city, v.salary]) }),
    hrOverview: () => ({ name: 'hr-overview.csv', head: ['metric', 'value', 'note'], rows: H.kpi.map((k) => [k.label, k.value, k.note]) }),
    hrFunnel: () => ({ name: 'hr-funnel.csv', head: ['stage', 'count', 'conv'], rows: H.funnel.map((f) => [f.stage, f.count, f.conv]) }),
    hrInterviews: () => ({ name: 'hr-interviews.csv', head: ['id', 'candidate', 'role', 'date', 'time', 'type', 'interviewer', 'score', 'status'], rows: H.interviews.map((i) => [i.id, i.candidate, i.role, i.date, i.time, i.type, i.interviewer, i.score, i.status]) }),
    hrFeed: () => ({ name: 'hr-feed.csv', head: ['id', 'date', 'candidate', 'role', 'text', 'stage'], rows: H.feed.map((e) => [e.id, e.date, e.candidate, e.role, e.text, e.stage]) }),
    hrConclusions: () => ({ name: 'hr-conclusions.csv', head: ['id', 'confidence', 'branch', 'label', 'root', 'facts', 'why', 'actions', 'effect'], rows: ((window.HR_MEMORY || {}).conclusions || []).map((c) => [c.id, c.confidence, c.branch, c.label, c.root, c.facts.join(' | '), c.why.map((w) => w.q + ' -> ' + w.a).join(' | '), c.actions.map((a) => a.title + ' (' + a.type + ', ' + a.owner + ', ' + a.due + ')').join(' | '), c.effect]) }),
    hrProcess: () => ({ name: 'hr-process-bottlenecks.csv', head: ['rank', 'activity', 'label', 'avgWaitD', 'slaH', 'slaViolShare', 'excessDays', 'count', 'cause', 'action'], rows: ((window.HR_PROCESS || {}).bottlenecks || []).map((b) => [b.rank, b.activity, b.label, b.avgWaitD, b.slaH, b.slaViolShare, b.excessDays, b.count, b.cause, b.action]) }),
    hrOntology: () => ({ name: 'hr-ontology.csv', head: ['type', 'name', 'kind', 'layer', 'param', 'desc'], rows: O.classes.map((c) => ['class', c.name, c.kind, c.layer, c.n, c.desc]).concat(O.relations.map((r0) => ['relation', r0.s + ' —' + r0.rel + '→ ' + r0.t, 'связь', '', r0.card, ''])) }),
    dealerGoods: () => ({ name: 'dealer-goods.csv', head: ['group', 'rev', 'share', 'stock', 'unit', 'cover', 'days', 'margin', 'trend'], rows: D.goods.map((g) => [g.group, g.rev, g.share, g.stock, g.unit, g.cover, g.days, g.margin, g.trend]) }),
    dealerTeam: () => ({ name: 'dealer-team.csv', head: ['name', 'role', 'plan', 'fact', 'margin', 'clients', 'calls', 'conv', 'debt'], rows: D.team.map((t) => [t.name, t.role, t.plan, t.fact, t.margin, t.clients, t.calls, t.conv, t.debt]) }),
    dealerClients: () => ({ name: 'dealer-clients.csv', head: ['name', 'segment', 'revenue', 'margin', 'term', 'trend'], rows: D.clients.map((c) => [c.name, c.segment, c.revenue, c.margin, c.term, c.trend]) }),
    dealerForecast: () => ({ name: 'dealer-forecast.csv', head: ['date', 'cash_million_rub'], rows: D.money.forecast.map((f) => [f.d, f.v]) }),
    dealerLogistics: () => ({ name: 'dealer-logistics.csv', head: ['id', 'driver', 'route', 'cargo', 'status', 'km'], rows: D.logistics.vehicles.map((v) => [v.id, v.driver, v.route, v.cargo, v.status, v.km]) }),
    dealerSummary: () => ({ name: 'dealer-summary.csv', head: ['metric', 'value'], rows: [['revenue', '148,6 млн'], ['margin', '26,4%'], ['cash_12_12', '-4,2 млн'], ['debt_60plus', '6,8 млн'], ['gsb_cover_days', '12']] })
  };
  function csvText(key) {
    const def = CSVS[key] && CSVS[key]();
    if (!def) return '';
    const q = (s) => '"' + String(s).replace(/"/g, '""') + '"';
    return '\ufeff' + [def.head.map(q).join(';')].concat(def.rows.map((r) => r.map(q).join(';'))).join('\r\n');
  }
  function downloadCsv(key) {
    const def = CSVS[key] && CSVS[key]();
    if (!def) return;
    try {
      const blob = new Blob([csvText(key)], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = def.name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      toast('CSV: ' + def.name);
    } catch (e) { toast('Экспорт: ' + def.name); }
  }

  /* ---------- events ---------- */
  function onClick(e) {
    const t = e.target;
    const menuBtn = t.closest('[data-menu]');
    if (menuBtn) { e.preventDefault(); openMenu(menuBtn.dataset.menu, menuBtn); return; }
    const popItem = t.closest('#pop .mi');
    if (popItem) {
      if (popItem.dataset.nav) { ST.menu = null; const p = popItem.dataset.nav.split('/'); navigate(p[0], p[1]); }
      else if (popItem.dataset.set) applySet(popItem.dataset.set);
      return;
    }
    if (!t.closest('#pop') && !t.closest('[data-menu]')) { if (ST.menu) { ST.menu = null; renderPop(); } }
    const askBtn = t.closest('[data-ask]');
    if (askBtn) { ask(askBtn.dataset.ask); return; }
    const nav = t.closest('[data-nav]');
    if (nav) { e.preventDefault(); if (nav.dataset.set) String(nav.dataset.set).split(';').forEach((x) => setPath(x)); const p = nav.dataset.nav.split('/'); navigate(p[0], p[1]); return; }
    const setEl = t.closest('[data-set]');
    if (setEl) { e.preventDefault(); applySet(setEl.dataset.set); return; }
    const modalEl = t.closest('[data-modal]');
    if (modalEl) { e.preventDefault(); openModal(modalEl.dataset.modal, Object.assign({}, modalEl.dataset)); return; }
    const row = t.closest('[data-row]');
    if (row) {
      if (row.dataset.row === 'cand') { ST.hr.selCand = row.dataset.id; render(); }
      return;
    }
    const csv = t.closest('[data-csv]');
    if (csv) { e.preventDefault(); downloadCsv(csv.dataset.csv); return; }
    const act = t.closest('[data-act]');
    if (act) {
      const fn = ACTIONS[act.dataset.act];
      if (fn) { e.preventDefault(); let ds = act.dataset; if (act.dataset.ds) { try { ds = Object.assign({}, act.dataset, JSON.parse(act.dataset.ds)); } catch (err) {} } fn(ds, act); }
      return;
    }
  }
  function onKey(e) {
    if (e.key === 'Enter' && e.target && e.target.matches && e.target.matches('[data-ask-input]')) { e.preventDefault(); ACTIONS.askInput(); }
    if (e.key === 'Escape') { if (ST.modal) { ST.modal = null; renderModal(); } if (ST.menu) { ST.menu = null; renderPop(); } }
  }
  function onHash() {
    const m = location.hash.match(/^#\/(hr|dealer)\/([a-z]+)/);
    if (m) { ST.d = m[1]; ST.s = m[2]; ST.modal = null; ST.menu = null; render(); }
  }

  window.HR_SIGNALS = [
    { score: 93, tone: 'alarm', title: 'Финалист ждёт оффер, конкурент активен', effect: 'закрытие на 2 недели раньше', deadline: 'сегодня', why: 'Кандидат на финале пять дней, статус не двигался. В заметках — предложение от конкурента.', action: 'согласовать оффер и назначить дату выхода' },
    { score: 90, tone: 'warn', title: 'Вакансия 45 дней без финалистов', effect: 'срыв квартального плана', deadline: '12.12', why: 'Воронка: 18 скринингов, ноль интервью. Требования шире рынка, отклик падает.', action: 'пересмотреть требования и вернуть сильных отказников' },
    { score: 87, tone: 'acc', title: '18 резюме без ответа с 02.12', effect: 'задержка 6 дней', deadline: '09.12', why: 'SLA скрининга — два дня. Пачка стоит, кандидаты остывают, часть уходит к конкурентам.', action: 'назначить разбор пачкой и обновить статусы' },
    { score: 85, tone: 'warn', title: 'Оффер ниже рынка на 12%', effect: 'риск отказа 40%', deadline: '10.12', why: 'Медиана по рынку — 320 тыс ₽, в оффере 280 тыс ₽. Кандидат сравнивает два предложения.', action: 'пересмотреть вилку до рыночной' },
    { score: 80, tone: 'acc', title: 'Пять интервью без фидбека', effect: 'задержка 4 дня', deadline: '08.12', why: 'Интервью прошли, оценки не выставлены. Кандидаты ждут и продолжают поиск.', action: 'напомнить интервьюерам и собрать оценки' }
  ];

  window.APP_RERENDER = render;
  function boot() {
    // initial route: hash > query > defaults
    const q = new URLSearchParams(location.search);
    const m = location.hash.match(/^#\/(hr|dealer)\/([a-z]+)/);
    if (m) { ST.d = m[1]; ST.s = m[2]; }
    else if (q.get('d') && window.SCREENS[q.get('d')] && window.SCREENS[q.get('d')][q.get('s') || 'overview']) { ST.d = q.get('d'); ST.s = q.get('s') || 'overview'; }
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    window.addEventListener('hashchange', onHash);
    window.addEventListener('resize', () => { if (ST.menu) { ST.menu = null; renderPop(); } });
    render();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
