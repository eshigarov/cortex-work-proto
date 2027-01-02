/* HR · Процессы: process mining по журналу событий (карта процесса, узкие места, варианты) */
(function () {
  const P = window.HR_PROCESS, W = window.W, ic = window.ic, esc = W.esc;
  const st = () => window.ST.hr;
  const fmtN = (n) => Number(n).toLocaleString('ru-RU');
  const A = Object.fromEntries(P.activities.map((a) => [a.id, a]));

  const POS = {
    A01: [20, 24], A02: [215, 24], A03: [410, 24], A04: [605, 24],
    A05: [605, 164], A06: [410, 164], A07: [215, 164], A08: [20, 164],
    A09: [20, 304], A10: [215, 304], A11: [410, 304], A12: [605, 304],
    A13: [605, 444], A14: [410, 444]
  };
  const NW = 130, NH = 60, MAPW = 755, MAPH = 560;
  const REWORK = new Set(['A06>A05', 'A07>A07', 'A10>A09', 'A06>A05', 'A09>A09']);
  const SEQ = ['A01', 'A02', 'A03', 'A04', 'A05', 'A06', 'A07', 'A08', 'A09', 'A10', 'A11', 'A12', 'A13', 'A14'];
  const nextAct = (a) => SEQ[SEQ.indexOf(a) + 1] || '';
  const CNT = (() => { const m = {}; P.events.forEach((e) => { m[e.a] = (m[e.a] || 0) + 1; }); return m; })();

  function severity(b) {
    if (!b) return '';
    if (b.slaViolShare >= 70 || b.avgWaitD >= 5) return 'alarm';
    if (b.slaViolShare >= 40 || b.avgWaitD >= 2) return 'warn';
    return 'ok';
  }

  function processMap() {
    const bn = Object.fromEntries(P.bottlenecks.map((b) => [b.activity, b]));
    const cnt = Object.fromEntries(P.transitions.map((t) => [t.from + '>' + t.to, t.count]));
    const maxCnt = Math.max.apply(null, P.transitions.map((t) => t.count).concat([1]));
    let edges = '';
    P.transitions.forEach((t) => {
      if (t.from === t.to) return;
      const p1 = POS[t.from], p2 = POS[t.to];
      if (!p1 || !p2) return;
      const x1 = p1[0] + NW / 2, y1 = p1[1] + NH / 2, x2 = p2[0] + NW / 2, y2 = p2[1] + NH / 2;
      const key = t.from + '>' + t.to;
      const reworkEdge = REWORK.has(key);
      const wrap = t.to === nextAct(t.from);
      const sw = Math.max(1, Math.round(t.count / maxCnt * 7));
      const col = reworkEdge ? 'var(--accent)' : 'var(--line2)';
      const dash = reworkEdge ? ' stroke-dasharray="5 4"' : '';
      if (reworkEdge) {
        const my = Math.min(y1, y2) - 46;
        edges += '<path d="M ' + x1 + ' ' + (y1 - NH / 2) + ' C ' + x1 + ' ' + my + ', ' + x2 + ' ' + my + ', ' + (x2 + 6) + ' ' + (y2 - NH / 2) + '" fill="none" stroke="' + col + '" stroke-width="' + sw + '"' + dash + ' marker-end="url(#pa)"/>';
      } else if (wrap) {
        const my = (y1 + y2) / 2;
        edges += '<path d="M ' + (x1 + NW / 2) + ' ' + y1 + ' C ' + (x1 + NW / 2) + ' ' + my + ', ' + (x2 - NW / 2 - 10) + ' ' + my + ', ' + x2 + ' ' + y2 + '" fill="none" stroke="' + col + '" stroke-width="' + sw + '"' + dash + ' marker-end="url(#pa)"/>';
      } else {
        edges += '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + col + '" stroke-width="' + sw + '"' + dash + ' marker-end="url(#pa)"/>';
      }
      edges += '<text x="' + ((x1 + x2) / 2) + '" y="' + ((y1 + y2) / 2 - 5) + '" text-anchor="middle" font-size="10" fill="var(--muted)">' + t.count + '</text>';
    });
    const nodes = P.activities.map((a) => {
      const p = POS[a.id]; if (!p) return '';
      const b = bn[a.id];
      const sev = severity(b);
      const selAct = st().procAct === a.id;
      const wait = b ? b.avgWaitD.toFixed(1) + ' дн' : '—';
      return '<div class="cw-pnode ' + sev + (selAct ? ' sel' : '') + '" data-set="hr.procAct=' + a.id + '" style="left:' + p[0] + 'px;top:' + p[1] + 'px">' +
        '<span class="pn-t">' + esc(a.short) + '</span>' +
        '<b class="pn-n">' + fmtN(CNT[a.id] || 0) + '</b>' +
        '<span class="pn-w">' + wait + '</span>' +
      '</div>';
    }).join('');
    return '<div class="cw-pmap" style="width:' + MAPW + 'px;height:' + MAPH + 'px">' +
      '<svg class="cw-pedges" width="' + MAPW + '" height="' + MAPH + '" viewBox="0 0 ' + MAPW + ' ' + MAPH + '">' +
      '<defs><marker id="pa" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--line2)"/></marker></defs>' +
      edges + '</svg>' + nodes + '</div>';
  }

  function actCard() {
    const id = st().procAct || 'A05';
    const a = A[id];
    const b = P.bottlenecks.find((x) => x.activity === id);
    const evs = P.events.filter((e) => e.a === id);
    const rework = evs.filter((e) => e.rework).length;
    const res = Array.from(new Set(evs.map((e) => e.res))).slice(0, 5);
    return '<div class="cw-memcard">' +
      '<div class="cw-memhead"><span class="cw-badge' + (b && b.slaViolShare >= 70 ? ' alarm' : b ? ' warn' : '') + '">операция ' + esc(id) + '</span><span class="cw-mbadge">' + esc(a.stage) + '</span></div>' +
      '<b class="cw-mtitle">' + esc(a.label) + '</b>' +
      '<div class="cw-fields">' +
        '<div><span>Кейсов прошло</span><b>' + fmtN(evs.length) + '</b></div>' +
        '<div><span>Среднее ожидание</span><b>' + (b ? b.avgWaitD.toFixed(1) + ' дн' : '—') + '</b></div>' +
        '<div><span>SLA</span><b>' + (a.slaH ? a.slaH + ' ч' : '—') + '</b></div>' +
        '<div><span>Нарушений SLA</span><b>' + (b ? Math.round(b.slaViolShare) + '%' : '—') + '</b></div>' +
        '<div><span>Очередь (кейсов)</span><b>' + (b ? b.queue : '—') + '</b></div>' +
        '<div><span>Возвратов</span><b>' + rework + '</b></div>' +
        '<div><span>Исполнитель</span><b>' + esc(a.role) + '</b></div>' +
        '<div><span>Система</span><b>' + esc(a.system) + '</b></div>' +
        '<div><span>Тип</span><b>' + esc(a.kind) + '</b></div>' +
      '</div>' +
      (res.length ? '<div class="cw-note">Ресурсы: ' + esc(res.join(', ')) + '</div>' : '') +
      (b ? '<div class="cw-root"><span>Узкое место · причина</span><b>' + esc(b.cause) + '</b></div>' +
           '<div class="cw-note">Мероприятие: ' + esc(b.action) + '. Потеряно ' + Math.round(b.excessDays) + ' кейсо-дней сверх SLA.</div>' : '') +
      '<div class="acts"><button class="cw-btn sm" data-nav="hr/memory">Вывод в памяти</button><button class="cw-btn sm" data-nav="hr/process">К карте</button></div>' +
    '</div>';
  }

  function bottlenecksTable() {
    const rows = P.bottlenecks.map((b) => {
      const a = A[b.activity];
      const sev = severity(b);
      return '<div class="cw-tr click' + (st().procAct === b.activity ? ' sel' : '') + '" data-set="hr.procAct=' + b.activity + '" style="grid-template-columns:30px minmax(0,1.3fr) 80px 76px 84px 90px">' +
        '<span class="r">' + b.rank + '</span>' +
        '<span class="nm">' + esc(a.label) + ' <span class="cw-badge ' + sev + '">' + esc(a.stage) + '</span></span>' +
        '<span class="r">' + b.avgWaitD.toFixed(1) + ' дн</span>' +
        '<span class="r">' + Math.round(b.slaViolShare) + '%</span>' +
        '<span class="r">' + Math.round(b.excessDays) + ' дн</span>' +
        '<span class="r">' + fmtN(b.count) + '</span>' +
      '</div>';
    }).join('');
    return '<div class="cw-table"><div class="cw-tr head" style="grid-template-columns:30px minmax(0,1.3fr) 80px 76px 84px 90px"><span>#</span><span>Операция</span><span>Ожидание</span><span>SLA</span><span>Сверх SLA</span><span>Кейсов</span></div>' + rows + '</div>';
  }

  function variantsTable() {
    return '<div class="cw-table">' + P.variants.map((v) =>
      '<div class="cw-tr" style="grid-template-columns:minmax(0,1fr) 70px 70px">' +
        '<span class="nm" style="white-space:normal">' + v.trace.map((x) => '<span class="cw-vstep">' + esc((A[x] || {}).short || x) + '</span>').join(' → ') + '</span>' +
        '<span class="r">' + fmtN(v.count) + '</span>' +
        '<span class="r">' + v.share + '%</span>' +
      '</div>').join('') +
    '</div>';
  }

  function processes() {
    const k = P.kpis;
    const view = st().procView || 'Карта';
    const head = '<div class="cw-head">' +
      '<div><h1>Процессы · найм</h1><p>' + P.meta.process.label + ' · журнал событий: ' + fmtN(k.cases) + ' кейсов · ' + fmtN(k.events) + ' событий · ' + P.meta.period.start.slice(8, 10) + '.' + P.meta.period.start.slice(5, 7) + '–' + P.meta.period.end.slice(8, 10) + '.' + P.meta.period.end.slice(5, 7) + '.2026</p></div>' +
      '<div class="cw-head-r">' +
        '<span class="cw-chip" style="cursor:default">' + ic('flow', 13) + ' Операций: <b>' + k.activities + '</b></span>' +
        '<button class="cw-btn ghost sm" data-nav="hr/ontology">' + ic('ontology', 13) + ' Онтология</button>' +
        '<button class="cw-btn ghost sm" data-csv="hrProcess">' + ic('download', 13) + ' CSV узких мест</button>' +
        '<button class="cw-btn primary sm" data-nav="hr/memory">' + ic('memory', 13) + ' Выводы</button>' +
      '</div></div>';
    const filters = '<div class="cw-filters">' +
      W.seg(['Карта', 'Узкие места', 'Варианты'], view, 'hr.procView') +
      '<div class="sp"></div>' +
      '<span class="cw-note" style="align-self:center">Журнал событий: кандидат × вакансия · операции процесса и переходы</span>' +
    '</div>';
    const kpis = '<div class="cw-kpis k6">' +
      W.kpi('Кейсов', fmtN(k.cases), '', 'откликов в процессе') +
      W.kpi('Событий', fmtN(k.events), '', 'журнал событий · 14 операций') +
      W.kpi('Lead time', k.avgLeadD + ' дн', '', 'медиана ' + k.medianLeadD + ' дн · найм') +
      W.kpi('Ожидание', k.waitShare + '%', '', 'остальное — полезное время', 'warn') +
      W.kpi('Возвраты', String(k.rework), '', k.reworkShare + '% событий · переделки', 'warn') +
      W.kpi('Нарушений SLA', k.slaViol + '%', '', 'операций с ожиданием > SLA', 'alarm') +
    '</div>';
    let grid = '';
    if (view === 'Карта') {
      grid = '<div class="cw-grid">' +
        '<div class="s8 cw-col">' +
          W.w('Карта процесса', '<div style="overflow:auto">' + processMap() + '</div>', { sub: 'операции · переходы · среднее ожидание', f: '<span>Клик по операции — карточка справа · оранжевым — нарушение SLA</span>' }) +
        '</div>' +
        '<div class="s4 cw-col">' +
          W.w('Операция', actCard(), { sub: 'выбрано' }) +
          W.w('Узкие места · топ-5', '<div class="cw-list">' + P.bottlenecks.slice(0, 5).map((b) => '<div class="cw-lrow click' + (st().procAct === b.activity ? ' sel' : '') + '" data-set="hr.procAct=' + b.activity + '"><span class="nm">' + b.rank + '. ' + esc((A[b.activity] || {}).short || b.activity) + '</span><span class="gap"></span><span class="vl"><b>' + b.avgWaitD.toFixed(1) + ' дн</b></span></div>').join('') + '</div>', { sub: 'ожидание · сверх SLA' }) +
        '</div>' +
      '</div>';
    } else if (view === 'Узкие места') {
      grid = '<div class="cw-grid">' +
        '<div class="s8 cw-col">' +
          W.w('Узкие места процесса', bottlenecksTable(), { sub: 'сортировка: влияние на срок', f: '<span>Клик по строке — карточка операции</span>' }) +
        '</div>' +
        '<div class="s4 cw-col">' + W.w('Операция', actCard(), { sub: 'выбрано' }) + '</div>' +
      '</div>';
    } else {
      grid = '<div class="cw-grid">' +
        '<div class="s8 cw-col">' +
          W.w('Варианты маршрута', variantsTable(), { sub: P.variants.length + ' маршрутов · топ-8', f: '<span>Длинные маршруты — возвраты и повторные интервью</span>' }) +
        '</div>' +
        '<div class="s4 cw-col">' + W.w('Операция', actCard(), { sub: 'выбрано' }) + '</div>' +
      '</div>';
    }
    return '<div class="cw" data-theme="' + window.ST.theme + '">' +
      W.rail(W.RAIL_HR, 'process', 'ОР', 'hr') +
      '<div class="cw-shell">' +
        W.top('HR · Найм · Процессы', 'hr') +
        '<div class="cw-body"><main class="cw-main">' + head + filters + kpis + grid + '</main>' +
        W.sheetAI({
          domain: 'hr', screen: 'process',
          chat: W.bubbleAI('Журнал событий: <b>' + fmtN(k.cases) + ' кейсов</b>, <b>' + fmtN(k.events) + ' событий</b>. Узкое место №1 — «' + esc(P.bottlenecks[0].label) + '»: ожидание ' + P.bottlenecks[0].avgWaitD.toFixed(1) + ' дн при SLA ' + P.bottlenecks[0].slaH + ' ч, ' + Math.round(P.bottlenecks[0].slaViolShare) + '% нарушений.',
            '<span>кейсов <b>' + fmtN(k.cases) + '</b></span><span>событий <b>' + fmtN(k.events) + '</b></span><span>lead time <b>' + k.avgLeadD + ' дн</b></span>'),
          sugg: ['Где узкое место?', 'Сколько ждём vs работаем?', 'Что делать с узким местом?']
        }) +
        '</div>' +
      '</div></div>';
  }

  window.SCREENS = window.SCREENS || {};
  window.SCREENS.hr = window.SCREENS.hr || {};
  window.SCREENS.hr.process = processes;
})();
