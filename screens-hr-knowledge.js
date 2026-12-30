/* HR · Онтология и Память — слоистая онтология (TTL/SHACL/ABox) и семантико-эпизодическая память (cortex-work) */
(function () {
  const H = window.HR_DATA, O = window.HR_ONTO, M = window.HR_MEMORY, W = window.W, ic = window.ic, C = window.Charts, esc = W.esc;
  const st = () => window.ST.hr;
  const F0 = (v) => String(Math.round(v));
  const LAYER_COLORS = { base: '#8A93A3', org: '#5b9dff', cand: '#38c98f', funnel: '#22d3ee', interview: '#f2a93b', offer: '#e879f9', market: '#a78bfa', analytics: '#ef5350', asu: '#c4b5fd' };
  const layerById = (id) => O.layers.find((l) => l.id === id);
  const layerLabel = (id) => (layerById(id) || {}).label || id;
  const clsById = Object.fromEntries(O.classes.map((c) => [c.id, c]));
  const clsName = (id) => (clsById[id] || {}).name || id;
  const fmtN = (n) => Number(n).toLocaleString('ru-RU');
  const isSem = (kind) => kind !== 'событие';

  const TABS = (active) => W.tabs([
    { label: 'Обзор', nav: 'overview', on: active === 'overview' },
    { label: 'Воронка', nav: 'funnel', on: active === 'funnel' },
    { label: 'Кандидаты', c: H.candidates.length, nav: 'candidates', on: active === 'candidates' },
    { label: 'Вакансии', c: H.vacancies.length, nav: 'vacancies', on: active === 'vacancies' },
    { label: 'Интервью', c: H.interviews.length, nav: 'interviews', on: active === 'interviews' },
    { label: 'Онтология', nav: 'ontology', on: active === 'ontology' },
    { label: 'Память', nav: 'memory', on: active === 'memory' }
  ], 'hr', '<span class="dot"></span> обновлено 14:32');

  /* ================= ОНТОЛОГИЯ ================= */
  const LAYER_SHORT = { base: 'Стандарты', org: 'Организация', cand: 'Кандидаты', funnel: 'Воронка', interview: 'Интервью', offer: 'Оффер', market: 'Рынок', analytics: 'Метрики', asu: 'ИИ · АСУ' };
  function graphSvg() {
    const selId = st().ontoSel || '';
    const layerF = st().ontoLayer || 'all';
    const selClass = O.classes.find((c) => c.name === selId);
    const cols = O.layers.map((l) => ({ l, items: O.classes.filter((c) => c.layer === l.id) }));
    const maxRows = Math.max.apply(null, cols.map((c) => c.items.length));
    const colW = 82, rowH = 20, padX = 22, padY = 26;
    const W0 = padX * 2 + cols.length * colW;
    const H0 = padY + maxRows * rowH + 14;
    const pos = {};
    cols.forEach((col, ci) => {
      const x = padX + ci * colW;
      col.items.forEach((c, ri) => {
        pos[c.id] = [x + 6, padY + 6 + ri * rowH];
      });
    });
    const near = new Set();
    if (selClass) {
      O.relations.forEach((r0) => {
        if (r0.s === selClass.id) near.add(r0.t);
        if (r0.t === selClass.id) near.add(r0.s);
      });
    }
    let edges = '';
    O.relations.forEach((r0) => {
      const p1 = pos[r0.s], p2 = pos[r0.t]; if (!p1 || !p2) return;
      const touches = selClass && (r0.s === selClass.id || r0.t === selClass.id);
      const inLayer = layerF === 'all' || (clsById[r0.s] || {}).layer === layerF || (clsById[r0.t] || {}).layer === layerF;
      const op = touches ? 0.95 : (inLayer ? 0.26 : 0.05);
      const sw = touches ? 1.3 : 0.7;
      const mx = (p1[0] + p2[0]) / 2;
      const my = (p1[1] + p2[1]) / 2 - 10;
      edges += '<path d="M' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1) + ' Q' + mx.toFixed(1) + ' ' + my.toFixed(1) + ' ' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1) + '" fill="none" stroke="' + (touches ? 'var(--accent)' : 'var(--line2)') + '" stroke-width="' + sw + '" opacity="' + op + '"/>';
    });
    let heads = '';
    cols.forEach((col, ci) => {
      const x = padX + ci * colW + 2;
      heads += '<text x="' + x + '" y="12" font-size="7.6" font-weight="650" fill="' + (LAYER_COLORS[col.l.id] || '#8A93A3') + '" letter-spacing="0.02em">' + esc(LAYER_SHORT[col.l.id] || col.l.id) + '</text>';
      heads += '<line x1="' + (padX + ci * colW - 4) + '" y1="18" x2="' + (padX + ci * colW - 4) + '" y2="' + (H0 - 8) + '" stroke="var(--line)" stroke-width="0.6"/>';
    });
    let nodes = '';
    cols.forEach((col) => {
      col.items.forEach((c) => {
        const p = pos[c.id];
        const isSel = !!(selClass && c.id === selClass.id);
        const isNear = near.has(c.id);
        const dim = layerF !== 'all' && c.layer !== layerF && !isSel && !isNear;
        const color = LAYER_COLORS[c.layer] || '#8A93A3';
        const nm = c.name.length > 18 ? c.name.slice(0, 17) + '…' : c.name;
        nodes += '<g class="' + (isSel ? 'sel' : (isNear ? 'near' : '')) + '" data-act="ontoSel" data-v="' + esc(c.name) + '" data-id="' + c.id + '" style="cursor:pointer" opacity="' + (dim ? 0.2 : 1) + '">' +
          '<title>' + esc(c.name + ' · ' + c.kind + ' · ' + c.n) + '</title>' +
          '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + (isSel ? 4 : (isNear ? 3.2 : 2.8)) + '" fill="' + (isSel ? 'var(--accent)' : color) + '"/>' +
          '<text class="cw-glbl" x="' + (p[0] + 6).toFixed(1) + '" y="' + (p[1] + 2.6).toFixed(1) + '" font-size="7.6">' + esc(nm) + '</text></g>';
      });
    });
    return '<svg class="cw-onto" viewBox="0 0 ' + W0 + ' ' + H0 + '" role="img" aria-label="Граф классов онтологии по полосам">' + heads + edges + nodes + '</svg>';
  }

  function classesList() {
    const layerF = st().ontoLayer || 'all';
    const sel = st().ontoSel || '';
    const cols = O.layers.filter((l) => layerF === 'all' || l.id === layerF);
    return '<div class="cw-oclass">' + cols.map((l) => {
      const items = O.classes.filter((c) => c.layer === l.id);
      return '<div class="cw-olayer"><i style="background:' + (LAYER_COLORS[l.id] || '#8A93A3') + '"></i>' + esc(l.label) + '<em>' + items.length + '</em></div>' +
        items.map((c) => '<div class="cw-orow' + (c.name === sel ? ' on' : '') + '" data-act="ontoSel" data-v="' + esc(c.name) + '" data-id="' + c.id + '"><span class="nm">' + esc(c.name) + '</span><span class="v">' + esc(c.kind) + ' · ' + c.n + '</span></div>').join('');
    }).join('') + '</div>';
  }

  function relRows() {
    const selClass = O.classes.find((c) => c.name === st().ontoSel);
    if (st().ontoRel === 'Триплеты') {
      return O.triples.slice(0, 7).map((t) => '<div class="cw-lrow"><span class="nm">' + esc(t[0]) + '</span><span class="gap"></span><span class="vl">' + esc(t[1]) + ' →</span><span class="nm" style="font-weight:500">' + esc(t[2]) + '</span></div>').join('');
    }
    const list = selClass ? O.relations.filter((r0) => r0.s === selClass.id || r0.t === selClass.id) : O.relations.slice(0, 5);
    return list.slice(0, 5).map((r0) => '<div class="cw-lrow"><span class="nm">' + esc(clsName(r0.s)) + '</span><span class="gap"></span><span class="vl">' + esc(r0.rel) + ' →</span><span class="nm" style="font-weight:500">' + esc(clsName(r0.t)) + '</span><span class="vl" style="color:var(--dim)">' + esc(r0.card) + '</span></div>').join('') || '<div class="cw-note" style="padding:6px 0">Нет связей для выбранного класса</div>';
  }

  function chainView() {
    const steps = [
      ['Источники', '5 каналов', 'hh · сайт · реферал', 'source'],
      ['Отклик', '312', '100%', 'application'],
      ['Скрининг', '148', '47%', 'screening'],
      ['Интервью', '64', '43%', 'interview'],
      ['Финал', '27', '42%', 'decision'],
      ['Оффер', '11', '41%', 'offer'],
      ['Выход', '8', '73%', 'hire']
    ];
    const stepsHtml = steps.map((s, i) => '<div class="cw-step' + (i === 0 ? ' first' : '') + '"><span class="sl">' + s[0] + '</span><b>' + s[1] + '</b><span class="ss">' + s[2] + '</span><span class="sc">' + s[3] + '</span></div>').join('<span class="cw-arrow">→</span>');
    const layersHtml = O.layers.map((l) => {
      const items = O.classes.filter((c) => c.layer === l.id);
      return '<div class="cw-lrow click" data-set="hr.ontoLayer=' + l.id + '"><span class="nm"><i class="cdot" style="background:' + (LAYER_COLORS[l.id] || '#8A93A3') + '"></i>' + esc(l.label) + '</span><span class="gap"></span><span class="vl"><b>' + items.length + '</b> кл.</span><span class="sub" style="max-width:200px">' + esc(items.slice(0, 4).map((c) => c.name).join(', ')) + '</span></div>';
    }).join('');
    const shacl = [
      ['CandidateShape', 'name, stage ∈ 5, score 0–100, source, risk'],
      ['VacancyShape', 'title, dept, daysOpen ≥ 0, priority ∈ 3'],
      ['InterviewShape', 'candidate, date, status ∈ 3, score 0–100'],
      ['SourceShape', 'name, count ≥ 0, hired ≥ 0'],
      ['MemoryRecordShape', 'kind ∈ {семантическая, эпизодическая}, at, src']
    ].map((x) => '<div class="cw-lrow col"><div class="top"><span class="nm">' + x[0] + '</span><span class="gap"></span>' + '<span class="cw-badge ok">✓</span></div><div class="sub" style="white-space:normal">' + esc(x[1]) + '</div></div>').join('');
    const stdTiles = '<div class="cw-stdlist">' + O.standards.map((s) => '<div class="cw-stdrow" title="' + esc(s.what) + '"><b>' + esc(s.id) + '</b><span>' + esc(s.what) + '</span></div>').join('') + '</div>';
    return { stepsHtml, layersHtml, shacl, stdTiles };
  }

  function ontology() {
    const layerF = st().ontoLayer || 'all';
    const mode = st().ontoMode || 'Граф';
    const sel = st().ontoSel || '';
    const selClass = O.classes.find((c) => c.name === sel);
    const rel = st().ontoRel || 'Связи';
    const v = O.validation || {};
    const chain = chainView();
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
              ${W.filter('Полоса', layerF === 'all' ? 'Все ' + O.layers.length : layerLabel(layerF), 'hr.ontoLayer')}
              ${sel ? '<button class="cw-chip active" data-act="ontoClear">Класс: <b>' + esc(sel) + '</b> ' + ic('x', 12) + '</button>' : '<button class="cw-filter" data-act="ontoClear">' + ic('filter', 13) + ' Сбросить выбор</button>'}
              <div class="sp"></div>
              ${W.seg(['Граф', 'Цепочка'], mode, 'hr.ontoMode')}
            </div>
            <div class="cw-kpis k4">
              ${W.kpi('Классов', String(O.classes.length), '', 'TBox · ' + O.layers.length + ' полос · SHACL ✓')}
              ${W.kpi('Связей', String(O.relations.length), '', 'OWL ObjectProperty · кардинальность')}
              ${W.kpi('Экземпляров', fmtN(v.aboxTriples || 0), 'триплетов', 'ABox из демо-данных · pyshacl ✓')}
              ${W.kpi('Стандартов', String(O.standards.length), '', 'HR Open · ESCO · O*NET · ISO 30414')}
            </div>
            ${mode === 'Граф' ? `
            <div class="cw-grid">
              <div class="s7 cw-col">
                ${W.w('Граф классов по полосам', `<div class="cw-chartpad">${graphSvg()}</div>`, { sub: O.classes.length + ' классов · ' + O.relations.length + ' связей', f: `<span>${sel ? 'Выбран: ' + esc(sel) : 'Клик по классу — свойства, связи и записи памяти'}</span><a class="cw-link" data-set="hr.ontoMode=Цепочка">Цепочка найма →</a>` })}
                ${W.w(rel, `<div class="cw-list cw-rellist">${relRows()}</div>`, { h: W.seg(['Связи', 'Триплеты'], rel, 'hr.ontoRel'), sub: rel === 'Связи' ? (sel ? 'связи: ' + esc(sel) : 'первые 5 из ' + O.relations.length) : O.triples.length + ' примеров', f: rel === 'Связи' && !sel ? '<span>Клик по классу — все его связи</span>' : '' })}
              </div>
              <div class="s5 cw-col">
                ${W.w('Классы', classesList(), { sub: layerF === 'all' ? O.classes.length + ' классов' : layerLabel(layerF), f: '<span>Группировка по полосам · клик — карточка класса</span>' })}
                ${W.w('Стандарты и проверка', `<div class="cw-valrow"><span class="cw-badge ok">SHACL TBox+ABox ✓</span><span class="cw-badge ok">negative test ✓</span><span class="vl">${esc((O.source || '').split(' · ')[0])}</span></div>${chain.stdTiles}`, { sub: '8 стандартов' })}
              </div>
            </div>` : `
            <div class="cw-grid">
              <div class="s7 cw-col">
                ${W.w('Цепочка найма: от источника до выхода', `<div class="cw-chain">${chain.stepsHtml}</div>`, { sub: '312 откликов → 11 офферов → 8 выходов', f: '<span>Конверсия отклик → оффер 3,5% · узкое место скрининг → интервью 43%</span><a class="cw-link" data-set="hr.ontoMode=Граф">К графу →</a>' })}
                ${W.w('Классы по полосам', `<div class="cw-list">${chain.layersHtml}</div>`, { sub: O.layers.length + ' полос · ' + O.classes.length + ' классов', f: '<span>Клик по полосе — фильтр графа</span>' })}
              </div>
              <div class="s5 cw-col">
                ${W.w('SHACL-контракты ядра', `<div class="cw-list">${chain.shacl}</div>`, { sub: '5 форм · pyshacl OK', f: '<span>ABox: ' + fmtN(v.aboxTriples || 0) + ' триплетов · TBox: ' + fmtN(v.tboxTriples || 0) + '</span>' })}
                ${W.w('Стандарты', `${chain.stdTiles}`, { sub: '8 стандартов' })}
              </div>
            </div>`}
          </main>
          ${W.sheetAI({
            domain: 'hr', screen: 'ontology',
            chat: W.bubbleAI('Онтология найма: <b>' + O.classes.length + ' классов</b> в ' + O.layers.length + ' полосах, ' + O.relations.length + ' связей. TBox + SHACL + ABox (' + fmtN(v.aboxTriples || 0) + ' триплетов) проходят проверку pyshacl.', '<span>классов <b>' + O.classes.length + '</b></span><span>связей <b>' + O.relations.length + '</b></span><span>ABox <b>' + fmtN(v.aboxTriples || 0) + '</b></span>'),
            sugg: ['Что такое онтология?', 'Где узкое место?', 'Какие вакансии под угрозой?']
          })}
        </div>
      </div>
    </div>`;
  }

  /* ================= ПАМЯТЬ ================= */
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
  function stageBaseList(type, r) {
    return H.feed.filter((e) => e.date >= r[0] && e.date <= r[1] && (type === 'Все' || catOf(e.text) === type));
  }

  function memoryList() {
    const stage = st().memStage, type = st().memType || 'Все';
    const r = periodRange();
    const base = stageBaseList(type, r);
    const filtered = base.filter((e) => stage === 'Все' || e.stage === stage);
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
    const start = new Date('2026-09-01T00:00:00');
    const bucket = (d) => { const dt = new Date(d + 'T00:00:00'); return Math.max(0, Math.min(11, Math.floor((dt - start) / 86400000 / 7))); };
    const counts = Array(12).fill(0);
    filtered.forEach((e) => counts[bucket(e.date)]++);
    const lab = (i) => { const dt = new Date(start.getTime() + i * 7 * 86400000); return String(dt.getDate()).padStart(2, '0') + '.' + String(dt.getMonth() + 1).padStart(2, '0'); };
    const chart = C.barsV({ rows: counts.map((v, i) => ({ label: i % 2 === 0 ? lab(i) : '', value: v })), w: 320, h: 146, pad: { l: 30, r: 6, t: 16, b: 24 }, barWidth: 13, yFmt: (v) => F0(v), valFmt: (v) => F0(v), ticks: 3, valueLabels: false });
    const maxSt = Math.max(1, ...H.stages.map((s) => base.filter((e) => e.stage === s).length));
    const stageList = H.stages.slice().reverse().map((s) => {
      const n = base.filter((e) => e.stage === s).length;
      return '<div class="cw-lrow click' + (stage === s ? ' sel' : '') + '" data-act="memStage" data-v="' + esc(s) + '"><span class="nm">' + esc(s) + '</span><span class="gap"></span><span class="vl"><b>' + n + '</b></span><div style="width:96px"><div class="cw-prog"><i class="accent" style="width:' + (n / maxSt * 100).toFixed(0) + '%"></i></div></div></div>';
    }).join('');
    const uniqCand = new Set(filtered.map((e) => e.candidate)).size;
    const refusals = filtered.filter((e) => catOf(e.text) === 'Отказ').length;
    const offersC = filtered.filter((e) => catOf(e.text) === 'Оффер').length;
    return { rows, chart, stageList, filtered, page, pages, first, last, uniqCand, refusals, offersC, base, stage, type, peak: Math.max.apply(null, counts) };
  }

  function memoryTreeView() {
    const sel = st().memNode ? M.nodes.find((n) => n.id === st().memNode) : null;
    const topic = st().memTopic || 'all';
    const topicsHtml = M.topics.map((t) => '<div class="cw-lrow click' + (topic === t.id ? ' sel' : '') + '" data-act="memTopic" data-v="' + t.id + '"><span class="nm"><i class="cdot" style="background:' + t.color + '"></i>' + esc(t.label) + '</span><span class="gap"></span><span class="vl"><b>' + t.count + '</b></span></div>').join('');
    const t0 = sel ? M.topics.find((t) => t.id === sel.topic) : null;
    const body = sel
      ? '<div class="cw-memcard"><div class="cw-memhead"><span class="cw-badge ' + (isSem(sel.kind) ? 'warn' : '') + '">' + esc(sel.kind) + '</span><span class="cw-mbadge" style="color:' + (t0 ? t0.color : 'var(--muted)') + '">' + esc(t0 ? t0.label : sel.topic) + '</span></div><b class="cw-mtitle">' + esc(sel.label) + '</b><div class="cw-mnote">' + esc(sel.note) + '</div><div class="cw-fields"><div><span>Дата</span><b>' + esc(sel.at) + '</b></div><div><span>Источник</span><b>' + esc(sel.src) + '</b></div></div>' + ((sel.links || []).length ? '<div class="cw-note">Классы онтологии: ' + esc(sel.links.map(clsName).join(', ')) + '</div>' : '') + '<div class="acts"><button class="cw-btn sm" data-modal="memRecord" data-id="' + esc(sel.id) + '">Карточка</button><button class="cw-btn sm" data-set="hr.memView=Лента">В ленте</button></div></div>'
      : '<div class="cw-note" style="padding:6px 0">Кликните узел на дереве или тему слева — покажем запись памяти: тип, дату, источник, провенанс и связи с классами онтологии.</div>';
    return { topicsHtml, body };
  }

  function memory() {
    const view = st().memView || 'Лента';
    const v = M.meta.counts, k = M.meta.kinds;
    const head = `
      <div class="cw-head">
        <div><h1>Память компании</h1><p>${fmtN(v.total)} записей: ${v.semantic} семантических · ${fmtN(v.episodic)} эпизодических · ${v.topics} тем · ${M.meta.start.slice(8, 10)}.${M.meta.start.slice(5, 7)}–${M.meta.end.slice(8, 10)}.${M.meta.end.slice(5, 7)}.2026</p></div>
        <div class="cw-head-r">
          <span class="cw-chip" style="cursor:default">${ic('memory', 13)} Записей: <b>${fmtN(v.total)}</b></span>
          <button class="cw-btn ghost sm" data-csv="hrFeed">${ic('download', 13)} Экспорт CSV</button>
          <button class="cw-btn primary sm" data-set="hr.sheet=ai">${ic('sparkle', 13)} Спросить ассистента</button>
        </div>
      </div>`;
    let filters = '', kpis = '', grid = '';
    if (view === 'Лента') {
      const L = memoryList();
      filters = `
        <div class="cw-filters">
          ${W.filter('Период', st().period, 'hr.period')}
          ${W.filter('Этап', L.stage === 'Все' ? 'Все' : L.stage, 'hr.memStage')}
          ${W.filter('Тип события', L.type, 'hr.memType')}
          <div class="sp"></div>
          ${W.seg(['Лента', 'Дерево'], view, 'hr.memView')}
        </div>`;
      kpis = `<div class="cw-kpis k4">
        ${W.kpi('Событий', String(L.filtered.length), '', L.stage === 'Все' && L.type === 'Все' ? 'эпизоды за период' : 'под фильтр')}
        ${W.kpi('Кандидатов', String(L.uniqCand), '', 'уникальных в событиях')}
        ${W.kpi('Отказов', String(L.refusals), '', 'отказ · не пройден', L.refusals ? 'warn' : 'ok')}
        ${W.kpi('Офферов', String(L.offersC), '', 'отправлен · принят · отказ', 'ok')}
      </div>`;
      grid = `<div class="cw-grid">
        <div class="s8 cw-col">
          ${W.w('Лента событий', `<div class="cw-table"><div class="cw-tr head" style="grid-template-columns:46px 108px minmax(0,1.25fr) minmax(0,1fr) 78px"><span>Дата</span><span>Кандидат</span><span>Событие</span><span>Вакансия</span><span>Этап</span></div>${L.rows}</div>`, { sub: `${L.first}–${L.last} из ${L.filtered.length} · стр. ${L.page}/${L.pages}`, f: `<span>Свежие сверху · клик по строке — карточка</span><div class="cw-pager"><button data-act="memPage" data-v="-1"${L.page <= 1 ? ' disabled' : ''}>‹</button><button data-act="memPage" data-v="1"${L.page >= L.pages ? ' disabled' : ''}>›</button></div>` })}
        </div>
        <div class="s4 cw-col">
          ${W.w('События по неделям', `<div class="cw-chartpad">${L.chart}</div>`, { sub: 'шт · 12 недель', f: '<span>Пик: ' + L.peak + ' событий за неделю</span>' })}
          ${W.w('По этапам', `<div class="cw-list">${L.stageList}</div>`, { sub: `${L.base.length} событий`, f: '<span>Клик по этапу — фильтр</span>' })}
        </div>
      </div>`;
    } else {
      const T = memoryTreeView();
      filters = `
        <div class="cw-filters">
          ${W.seg(['Лента', 'Дерево'], view, 'hr.memView')}
          <div class="cw-seg">${['Все', 'Семантика', 'Эпизоды'].map((s) => '<button class="' + ((st().memScope || 'Все') === s ? 'on' : '') + '" data-set="hr.memScope=' + s + '">' + s + '</button>').join('')}</div>
          ${W.filter('Тема', (st().memTopic || 'all') === 'all' ? 'Все ' + v.topics : ((M.topics.find((t) => t.id === st().memTopic) || {}).label || ''), 'hr.memTopic')}
          <div class="sp"></div>
          <span class="cw-note" style="align-self:center">Клик по узлу — запись · темы справа</span>
        </div>`;
      kpis = `<div class="cw-kpis k4">
        ${W.kpi('Записей', fmtN(v.total), '', 'семантика + эпизоды')}
        ${W.kpi('Семантических', String(v.semantic), '', 'сущности, факты, правила, решения')}
        ${W.kpi('Эпизодических', fmtN(v.episodic), '', 'события журнала найма')}
        ${W.kpi('Тем', String(v.topics), '', 'ветвей дерева памяти')}
      </div>`;
      grid = `<div class="cw-grid">
        <div class="s8 cw-col">
          ${W.w('Дерево памяти', `<canvas id="memTree" class="cw-memcanvas"></canvas>`, { sub: '2D · темы → записи', f: '<span>Корень — компания, ветви — темы, точки — записи; цвет = тема, размер = тип записи</span>' })}
        </div>
        <div class="s4 cw-col">
          ${W.w('Темы памяти', `<div class="cw-list">${T.topicsHtml}</div>`, { sub: v.topics + ' тем · клик — фильтр', f: '<span>Ветви: ' + M.topics.map((t) => t.label).slice(0, 4).join(' · ') + '…</span>' })}
          ${W.w('Запись', T.body, { sub: 'выбрано' })}
        </div>
      </div>`;
    }
    return `
    <div class="cw" data-theme="${window.ST.theme}">
      ${W.rail(W.RAIL_HR, 'memory', 'ОР', 'hr')}
      <div class="cw-shell">
        ${W.top('HR · Найм · Память', 'hr')}
        <div class="cw-body">
          <main class="cw-main">
            ${head}
            ${TABS('memory')}
            ${filters}
            ${kpis}
            ${grid}
          </main>
          ${W.sheetAI({
            domain: 'hr', screen: 'memory',
            chat: W.bubbleAI('В памяти <b>' + fmtN(v.total) + ' записей</b>: ' + v.semantic + ' семантических (сущности, факты, правила, решения — ' + k['сущность'] + '/' + k['факт'] + '/' + k['правило'] + '/' + k['решение'] + ') и ' + fmtN(v.episodic) + ' эпизодических событий. 10 тем, провенанс у каждой записи.', '<span>всего <b>' + fmtN(v.total) + '</b></span><span>семантика <b>' + v.semantic + '</b></span><span>эпизоды <b>' + fmtN(v.episodic) + '</b></span>'),
            sugg: ['Что в памяти?', 'Где узкое место?', 'Какие вакансии под угрозой?']
          })}
        </div>
      </div>
    </div>`;
  }

  /* ---------- canvas: дерево памяти ---------- */
  function drawMemoryTree() {
    const cv = document.getElementById('memTree'); if (!cv) return;
    const cw = cv.clientWidth || 640, ch = cv.clientHeight || 500;
    const dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
    const ctx = cv.getContext('2d'); if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cwEl = document.querySelector('.cw');
    const cs = cwEl ? getComputedStyle(cwEl) : null;
    const col = (n, d) => { const x = cs ? cs.getPropertyValue(n).trim() : ''; return x || d; };
    const ink = col('--ink', '#17171C'), line = col('--line2', '#DCDCE2'), accent = col('--accent', '#FF5A1F'), muted = col('--muted', '#6C6C78'), surface = col('--surface', '#FFFFFF');
    ctx.clearRect(0, 0, cw, ch);
    const scope = st().memScope || 'Все', topicF = st().memTopic || 'all';
    const sel = st().memNode;
    const all = M.nodes;
    const pool = all.filter((n) => {
      if (n.id === 'root') return true;
      if (n.id.indexOf('tp:') === 0) return topicF === 'all' || n.topic === topicF;
      if (topicF !== 'all' && n.topic !== topicF) return false;
      if (scope === 'Семантика') return isSem(n.kind);
      if (scope === 'Эпизоды') return n.kind === 'событие';
      return true;
    });
    const poolIds = new Set(pool.map((n) => n.id));
    const topics = M.topics.filter((t) => topicF === 'all' || t.id === topicF);
    const cx = cw / 2, cy = ch / 2;
    const minD = Math.min(cw, ch);
    const R1 = minD * 0.16, R2 = minD * 0.46;
    const pos = new Map();
    pos.set('root', { x: cx, y: cy });
    const hub = {};
    topics.forEach((t, i) => {
      const a = -Math.PI / 2 + i * 2 * Math.PI / Math.max(1, topics.length);
      hub[t.id] = { x: cx + Math.cos(a) * R1, y: cy + Math.sin(a) * R1, a };
      if (poolIds.has('tp:' + t.id)) pos.set('tp:' + t.id, { x: hub[t.id].x, y: hub[t.id].y });
    });
    const byTopic = {};
    pool.forEach((n) => { if (n.id === 'root' || n.id.indexOf('tp:') === 0) return; (byTopic[n.topic] = byTopic[n.topic] || []).push(n); });
    const span = topics.length <= 1 ? Math.PI * 1.55 : (Math.PI * 2 / topics.length) * 0.84;
    Object.keys(byTopic).forEach((tid) => {
      const arr = byTopic[tid];
      const h = hub[tid] || { a: 0, x: cx, y: cy };
      arr.forEach((n, i) => {
        const fr = arr.length === 1 ? 0.5 : i / (arr.length - 1);
        const jitter = ((n.id.charCodeAt(n.id.length - 1) % 9) - 4) * 0.004;
        const ang = h.a + span * (fr - 0.5) + jitter;
        const sem = isSem(n.kind);
        const rad = sem ? (R1 + 20 + (i % 5) * 8) : (R1 + 26 + fr * (R2 - R1 - 28) + ((i % 3) * 5));
        pos.set(n.id, { x: cx + Math.cos(ang) * rad, y: cy + Math.sin(ang) * rad });
      });
    });
    /* рёбра */
    ctx.lineWidth = 0.7;
    pool.forEach((n) => {
      if (n.id === 'root') return;
      const p = pos.get(n.id); if (!p) return;
      let pp = null;
      if (n.id.indexOf('tp:') === 0) pp = pos.get('root');
      else if (n.parent && pos.has(n.parent)) pp = pos.get(n.parent);
      else if (hub[n.topic]) pp = { x: hub[n.topic].x, y: hub[n.topic].y };
      if (!pp) return;
      const touches = sel && (n.id === sel);
      ctx.strokeStyle = touches ? accent : line;
      ctx.globalAlpha = touches ? 0.75 : (isSem(n.kind) ? 0.38 : 0.12);
      ctx.beginPath(); ctx.moveTo(pp.x, pp.y); ctx.lineTo(p.x, p.y); ctx.stroke();
    });
    ctx.globalAlpha = 1;
    /* узлы */
    const colorOf = Object.fromEntries(M.topics.map((t) => [t.id, t.color]));
    pool.forEach((n) => {
      const p = pos.get(n.id); if (!p) return;
      const isRoot = n.id === 'root';
      const isHub = n.id.indexOf('tp:') === 0;
      const r = isRoot ? 6 : isHub ? 4.2 : (n.kind === 'событие' ? 2 : 3);
      const c = isRoot ? ink : (colorOf[n.topic] || '#8A93A3');
      if (n.id === sel) {
        ctx.beginPath(); ctx.arc(p.x, p.y, r + 4.5, 0, Math.PI * 2); ctx.strokeStyle = accent; ctx.lineWidth = 1.8; ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fillStyle = c; ctx.globalAlpha = 0.92; ctx.fill(); ctx.globalAlpha = 1;
    });
    /* подписи: хабы, root, выбранный */
    ctx.textBaseline = 'middle';
    ctx.font = '600 10px Onest, system-ui, sans-serif';
    topics.forEach((t) => {
      const h = hub[t.id]; if (!h || !poolIds.has('tp:' + t.id)) return;
      ctx.fillStyle = muted;
      ctx.textAlign = h.x < cx - 20 ? 'right' : (h.x > cx + 20 ? 'left' : 'center');
      const dy = h.y < cy - 30 ? -10 : 12;
      ctx.fillText(t.label, h.x, h.y + dy);
    });
    ctx.textAlign = 'center';
    ctx.fillStyle = ink;
    ctx.font = '650 11px Onest, system-ui, sans-serif';
    ctx.fillText('Компания · Найм', cx, cy + 16);
    if (sel) {
      const n = all.find((x) => x.id === sel);
      const p = pos.get(sel);
      if (n && p) {
        const txt = n.label.length > 40 ? n.label.slice(0, 39) + '…' : n.label;
        ctx.font = '600 10.5px Onest, system-ui, sans-serif';
        const tw = ctx.measureText(txt).width;
        const bx = Math.min(Math.max(8, p.x - tw / 2 - 8), cw - tw - 24);
        const by = p.y < cy ? Math.max(8, p.y - 34) : Math.min(ch - 26, p.y + 14);
        ctx.fillStyle = surface; ctx.strokeStyle = accent; ctx.lineWidth = 1;
        ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(bx, by, tw + 16, 20, 6); else ctx.rect(bx, by, tw + 16, 20);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = ink; ctx.textAlign = 'left';
        ctx.fillText(txt, bx + 8, by + 10.5);
        ctx.textAlign = 'center';
      }
    }
    const pts = [];
    pool.forEach((n) => { const p = pos.get(n.id); if (p) pts.push({ id: n.id, x: p.x, y: p.y }); });
    cv.__pts = pts;
    if (!cv.__bound) {
      cv.__bound = true;
      cv.addEventListener('click', (ev) => {
        const r0 = cv.getBoundingClientRect();
        const x = ev.clientX - r0.left, y = ev.clientY - r0.top;
        let best = null, bd = 144;
        (cv.__pts || []).forEach((p) => { const d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y); if (d < bd) { bd = d; best = p.id; } });
        if (best) { window.ST.hr.memNode = best; if (window.APP_RERENDER) window.APP_RERENDER(); }
      });
    }
  }
  window.AFTER_RENDER_CB = function () {
    if (window.ST.d === 'hr' && window.ST.s === 'memory' && window.ST.hr.memView === 'Дерево') drawMemoryTree();
  };

  window.SCREENS.hr.ontology = ontology;
  window.SCREENS.hr.memory = memory;
})();
