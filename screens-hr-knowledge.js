/* HR · Онтология и Память — интерактивные экраны (cortex-work) */
(function () {
  const H = window.HR_DATA, O = window.HR_ONTO, W = window.W, ic = window.ic, C = window.Charts, esc = W.esc;
  const st = () => window.ST.hr;
  const F0 = (v) => String(Math.round(v));
  const TABS = (active) => W.tabs([
    { label: 'Обзор', nav: 'overview', on: active === 'overview' },
    { label: 'Воронка', nav: 'funnel', on: active === 'funnel' },
    { label: 'Кандидаты', c: H.candidates.length, nav: 'candidates', on: active === 'candidates' },
    { label: 'Вакансии', c: H.vacancies.length, nav: 'vacancies', on: active === 'vacancies' },
    { label: 'Интервью', c: H.interviews.length, nav: 'interviews', on: active === 'interviews' },
    { label: 'Онтология', nav: 'ontology', on: active === 'ontology' },
    { label: 'Память', nav: 'memory', on: active === 'memory' }
  ], 'hr', '<span class="dot"></span> обновлено 14:32');

  /* ---------------- Онтология ---------------- */
  const SHORT = { 'Этап воронки': 'Этап', 'Роль / грейд': 'Роль', 'Метрика найма': 'Метрика', 'Согласие ПДн': 'ПДн', 'Подразделение': 'Подразд.' };
  const short = (n) => SHORT[n] || n;

  function graphSvg() {
    const cs = O.classes, n = cs.length, cx = 172, cy = 122, r = 92;
    const pos = {};
    cs.forEach((c, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; pos[c.name] = [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
    const sel = st().ontoSel || '';
    const touches = (a, b) => !sel || a === sel || b === sel;
    let edges = '', nodes = '';
    O.links.forEach((l) => {
      const p1 = pos[l[0]], p2 = pos[l[2]]; if (!p1 || !p2) return;
      const on = touches(l[0], l[2]);
      edges += '<line x1="' + p1[0].toFixed(1) + '" y1="' + p1[1].toFixed(1) + '" x2="' + p2[0].toFixed(1) + '" y2="' + p2[1].toFixed(1) + '" stroke="' + (on ? 'var(--line2)' : 'var(--line)') + '" stroke-width="' + (sel && on ? 1.5 : 1) + '" opacity="' + (on ? 1 : 0.35) + '"/>';
    });
    cs.forEach((c) => {
      const p = pos[c.name];
      const on = !sel || c.name === sel || O.links.some((l) => touches(l[0], l[2]) && (l[0] === c.name || l[2] === c.name));
      const isSel = c.name === sel;
      const ty = p[1] < cy ? p[1] - 10 : p[1] + 17;
      nodes += '<g data-act="ontoSel" data-v="' + esc(c.name) + '" data-id="' + c.id + '" style="cursor:pointer" opacity="' + (on ? 1 : 0.38) + '">' +
        '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + (isSel ? 7.5 : 5) + '" fill="' + (isSel ? 'var(--accent)' : 'var(--surface)') + '" stroke="' + (isSel ? 'var(--accent)' : 'var(--ink)') + '" stroke-width="1.3"/>' +
        '<text x="' + p[0].toFixed(1) + '" y="' + ty.toFixed(1) + '" text-anchor="middle" font-size="8.6" fill="' + (isSel ? 'var(--accent-ink)' : 'var(--muted)') + '" font-weight="' + (isSel ? 650 : 500) + '">' + esc(short(c.name)) + '</text></g>';
    });
    return '<svg class="cw-onto" viewBox="0 0 344 248" role="img" aria-label="Граф классов онтологии">' + edges + nodes + '</svg>';
  }

  function ontology() {
    const sel = st().ontoSel || '';
    const show = st().ontoShow || 'Классы';
    const rel = st().ontoRel || 'Связи';
    const classes = O.classes;
    const inst = O.instances;
    const rowsCls = classes.map((c) => '<button class="cw-ocell' + (c.name === sel ? ' on' : '') + '" data-act="ontoSel" data-v="' + esc(c.name) + '" data-id="' + c.id + '"><b>' + esc(c.name) + '</b><span>' + esc(c.kind) + ' · ' + c.n + '</span></button>').join('');
    const rowsInst = inst.map((c) => '<button class="cw-ocell" data-modal="ontoInst" data-name="' + esc(c.name) + '"><b>' + esc(c.name) + '</b><span>' + esc(c.kind) + '</span></button>').join('');
    const listRows = '<div class="cw-ocell-grid">' + (show === 'Классы' ? rowsCls : rowsInst) + '</div>';
    const linksAll = sel ? O.links.filter((l) => l[0] === sel || l[2] === sel) : O.links;
    const linkRows = linksAll.slice(0, rel === 'Связи' && !sel ? 6 : 30).map((l) => '<div class="cw-lrow"><span class="nm">' + esc(l[0]) + '</span><span class="gap"></span><span class="vl">' + esc(l[1]) + ' →</span><span class="nm" style="font-weight:500">' + esc(l[2]) + '</span></div>').join('');
    const tripRows = O.triples.map((t) => '<div class="cw-lrow"><span class="nm">' + esc(t[0]) + '</span><span class="gap"></span><span class="vl">' + esc(t[1]) + '</span><span class="nm" style="font-weight:500">' + esc(t[2]) + '</span></div>').join('');
    const stds = O.standards.map((s) => '<div class="cw-ocell" style="cursor:default"><b>' + esc(s.id) + '</b><span style="white-space:normal;line-height:1.35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical">' + esc(s.what) + '</span></div>').join('');
    const relBody = rel === 'Связи' ? linkRows : tripRows;
    const selObj = classes.find((c) => c.name === sel);
    return `
    <div class="cw" data-theme="${window.ST.theme}">
      ${W.rail(W.RAIL_HR, 'ontology', 'ОР', 'hr')}
      <div class="cw-shell">
        ${W.top('HR · Найм · Онтология', 'hr')}
        <div class="cw-body">
          <main class="cw-main">
            <div class="cw-head">
              <div><h1>${O.title}</h1><p>${esc(O.note)}</p></div>
              <div class="cw-head-r">
                <button class="cw-btn ghost sm" data-csv="hrOntology">${ic('download', 13)} Экспорт</button>
                <button class="cw-btn primary sm" data-set="hr.sheet=ai">${ic('sparkle', 13)} Спросить ассистента</button>
              </div>
            </div>
            ${TABS('ontology')}
            <div class="cw-filters">
              ${W.filter('Показать', show, 'hr.ontoShow')}
              ${W.filter('Связи', rel, 'hr.ontoRel')}
              ${sel ? '<button class="cw-chip active" data-act="ontoClear">Класс: <b>' + esc(sel) + '</b> ' + ic('x', 12) + '</button>' : '<span class="cw-note" style="align-self:center">Клик по узлу графа или классу — описание и связи</span>'}
              <div class="sp"></div>
              <button class="cw-filter" data-act="ontoClear">${ic('filter', 13)} Сбросить выбор</button>
            </div>
            <div class="cw-kpis k4">
              ${W.kpi('Классов', String(O.classes.length), '', 'сущности домена')}
              ${W.kpi('Экземпляров', String(O.instances.length), '', 'реальные объекты')}
              ${W.kpi('Связей', String(O.links.length), '', 'отношения между классами')}
              ${W.kpi('Стандартов', String(O.standards.length), '', 'ESCO, HR-XML, ISO 30414')}
            </div>
            <div class="cw-grid">
              <div class="s7 cw-col">
                ${W.w('Граф классов', `<div class="cw-chartpad cw-ontowrap">${graphSvg()}</div>`, { sub: O.classes.length + ' классов · ' + O.links.length + ' связей', f: `<span>${sel ? 'Выбран класс: ' + esc(sel) : 'Все классы · клик по узлу выделяет связи'}</span><a class="cw-link" data-set="hr.ontoShow=Экземпляры">К экземплярам →</a>` })}
                ${W.w(rel, `<div class="cw-list">${relBody || '<div class="cw-note" style="padding:6px 0">Нет связей для выбранного класса</div>'}</div>`, { h: W.seg(['Связи', 'Триплеты'], rel, 'hr.ontoRel'), sub: rel === 'Связи' ? (sel ? 'связи: ' + esc(sel) : 'первые 6 из ' + O.links.length) : O.triples.length + ' примера', f: rel === 'Связи' && !sel ? '<span>Клик по классу — покажем все его связи</span>' : '' })}
              </div>
              <div class="s5 cw-col">
                ${W.w(show, `${listRows}`, { h: W.seg(['Классы', 'Экземпляры'], show, 'hr.ontoShow'), sub: show === 'Классы' ? classes.length + ' классов' : inst.length + ' экземпляров', f: show === 'Классы' ? '<span>Клик по строке — описание и связи</span>' : '<span>Клик по строке — карточка экземпляра</span>' })}
                ${W.w('Стандарты', `<div class="cw-ocell-grid">${stds}</div>`, { sub: 'отраслевые' })}
              </div>
            </div>
          </main>
          ${W.sheetAI({
            domain: 'hr', screen: 'ontology',
            chat: W.bubbleAI('Онтология найма: <b>' + O.classes.length + ' классов</b>, ' + O.instances.length + ' экземпляров, ' + O.links.length + ' связей. Цепочка: вакансия → этап → кандидат → интервью → оффер → выход.', '<span>классов <b>' + O.classes.length + '</b></span><span>связей <b>' + O.links.length + '</b></span>'),
            sugg: ['Что такое онтология?', 'Где узкое место?', 'Какие вакансии под угрозой?']
          })}
        </div>
      </div>
    </div>`;
  }

  /* ---------------- Память ---------------- */
  const catOf = (t) => {
    const l = t.toLowerCase();
    if (/отказ|отклонён|отклонен|не пройден|не совпали/.test(l)) return 'Отказ';
    if (l.indexOf('отклик') === 0 || l.indexOf('резюме') === 0) return 'Отклик';
    if (l.indexOf('скрининг') >= 0 || l.indexOf('ожидания') >= 0) return 'Скрининг';
    if (l.indexOf('интервью') >= 0 || l.indexOf('фидбек') >= 0) return 'Интервью';
    if (l.indexOf('финал') >= 0 || l.indexOf('обсуждение оффера') >= 0) return 'Финал';
    if (l.indexOf('оффер') >= 0 || l.indexOf('контроффер') >= 0) return 'Оффер';
    return 'Прочее';
  };
  const periodRange = () => {
    const p = st().period;
    if (p.indexOf('Сентябрь') === 0) return ['2026-09-01', '2026-10-31'];
    if (p.indexOf('Октябрь') === 0) return ['2026-10-01', '2026-11-24'];
    return ['2026-09-01', '2026-12-31'];
  };

  function memory() {
    const stage = st().memStage, type = st().memType || 'Все';
    const r = periodRange();
    const base = H.feed.filter((e) => e.date >= r[0] && e.date <= r[1]);
    const filtered = base.filter((e) => (stage === 'Все' || e.stage === stage) && (type === 'Все' || catOf(e.text) === type));
    const sorted = filtered.slice().sort((a, b) => (b.date + b.id).localeCompare(a.date + a.id));
    const PAGE = 12;
    const pages = Math.max(1, Math.ceil(sorted.length / PAGE));
    const page = Math.min(Math.max(1, st().memPage || 1), pages);
    const slice = sorted.slice((page - 1) * PAGE, page * PAGE);
    const first = sorted.length ? (page - 1) * PAGE + 1 : 0, last = Math.min(page * PAGE, sorted.length);
    const rows = slice.map((e) => `
      <div class="cw-tr click" data-modal="event" data-id="${esc(e.id)}" style="grid-template-columns:46px 108px minmax(0,1.25fr) minmax(0,1fr) 78px">
        <span class="r" style="color:var(--muted)">${e.date.slice(8, 10)}.${e.date.slice(5, 7)}</span>
        <span class="nm">${esc(e.candidate)}</span>
        <span style="font-size:11.5px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(e.text)}</span>
        <span style="font-size:11px;color:var(--dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(e.role)}</span>
        <span><span class="cw-badge ${e.stage === 'оффер' ? 'ok' : e.stage === 'отклик' ? '' : 'neutral'}">${esc(e.stage)}</span></span>
      </div>`).join('') || '<div class="cw-note" style="padding:12px 8px">Нет событий под фильтр</div>';
    /* недельный график по отфильтрованным */
    const start = new Date('2026-09-01T00:00:00');
    const bucket = (d) => { const dt = new Date(d + 'T00:00:00'); return Math.max(0, Math.min(11, Math.floor((dt - start) / 86400000 / 7))); };
    const counts = Array(12).fill(0);
    filtered.forEach((e) => counts[bucket(e.date)]++);
    const lab = (i) => { const dt = new Date(start.getTime() + i * 7 * 86400000); return String(dt.getDate()).padStart(2, '0') + '.' + String(dt.getMonth() + 1).padStart(2, '0'); };
    const chart = C.barsV({ rows: counts.map((v, i) => ({ label: i % 2 === 0 ? lab(i) : '', value: v })), w: 320, h: 146, pad: { l: 30, r: 6, t: 16, b: 24 }, barWidth: 13, yFmt: (v) => F0(v), valFmt: (v) => F0(v), ticks: 3, valueLabels: false });
    /* по этапам (без учёта фильтра этапа) */
    const stageBase = base.filter((e) => type === 'Все' || catOf(e.text) === type);
    const maxSt = Math.max(1, ...H.stages.map((s) => stageBase.filter((e) => e.stage === s).length));
    const stageList = H.stages.slice().reverse().map((s) => {
      const n = stageBase.filter((e) => e.stage === s).length;
      return '<div class="cw-lrow click' + (stage === s ? ' sel' : '') + '" data-act="memStage" data-v="' + esc(s) + '"><span class="nm">' + esc(s) + '</span><span class="gap"></span><span class="vl"><b>' + n + '</b></span><div style="width:96px"><div class="cw-prog"><i class="accent" style="width:' + (n / maxSt * 100).toFixed(0) + '%"></i></div></div></div>';
    }).join('');
    const uniqCand = new Set(filtered.map((e) => e.candidate)).size;
    const refusals = filtered.filter((e) => catOf(e.text) === 'Отказ').length;
    const offersC = filtered.filter((e) => catOf(e.text) === 'Оффер').length;
    const types = ['Все', 'Отклик', 'Скрининг', 'Интервью', 'Финал', 'Оффер', 'Отказ'];
    return `
    <div class="cw" data-theme="${window.ST.theme}">
      ${W.rail(W.RAIL_HR, 'memory', 'ОР', 'hr')}
      <div class="cw-shell">
        ${W.top('HR · Найм · Память', 'hr')}
        <div class="cw-body">
          <main class="cw-main">
            <div class="cw-head">
              <div><h1>Память компании</h1><p>${H.feed.length} событий найма · ${H.feed[0].date.slice(8, 10)}.${H.feed[0].date.slice(5, 7)}–${H.feed[H.feed.length - 1].date.slice(8, 10)}.${H.feed[H.feed.length - 1].date.slice(5, 7)}.2026 · ${esc(st().period)}</p></div>
              <div class="cw-head-r">
                <span class="cw-chip" style="cursor:default">${ic('memory', 13)} Событий: <b>${H.feed.length}</b></span>
                <button class="cw-btn ghost sm" data-csv="hrFeed">${ic('download', 13)} Экспорт CSV</button>
                <button class="cw-btn primary sm" data-set="hr.sheet=ai">${ic('sparkle', 13)} Спросить ассистента</button>
              </div>
            </div>
            ${TABS('memory')}
            <div class="cw-filters">
              ${W.filter('Период', st().period, 'hr.period')}
              ${W.filter('Этап', stage === 'Все' ? 'Все' : stage, 'hr.memStage')}
              ${W.filter('Тип события', type, 'hr.memType')}
              <div class="sp"></div>
              <div class="cw-seg">${types.slice(0, 4).map((t) => '<button class="' + (type === t ? 'on' : '') + '" data-set="hr.memType=' + esc(t) + '">' + esc(t) + '</button>').join('')}</div>
            </div>
            <div class="cw-kpis k4">
              ${W.kpi('Событий', String(filtered.length), '', stage === 'Все' && type === 'Все' ? 'за период' : 'под фильтр')}
              ${W.kpi('Кандидатов', String(uniqCand), '', 'уникальных в событиях')}
              ${W.kpi('Отказов', String(refusals), '', 'отказ · не пройден', refusals ? 'warn' : 'ok')}
              ${W.kpi('Офферов', String(offersC), '', 'отправлен · принят · отказ', 'ok')}
            </div>
            <div class="cw-grid">
              <div class="s8 cw-col">
                ${W.w('Лента событий', `<div class="cw-table"><div class="cw-tr head" style="grid-template-columns:46px 108px minmax(0,1.25fr) minmax(0,1fr) 78px"><span>Дата</span><span>Кандидат</span><span>Событие</span><span>Вакансия</span><span>Этап</span></div>${rows}</div>`, { sub: `${first}–${last} из ${filtered.length} · стр. ${page}/${pages}`, f: `<span>Свежие сверху · клик по строке — карточка</span><div class="cw-pager"><button data-act="memPage" data-v="-1"${page <= 1 ? ' disabled' : ''}>‹</button><button data-act="memPage" data-v="1"${page >= pages ? ' disabled' : ''}>›</button></div>` })}
              </div>
              <div class="s4 cw-col">
                ${W.w('События по неделям', `<div class="cw-chartpad">${chart}</div>`, { sub: 'шт · 12 недель', f: '<span>Пик: ' + Math.max(...counts) + ' событий за неделю</span>' })}
                ${W.w('По этапам', `<div class="cw-list">${stageList}</div>`, { sub: `${stageBase.length} событий`, f: '<span>Клик по этапу — фильтр</span>' })}
              </div>
            </div>
          </main>
          ${W.sheetAI({
            domain: 'hr', screen: 'memory',
            chat: W.bubbleAI('В памяти <b>' + H.feed.length + ' событий</b> найма за 3 месяца: отклики, скрининги, интервью, финалы и офферы. Фильтры по периоду, этапу и типу события сужают ленту и график.', '<span>событий <b>' + H.feed.length + '</b></span><span>кандидатов <b>' + new Set(H.feed.map((e) => e.candidate)).size + '</b></span><span>отказов <b>' + H.feed.filter((e) => catOf(e.text) === 'Отказ').length + '</b></span>'),
            sugg: ['Что в памяти?', 'Где узкое место?', 'Какие вакансии под угрозой?']
          })}
        </div>
      </div>
    </div>`;
  }

  window.SCREENS.hr.ontology = ontology;
  window.SCREENS.hr.memory = memory;
})();
