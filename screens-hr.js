/* HR · Найм — интерактивные экраны в стиле A+C (cortex-work) */
window.SCREENS = window.SCREENS || {};
(function () {
  const H = window.HR_DATA, W = window.W, ic = window.ic, C = window.Charts, esc = W.esc;
  const st = () => window.ST.hr;
  const F0 = (v) => String(Math.round(v));

  const TAB_ITEMS = (active) => [
    { label: 'Обзор', nav: 'overview', on: active === 'overview' },
    { label: 'Воронка', nav: 'funnel', on: active === 'funnel' },
    { label: 'Кандидаты', c: H.candidates.length, nav: 'candidates', on: active === 'candidates' },
    { label: 'Вакансии', c: H.vacancies.length, nav: 'vacancies', on: active === 'vacancies' },
    { label: 'Интервью', c: H.interviews.length, nav: 'interviews', on: active === 'interviews' },
    { label: 'Онтология', nav: 'ontology', on: active === 'ontology' },
    { label: 'Память', nav: 'memory', on: active === 'memory' },
    { label: 'Процессы', nav: 'process', on: active === 'process' }
  ];
  const TABS = (active) => W.tabs(TAB_ITEMS(active), 'hr', '<span class="dot"></span> обновлено 14:32');

  const vacDept = (id) => (H.vacancies.find((v) => v.id === id) || {}).dept || '';
  const periodRange = () => {
    const p = st().period;
    if (p.indexOf('Сентябрь') === 0) return ['2026-09-01', '2026-10-31'];
    if (p.indexOf('Октябрь') === 0) return ['2026-10-01', '2026-11-24'];
    return ['2026-09-01', '2026-12-31'];
  };
  const inPeriod = (date) => { const r = periodRange(); return date >= r[0] && date <= r[1]; };
  const filterCands = (noStage) => {
    const s = st();
    return H.candidates.filter((c) =>
      (s.dept === 'Все' || vacDept(c.vacancy) === s.dept) &&
      (s.source === 'Все' || c.source === s.source) &&
      (s.risk === 'Все' || c.risk === s.risk) &&
      (noStage || s.stage === 'Все' || c.stage === s.stage));
  };
  const sortCands = (list) => {
    const l = list.slice();
    if (st().sort === 'days') l.sort((a, b) => b.daysInStage - a.daysInStage);
    else if (st().sort === 'name') l.sort((a, b) => a.name.localeCompare(b.name, 'ru'));
    else l.sort((a, b) => b.score - a.score);
    return l;
  };
  const filterVacs = () => H.vacancies.filter((v) =>
    (st().dept === 'Все' || v.dept === st().dept) &&
    (st().vacPrio === 'Все' || v.priority === st().vacPrio));
  const stageCount = (s) => filterCands(true).filter((c) => c.stage === s).length;
  const roleChip = () => W.chip(ic('user', 13) + ' Роль: <b>' + esc(st().role) + '</b>', 'hr.role');

  const FUNNEL = (mode) => {
    const rows = H.funnel;
    return '<div class="cw-funnel">' + rows.map((f, i) => {
      const wd = mode === 'Конверсия' ? (i === 0 ? 100 : f.conv) : Math.max(12, f.count / rows[0].count * 100);
      const val = mode === 'Конверсия'
        ? (i === 0 ? '100%' : '<b>' + f.conv + '%</b><em>' + f.count + '</em>')
        : '<b>' + f.count + '</b><em>' + (i === 0 ? '100%' : f.conv + '%') + '</em>';
      return '<div class="cw-frow' + (i === 0 ? ' tot' : '') + '" style="--i:' + i + '"><span class="st">' + esc(f.stage) + '</span><div class="trk"><i style="width:' + wd.toFixed(1) + '%"></i></div><span class="val">' + val + '</span></div>';
    }).join('') + '</div>';
  };

  const SOURCES_LIST = (clickable) => {
    const rows = H.sources.filter((s) => st().source === 'Все' || s.source === st().source).sort((a, b) => b.count - a.count);
    return '<div class="cw-list">' + rows.map((s) => '<div class="cw-lrow col' + (clickable ? ' click' : '') + '"' + (clickable ? ' data-set="hr.source=' + esc(s.source) + '"' : '') + '><div class="top"><span class="nm">' + esc(s.source) + '</span><span class="gap"></span><span class="vl"><b>' + s.hired + '</b> найм · ' + s.count + ' откл.</span></div><div class="cw-prog"><i class="accent" style="width:' + (s.count / 168 * 100).toFixed(0) + '%"></i></div></div>').join('') + '</div>';
  };

  const VAC_ROWS = (list, cols) => list.map((v) => '<div class="cw-tr click" data-modal="vacancy" data-id="' + esc(v.id) + '" style="grid-template-columns:' + cols + '">' +
    '<span class="nm" style="display:block"><b>' + esc(v.title) + '</b><em style="display:block;font-style:normal;font-weight:400;font-size:10.5px;color:var(--dim)">' + esc(v.dept) + ' · ' + esc(v.city) + '</em></span>' +
    '<span class="r" style="color:' + (v.daysOpen > 45 ? 'var(--red)' : 'var(--muted)') + '">' + v.daysOpen + ' дн</span>' +
    '<span class="r">' + v.found + ' / ' + v.target + '</span>' +
    '<span><span class="cw-badge ' + (v.priority === 'высокий' ? 'alarm' : v.priority === 'средний' ? 'warn' : '') + '">' + esc(v.priority) + '</span></span></div>').join('');

  function overview() {
    const dept = st().dept;
    const vacs = filterVacs().slice().sort((a, b) => b.daysOpen - a.daysOpen);
    const kpiHtml = H.kpi.map((k, i) => {
      let value = k.value, note = k.note;
      if (i === 0) { value = String(vacs.length); note = dept === 'Все' ? k.note : 'фильтр: ' + dept; }
      return W.kpi(k.label, value, '', note, k.tone);
    }).join('');
    const long = H.vacancies.filter((v) => v.daysOpen > 45).length;
    const signals = [
      { s: 93, t: 'alarm', title: 'Финалист ждёт оффер, конкурент активен', meta: 'закрытие на 2 недели раньше · сегодня' },
      { s: 90, t: 'warn', title: 'Вакансия 45 дней без финалистов', meta: 'срыв квартального плана · 12.12' },
      { s: 87, t: 'acc', title: '18 резюме без ответа с 02.12', meta: 'задержка 6 дней · 09.12' },
      { s: 85, t: 'warn', title: 'Оффер ниже рынка на 12%', meta: 'риск отказа 40% · 10.12' }
    ].map((x, i) => '<div class="cw-signal click ' + x.t + '" data-modal="signal" data-idx="' + i + '"><div class="sh"><b>' + x.title + '</b><span class="sc">' + x.s + '</span></div><div class="tx">' + x.meta + '</div></div>').join('');
    const ivs = H.interviews.filter((iv) => inPeriod(iv.date)).slice().sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).slice(0, 3).map((iv) =>
      '<div class="cw-lrow col click" data-modal="interview" data-id="' + esc(iv.id) + '"><div class="top"><span class="nm">' + esc(iv.candidate) + '</span><span class="gap"></span><span class="vl">' + iv.date.slice(8, 10) + '.' + iv.date.slice(5, 7) + ' · ' + iv.time + '</span></div><div class="sub">' + esc(iv.role) + ' · ' + esc(iv.type) + ' · ' + esc(iv.interviewer) + '</div></div>').join('') || '<div class="cw-note" style="padding:6px 0">Нет интервью в выбранном периоде</div>';

    const left1 = st().segOverview === 'Источники'
      ? W.w('Источники найма', SOURCES_LIST(false), { sub: '5 каналов', f: '<span>hh: 168 откликов → 6 наймов</span><a class="cw-link" data-nav="hr/funnel">К воронке →</a>' })
      : W.w('Воронка найма', FUNNEL('Кандидаты'), { sub: '5 этапов', f: '<span>Узкое место: скрининг → интервью · 43% перехода</span><a class="cw-link" data-nav="hr/funnel">К воронке →</a>' });

    return `
    <div class="cw" data-theme="${window.ST.theme}">
      ${W.rail(W.RAIL_HR, 'overview', 'ОР', 'hr')}
      <div class="cw-shell">
        ${W.top('HR · Найм · Обзор', 'hr')}
        <div class="cw-body">
          <main class="cw-main">
            <div class="cw-head">
              <div><h1>Обзор найма</h1><p>${H.vacancies.length} открытых вакансий · ${H.candidates.length} кандидатов в воронке · ${esc(st().period)}</p></div>
              <div class="cw-head-r">
                ${roleChip()}
                ${W.filter('', st().period, 'hr.period', 'ppr')}
                <button class="cw-btn ghost sm" data-set="hr.sheet=view">${ic('tune', 13)} Настроить вид</button>
                <button class="cw-btn ghost sm" data-csv="hrOverview">${ic('download', 13)} Экспорт CSV</button>
                <button class="cw-btn ghost sm" data-modal="newVacancy">${ic('plus', 13)} Создать вакансию</button>
                <button class="cw-btn primary sm" data-set="hr.sheet=ai">${ic('sparkle', 13)} Спросить ассистента</button>
              </div>
            </div>
            ${TABS('overview')}
            <div class="cw-filters">
              ${W.filter('Подразделение', dept === 'Все' ? 'Все ' + H.vacancies.length : dept, 'hr.dept')}
              ${W.filter('Период', st().period, 'hr.period')}
              <div class="sp"></div>
              ${W.seg(['Этапы', 'Источники'], st().segOverview, 'hr.segOverview')}
            </div>
            <div class="cw-kpis k6">${kpiHtml}</div>
            <div class="cw-grid">
              <div class="s8 cw-col">
                ${left1}
                ${W.w('Вакансии с наибольшим сроком', `<div class="cw-table"><div class="cw-tr head" style="grid-template-columns:minmax(0,1.4fr) 74px 62px 74px"><span>Вакансия</span><span class="r">открыта</span><span class="r">найдено</span><span>приоритет</span></div>${VAC_ROWS(vacs.slice(0, 4), 'minmax(0,1.4fr) 74px 62px 74px') || '<div class="cw-note" style="padding:10px 8px">Нет вакансий под фильтр</div>'}</div>`, { sub: 'открытых ' + vacs.length, f: `<span>Дольше 45 дней: ${long} из ${H.vacancies.length}</span><a class="cw-link" data-nav="hr/vacancies">Все вакансии →</a>` })}
              </div>
              <div class="s4 cw-col">
                ${W.w('Риски найма', `<div class="cw-signals">${signals}</div>`, { h: '<span class="cw-chip" style="padding:2px 7px">1 аларм</span>', f: '<span>По сигналам советника</span><a class="cw-link" data-act="allSignals">Все сигналы →</a>' })}
                ${W.w('Интервью', `<div class="cw-list">${ivs}</div>`, { sub: 'ближайшие', f: `<span>${H.interviews.length} интервью за период</span><a class="cw-link" data-nav="hr/interviews">Календарь →</a>` })}
              </div>
            </div>
          </main>
          ${W.sheetAI({
            domain: 'hr', screen: 'overview',
            chat: W.bubbleAI('Воронка: <b>312 откликов → 11 офферов</b>, конверсия 3,5% против цели 4%. Узкое место — переход «скрининг → интервью»: 43%.', '<span>откликов <b>312</b></span><span>офферов <b>11</b></span><span>time-to-hire <b>34 дн</b></span>') +
              W.bubbleMe('Где мы теряем кандидатов?') +
              W.bubbleAI('На скрининге: из 148 до интервью доходят 64. Ещё 18 резюме без ответа с 02.12 — SLA скрининга два дня.', '<span>скрининг → интервью <b>43%</b></span><span>без ответа <b>18</b></span>'),
            sugg: ['Где узкое место?', 'Какие вакансии под угрозой?', 'Кто сильнее всех?']
          })}
        </div>
      </div>
    </div>`;
  }

  function funnel() {
    const mode = st().segFunnel;
    const rows = H.funnel;
    const srcCount = H.sources.length;
    const reject = H.rejections.map((r) => ({ label: ({ 'ожидания по зарплате': 'зарплата', 'нет отраслевого опыта': 'опыт', 'не прошёл техническое': 'техтест', 'контроффер': 'контроффер', 'не вышел на связь': 'не отвечает', 'не подходит график': 'график' })[r.reason] || r.reason, value: r.count }));
    const rejChart = C.barsV({ rows: reject, w: 660, h: 176, pad: { l: 34, r: 8, t: 20, b: 30 }, barWidth: 34, yFmt: F0, valFmt: F0, ticks: 3 });
    const stagesRev = H.stages.slice().reverse();
    const maxStage = Math.max.apply(null, H.stages.map(stageCount).concat([1]));
    const stageRows = stagesRev.map((s) => '<div class="cw-lrow click" data-act="stageGo" data-v="' + esc(s) + '"><span class="nm">' + esc(s) + '</span><span class="gap"></span><div style="width:120px"><div class="cw-prog"><i class="accent" style="width:' + (stageCount(s) / maxStage * 100).toFixed(0) + '%"></i></div></div><span class="vl" style="width:26px;text-align:right"><b>' + stageCount(s) + '</b></span></div>').join('');
    return `
    <div class="cw" data-theme="${window.ST.theme}">
      ${W.rail(W.RAIL_HR, 'funnel', 'ОР', 'hr')}
      <div class="cw-shell">
        ${W.top('HR · Найм · Воронка', 'hr')}
        <div class="cw-body">
          <main class="cw-main">
            <div class="cw-head">
              <div><h1>Воронка и источники</h1><p>312 откликов → 11 офферов · конверсия 3,5% · ${esc(st().period)}</p></div>
              <div class="cw-head-r">
                ${W.chip(ic('user', 13) + ' Роль: <b>' + esc(st().role) + '</b>', 'hr.role')}
                <button class="cw-btn ghost sm" data-csv="hrFunnel">${ic('download', 13)} Экспорт CSV</button>
                <button class="cw-btn ghost sm" data-modal="newVacancy">${ic('plus', 13)} Создать вакансию</button>
                <button class="cw-btn primary sm" data-set="hr.sheet=ai">${ic('sparkle', 13)} Спросить ассистента</button>
              </div>
            </div>
            ${TABS('funnel')}
            <div class="cw-filters">
              ${W.filter('Период', st().period, 'hr.period')}
              ${W.filter('Источник', st().source === 'Все' ? 'Все ' + srcCount : st().source, 'hr.source')}
              ${W.filter('Подразделение', st().dept === 'Все' ? 'Все ' + H.vacancies.length : st().dept, 'hr.dept')}
              <div class="sp"></div>
              ${W.seg(['Кандидаты', 'Конверсия'], mode, 'hr.segFunnel')}
            </div>
            <div class="cw-kpis k4">
              ${W.kpi('Откликов', String(rows[0].count), '', 'за период · ' + H.sources.length + ' источников')}
              ${W.kpi('Дошли до интервью', String(rows[2].count), '', rows[1].count + ' скринингов · ' + rows[2].conv + '%')}
              ${W.kpi('Офферов', String(rows[4].count), '', 'конверсия 3,5% против цели 4%', 'warn')}
              ${W.kpi('Time-to-hire', '34', 'дн', 'медиана по офферам', 'warn')}
            </div>
            <div class="cw-grid">
              <div class="s7 cw-col">
                ${W.w(mode === 'Конверсия' ? 'Воронка по этапам · конверсия' : 'Воронка по этапам', FUNNEL(mode), { sub: '312 → 11', f: '<span>Узкое место: скрининг → интервью · теряем 57%</span><a class="cw-link" data-nav="hr/candidates">К кандидатам →</a>' })}
                ${W.w('Причины отказов', `<div class="cw-chartpad">${rejChart}</div>`, { sub: '77 отказов', f: '<span>Зарплатные ожидания — 24 из 77</span><a class="cw-link" data-modal="rejections">Все причины →</a>' })}
              </div>
              <div class="s5 cw-col">
                ${W.w('Источники', SOURCES_LIST(true), { sub: st().source === 'Все' ? '5 каналов' : 'фильтр: ' + st().source, f: '<span>Клик по источнику — фильтр. Агентство: 480 тыс ₽ на 2 найма</span>' })}
                ${W.w('Кандидаты по этапам', `<div class="cw-list">${stageRows}</div>`, { sub: filterCands().length + ' активных', f: '<span>Фильтр: ' + esc(st().source === 'Все' ? 'все источники' : st().source) + '</span><a class="cw-link" data-nav="hr/candidates">К кандидатам →</a>' })}
              </div>
            </div>
          </main>
          ${W.sheetAI({
            domain: 'hr', screen: 'funnel',
            chat: W.bubbleAI('Источники: hh даёт <b>168 откликов и 6 наймов</b>, реферал — 42 и 4. Агентство: 480 тыс ₽ на 2 найма — дороже всех.', '<span>hh <b>168 → 6</b></span><span>реферал <b>42 → 4</b></span><span>агентство <b>480 тыс ₽</b></span>') +
              W.bubbleMe('Что чаще всего отказ?') +
              W.bubbleAI('Ожидания по зарплате — 24 отказа из 77, второй мотив — нет отраслевого опыта (18).', '<span>зарплата <b>24</b></span><span>опыт <b>18</b></span>'),
            sugg: ['Сколько стоит наём?', 'Где узкое место?', 'Сильные источники']
          })}
        </div>
      </div>
    </div>`;
  }

  function candidates() {
    const list = sortCands(filterCands());
    const selId = st().selCand;
    const sel = H.candidates.find((c) => c.id === selId) || list[0] || H.candidates[0];
    const top12 = list.slice(0, 12);
    const rows = top12.map((c) => `
      <div class="cw-tr click${c.id === sel.id ? ' sel' : ''}" data-row="cand" data-id="${esc(c.id)}" style="grid-template-columns:minmax(0,1.05fr) minmax(0,1.05fr) 74px 44px 92px 66px">
        <span class="nm">${esc(c.name)}</span>
        <span style="font-size:11.5px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(c.role)}</span>
        <span><span class="cw-badge ${c.stage === 'оффер' ? 'ok' : c.stage === 'отклик' ? '' : 'neutral'}">${esc(c.stage)}</span></span>
        <span class="r">${c.daysInStage}</span>
        <span class="cw-hb"><u><i class="${c.score >= 75 ? '' : c.score >= 55 ? 'warn' : 'alarm'}" style="width:${c.score}%"></i></u><span style="width:20px">${c.score}</span></span>
        <span><span class="cw-badge ${c.risk === 'высокий' ? 'alarm' : c.risk === 'средний' ? 'warn' : 'ok'}">${esc(c.risk)}</span></span>
      </div>`).join('') || '<div class="cw-note" style="padding:12px 8px">Нет кандидатов под фильтр</div>';
    const segBtn = (val, label) => `<button class="${st().stage === val ? 'on' : ''}" data-set="hr.stage=${esc(val)}">${esc(label)}</button>`;
    const counts = {}; H.stages.forEach((s) => counts[s] = H.candidates.filter((c) => c.stage === s).length);
    const avgScore = Math.round(list.reduce((s, c) => s + c.score, 0) / (list.length || 1));
    const highRisk = list.filter((c) => c.risk === 'высокий').length;
    const offers = list.filter((c) => c.stage === 'оффер').length;
    return `
    <div class="cw" data-theme="${window.ST.theme}">
      ${W.rail(W.RAIL_HR, 'candidates', 'ОР', 'hr')}
      <div class="cw-shell">
        ${W.top('HR · Найм · Кандидаты', 'hr')}
        <div class="cw-body">
          <main class="cw-main">
            <div class="cw-head">
              <div><h1>Кандидаты</h1><p>${H.candidates.length} активных кандидатов · ${H.vacancies.length} вакансий · ${esc(st().period)}</p></div>
              <div class="cw-head-r">
                ${W.chip(ic('user', 13) + ' Роль: <b>' + esc(st().role) + '</b>', 'hr.role')}
                <button class="cw-btn ghost sm" data-csv="hrCandidates">${ic('download', 13)} Экспорт CSV</button>
                <button class="cw-btn ghost sm" data-modal="scheduleInterview">${ic('ppr', 13)} Назначить интервью</button>
                <button class="cw-btn primary sm" data-set="hr.sheet=ai">${ic('sparkle', 13)} Спросить ассистента</button>
              </div>
            </div>
            ${TABS('candidates')}
            <div class="cw-filters">
              <div class="cw-seg">${segBtn('Все', 'Все ' + H.candidates.length)}${H.stages.map((s) => segBtn(s, s + ' ' + counts[s])).join('')}</div>
              ${W.filter('Источник', st().source === 'Все' ? 'Все' : st().source, 'hr.source')}
              ${W.filter('Риск', st().risk === 'Все' ? 'Все' : st().risk, 'hr.risk')}
              <div class="sp"></div>
              ${W.filter('', ({ score: 'скоринг ↓', days: 'дней в этапе ↓', name: 'имя А–Я' })[st().sort], 'hr.sort', 'filter')}
            </div>
            <div class="cw-kpis k4">
              ${W.kpi('Кандидатов', String(list.length), '', st().stage === 'Все' ? 'активные в воронке' : 'этап: ' + st().stage)}
              ${W.kpi('Средний скоринг', String(avgScore), '', 'по ' + list.length + ' кандидатам', avgScore >= 60 ? 'ok' : 'warn')}
              ${W.kpi('Высокий риск', String(highRisk), '', 'нужен контроль', highRisk ? 'alarm' : 'ok')}
              ${W.kpi('Офферов', String(offers), '', 'ждут решения', 'ok')}
            </div>
            <div class="cw-grid">
              <div class="s8 cw-col">
                ${W.w('Кандидаты · топ-12', `<div class="cw-table"><div class="cw-tr head" style="grid-template-columns:minmax(0,1.05fr) minmax(0,1.05fr) 74px 44px 92px 66px"><span>Кандидат</span><span>Вакансия</span><span>Этап</span><span class="r">дней</span><span>скоринг</span><span>риск</span></div>${rows}</div>`, { h: '<span class="cw-chip" style="padding:2px 7px">клик по строке — профиль</span>', f: `<span>Показано ${top12.length} из ${list.length} · фильтр: ${esc(st().stage === 'Все' ? 'все этапы' : st().stage)}</span><a class="cw-link" data-csv="hrCandidates">Выгрузить CSV →</a>` })}
              </div>
              <div class="s4 cw-col">
                ${W.w('Профиль кандидата', `
                  <div class="cw-profile">
                    <div class="ph"><span class="pf-av">${esc(sel.name.replace(/[^А-ЯЁA-Z]/g, '').slice(0, 2))}</span><div><b>${esc(sel.name)}</b><span>${esc(sel.role)} · ${esc(sel.city)}</span></div></div>
                    <div class="score"><div><span class="lbl">Скоринг</span><div class="v">${sel.score}<small>/ 100</small></div></div><span class="cw-badge ${sel.risk === 'высокий' ? 'alarm' : sel.risk === 'средний' ? 'warn' : 'ok'}">риск: ${esc(sel.risk)}</span></div>
                    <div class="cw-fields">
                      <div><span>Этап</span><b>${esc(sel.stage)} · ${sel.daysInStage} дн</b></div>
                      <div><span>Вакансия</span><b>${esc(sel.vacancy)} · ${esc(sel.role)}</b></div>
                      <div><span>Вилка</span><b>${esc(sel.salary)}</b></div>
                      <div><span>Источник</span><b>${esc(sel.source)}</b></div>
                      <div><span>Интервьюеры</span><b>${sel.interviewers}</b></div>
                    </div>
                    <div class="note">${esc(sel.note)}</div>
                    <div class="acts"><button class="cw-btn sm" data-modal="scheduleInterview" data-cand="${esc(sel.id)}">${ic('ppr', 13)} Интервью</button><button class="cw-btn primary sm" data-modal="offer" data-cand="${esc(sel.id)}">${ic('check', 13)} Оффер</button></div>
                  </div>`, { sub: sel.id, f: `<span>Выбран: ${esc(sel.name)}</span><a class="cw-link" data-modal="candMore" data-cand="${esc(sel.id)}">Подробнее →</a>` })}
              </div>
            </div>
          </main>
          ${W.sheetAI({
            domain: 'hr', screen: 'candidates',
            chat: W.bubbleAI('Сильнее всех — <b>А. Иванов, 88 баллов</b>: этап «оффер», 14 дней в этапе, риск низкий. В заметке — контроффер от текущего работодателя.', '<span>скоринг <b>88</b></span><span>этап <b>оффер</b></span><span>вилка <b>200 тыс.</b></span>') +
              W.bubbleMe('Кому отказать на скрининге?') +
              W.bubbleAI('Кандидаты со скорингом ниже 50 на этапе «отклик»: М. Петрова (48) — нет опыта в нефтехимии. Рекомендую отказ с причиной.', '<span>ниже 50 <b>4</b></span>'),
            sugg: ['Кто сильнее всех?', 'Собрать вопросы на интервью', 'Показать отказы']
          })}
        </div>
      </div>
    </div>`;
  }

  function vacancies() {
    const list = filterVacs().slice().sort((a, b) => b.daysOpen - a.daysOpen);
    const high = list.filter((v) => v.priority === 'высокий').length;
    const long = list.filter((v) => v.daysOpen > 45).length;
    const found = list.reduce((s, v) => s + v.found, 0), target = list.reduce((s, v) => s + v.target, 0);
    const depts = Array.from(new Set(filterVacs().map((v) => v.dept)));
    const deptRows = depts.map((d) => {
      const n = list.filter((v) => v.dept === d).length;
      return '<div class="cw-lrow click" data-set="hr.dept=' + esc(d) + '"><span class="nm">' + esc(d) + '</span><span class="gap"></span><span class="vl"><b>' + n + '</b></span><div style="width:90px"><div class="cw-prog"><i class="accent" style="width:' + (n / Math.max(1, list.length) * 100).toFixed(0) + '%"></i></div></div></div>';
    }).join('');
    const longest = list.slice(0, 4).map((v) => '<div class="cw-lrow col click" data-modal="vacancy" data-id="' + esc(v.id) + '"><div class="top"><span class="nm">' + esc(v.title) + '</span><span class="gap"></span><span class="vl"><b>' + v.daysOpen + '</b> дн</span></div><div class="cw-prog"><i class="' + (v.daysOpen > 45 ? 'alarm' : 'warn') + '" style="width:' + Math.min(100, v.daysOpen / 80 * 100).toFixed(0) + '%"></i></div></div>').join('');
    const rows = list.map((v) => `
      <div class="cw-tr click" data-modal="vacancy" data-id="${esc(v.id)}" style="grid-template-columns:minmax(0,1.35fr) 94px 60px 66px 90px 64px">
        <span class="nm" style="display:block"><b>${esc(v.title)}</b><em style="display:block;font-style:normal;font-weight:400;font-size:10.5px;color:var(--dim)">${esc(v.city)} · ${esc(v.grade)}</em></span>
        <span style="font-size:11px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(v.dept)}</span>
        <span class="r" style="color:${v.daysOpen > 45 ? 'var(--red)' : 'var(--muted)'}">${v.daysOpen} дн</span>
        <span class="r">${v.found} / ${v.target}</span>
        <span class="r" style="font-size:10px">${esc(v.salary)}</span>
        <span><span class="cw-badge ${v.priority === 'высокий' ? 'alarm' : v.priority === 'средний' ? 'warn' : ''}">${esc(v.priority)}</span></span>
      </div>`).join('') || '<div class="cw-note" style="padding:12px 8px">Нет вакансий под фильтр</div>';
    const longList = H.vacancies.filter((v) => v.daysOpen > 45).map((v) => v.title + ' (' + v.daysOpen + ')').join(', ');
    return `
    <div class="cw" data-theme="${window.ST.theme}">
      ${W.rail(W.RAIL_HR, 'vacancies', 'ОР', 'hr')}
      <div class="cw-shell">
        ${W.top('HR · Найм · Вакансии', 'hr')}
        <div class="cw-body">
          <main class="cw-main">
            <div class="cw-head">
              <div><h1>Вакансии</h1><p>${H.vacancies.length} открытых · ${new Set(H.vacancies.map((v) => v.dept)).size} подразделений · ${esc(st().period)}</p></div>
              <div class="cw-head-r">
                ${W.chip(ic('user', 13) + ' Роль: <b>' + esc(st().role) + '</b>', 'hr.role')}
                <button class="cw-btn ghost sm" data-csv="hrVacancies">${ic('download', 13)} Экспорт CSV</button>
                <button class="cw-btn ghost sm" data-modal="newVacancy">${ic('plus', 13)} Создать вакансию</button>
                <button class="cw-btn primary sm" data-set="hr.sheet=ai">${ic('sparkle', 13)} Спросить ассистента</button>
              </div>
            </div>
            ${TABS('vacancies')}
            <div class="cw-filters">
              ${W.filter('Подразделение', st().dept === 'Все' ? 'Все ' + H.vacancies.length : st().dept, 'hr.dept')}
              ${W.filter('Приоритет', st().vacPrio === 'Все' ? 'Все' : st().vacPrio, 'hr.vacPrio')}
              ${W.filter('Период', st().period, 'hr.period')}
              <div class="sp"></div>
              <button class="cw-filter" data-set="hr.dept=Все;hr.vacPrio=Все">${ic('filter', 13)} Сбросить фильтр</button>
            </div>
            <div class="cw-kpis k4">
              ${W.kpi('Открытых вакансий', String(list.length), '', st().dept === 'Все' ? 'в работе' : 'подразделение: ' + st().dept)}
              ${W.kpi('Высокий приоритет', String(high), '', 'из ' + list.length)}
              ${W.kpi('Дольше 45 дней', String(long), '', 'риск срыва плана', long ? 'alarm' : 'ok')}
              ${W.kpi('Закрыто позиций', found + ' / ' + target, '', 'найдено / цель')}
            </div>
            <div class="cw-grid">
              <div class="s8 cw-col">
                ${W.w('Вакансии', `<div class="cw-table"><div class="cw-tr head" style="grid-template-columns:minmax(0,1.35fr) 94px 60px 66px 90px 64px"><span>Вакансия</span><span>Подразделение</span><span class="r">открыта</span><span class="r">найдено</span><span class="r">вилка</span><span>приоритет</span></div>${rows}</div>`, { sub: 'открытых ' + list.length, f: `<span>Клик по строке — карточка вакансии</span><a class="cw-link" data-csv="hrVacancies">Выгрузить CSV →</a>` })}
              </div>
              <div class="s4 cw-col">
                ${W.w('Сроки · топ-4', `<div class="cw-list">${longest}</div>`, { sub: 'дней открыта' })}
                ${W.w('По подразделениям', `<div class="cw-list">${deptRows || '<div class="cw-note">Нет данных под фильтр</div>'}</div>`, { sub: depts.length + ' подразделений', f: '<span>Клик — фильтр по подразделению</span>' })}
              </div>
            </div>
          </main>
          ${W.sheetAI({
            domain: 'hr', screen: 'vacancies',
            chat: W.bubbleAI('Дольше всех открыты: <b>' + (longList || 'нет вакансий > 45 дней') + '</b>. Высокий приоритет — ' + H.vacancies.filter((v) => v.priority === 'высокий').length + ' вакансий.', '<span>открытых <b>' + H.vacancies.length + '</b></span><span>> 45 дней <b>' + H.vacancies.filter((v) => v.daysOpen > 45).length + '</b></span>'),
            sugg: ['Какие вакансии под угрозой?', 'Кто сильнее всех?', 'Где узкое место?']
          })}
        </div>
      </div>
    </div>`;
  }

  function interviews() {
    const status = st().ivStatus, type = st().ivType;
    const list = H.interviews.filter((iv) => inPeriod(iv.date) && (status === 'Все' || iv.status === status) && (type === 'Все' || iv.type === type)).slice().sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    const planned = H.interviews.filter((i) => i.status === 'запланировано').length;
    const done = H.interviews.filter((i) => i.status === 'проведено').length;
    const avg = Math.round(H.interviews.reduce((s, i) => s + i.score, 0) / H.interviews.length);
    const rows = list.map((iv) => `
      <div class="cw-tr click" data-modal="interview" data-id="${esc(iv.id)}" style="grid-template-columns:minmax(0,1fr) minmax(0,1.1fr) 96px 92px minmax(0,.9fr) 48px 86px">
        <span class="nm">${esc(iv.candidate)}</span>
        <span style="font-size:11.5px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(iv.role)}</span>
        <span class="r">${iv.date.slice(8, 10)}.${iv.date.slice(5, 7)} · ${iv.time}</span>
        <span><span class="cw-badge">${esc(iv.type)}</span></span>
        <span style="font-size:11.5px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(iv.interviewer)}</span>
        <span class="r">${iv.score}</span>
        <span><span class="cw-badge ${iv.status === 'проведено' ? 'ok' : iv.status === 'отменено' ? 'alarm' : 'neutral'}">${esc(iv.status)}</span></span>
      </div>`).join('') || '<div class="cw-note" style="padding:12px 8px">Нет интервью под фильтр</div>';
    return `
    <div class="cw" data-theme="${window.ST.theme}">
      ${W.rail(W.RAIL_HR, 'interviews', 'ОР', 'hr')}
      <div class="cw-shell">
        ${W.top('HR · Найм · Интервью', 'hr')}
        <div class="cw-body">
          <main class="cw-main">
            <div class="cw-head">
              <div><h1>Интервью</h1><p>${H.interviews.length} встреч · ${esc(st().period)}</p></div>
              <div class="cw-head-r">
                ${W.chip(ic('user', 13) + ' Роль: <b>' + esc(st().role) + '</b>', 'hr.role')}
                <button class="cw-btn ghost sm" data-csv="hrInterviews">${ic('download', 13)} Экспорт CSV</button>
                <button class="cw-btn ghost sm" data-modal="scheduleInterview">${ic('plus', 13)} Назначить интервью</button>
                <button class="cw-btn primary sm" data-set="hr.sheet=ai">${ic('sparkle', 13)} Спросить ассистента</button>
              </div>
            </div>
            ${TABS('interviews')}
            <div class="cw-filters">
              ${W.filter('Статус', status === 'Все' ? 'Все' : status, 'hr.ivStatus')}
              ${W.filter('Тип', type === 'Все' ? 'Все' : type, 'hr.ivType')}
              ${W.filter('Период', st().period, 'hr.period')}
              <div class="sp"></div>
              <button class="cw-filter" data-set="hr.ivStatus=Все;hr.ivType=Все">${ic('filter', 13)} Сбросить фильтр</button>
            </div>
            <div class="cw-kpis k4">
              ${W.kpi('Всего встреч', String(H.interviews.length), '', 'за период')}
              ${W.kpi('Запланировано', String(planned), '', 'ожидают проведения')}
              ${W.kpi('Проведено', String(done), '', 'оценки выставлены', 'ok')}
              ${W.kpi('Средний балл', String(avg), '', 'по ' + H.interviews.length + ' интервью')}
            </div>
            <div class="cw-grid">
              <div class="s12 cw-col">
                ${W.w('Интервью', `<div class="cw-table"><div class="cw-tr head" style="grid-template-columns:minmax(0,1fr) minmax(0,1.1fr) 96px 92px minmax(0,.9fr) 48px 86px"><span>Кандидат</span><span>Вакансия</span><span class="r">дата</span><span>тип</span><span>интервьюер</span><span class="r">балл</span><span>статус</span></div>${rows}</div>`, { sub: 'показано ' + list.length + ' из ' + H.interviews.length, f: '<span>Клик по строке — детали интервью</span><a class="cw-link" data-modal="scheduleInterview">Назначить ещё →</a>' })}
              </div>
            </div>
          </main>
          ${W.sheetAI({
            domain: 'hr', screen: 'interviews',
            chat: W.bubbleAI('В периоде <b>' + H.interviews.length + ' интервью</b>: запланировано ' + planned + ', проведено ' + done + ', средний балл ' + avg + '.', '<span>всего <b>' + H.interviews.length + '</b></span><span>запланировано <b>' + planned + '</b></span><span>средний балл <b>' + avg + '</b></span>'),
            sugg: ['Как прошли интервью?', 'Кто сильнее всех?', 'Где узкое место?']
          })}
        </div>
      </div>
    </div>`;
  }

  function ontology() {
    const O = window.HR_ONTO;
    const cls = O.classes.map((c) => '<div class="cw-lrow col click" data-modal="ontoClass" data-id="' + esc(c.id) + '"><div class="top"><span class="nm">' + esc(c.name) + '</span><span class="gap"></span><span class="vl">' + esc(c.kind) + ' · <b>' + c.n + '</b></span></div><div class="sub">' + esc(c.desc) + '</div></div>').join('');
    const inst = O.instances.map((c) => '<div class="cw-lrow"><span class="nm">' + esc(c.name) + '</span><span class="gap"></span><span class="vl">' + esc(c.kind) + '</span></div>').join('');
    const links = O.links.map((l) => '<div class="cw-lrow"><span class="nm">' + esc(l[0]) + '</span><span class="gap"></span><span class="vl">' + esc(l[1]) + ' →</span><span class="nm" style="font-weight:500">' + esc(l[2]) + '</span></div>').join('');
    const trips = O.triples.map((t) => '<div class="cw-lrow"><span class="nm">' + esc(t[0]) + '</span><span class="gap"></span><span class="vl">' + esc(t[1]) + '</span><span class="nm" style="font-weight:500">' + esc(t[2]) + '</span></div>').join('');
    const stds = O.standards.map((s) => '<div class="cw-lrow col"><div class="top"><span class="nm">' + esc(s.id) + '</span></div><div class="sub" style="white-space:normal">' + esc(s.what) + '</div></div>').join('');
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
                <button class="cw-btn primary sm" data-set="hr.sheet=ai">${ic('sparkle', 13)} Спросить ассистента</button>
              </div>
            </div>
            ${TABS('ontology')}
            <div class="cw-kpis k4">
              ${W.kpi('Классов', String(O.classes.length), '', 'сущности домена')}
              ${W.kpi('Экземпляров', String(O.instances.length), '', 'реальные объекты')}
              ${W.kpi('Связей', String(O.links.length), '', 'отношения между классами')}
              ${W.kpi('Стандартов', String(O.standards.length), '', 'ESCO, HR-XML, ISO 30414')}
            </div>
            <div class="cw-grid">
              <div class="s7 cw-col">
                ${W.w('Классы', `<div class="cw-list">${cls}</div>`, { sub: O.classes.length + ' классов', f: '<span>Клик по классу — описание</span>' })}
                ${W.w('Триплеты', `<div class="cw-list">${trips}</div>`, { sub: O.triples.length + ' примеров' })}
              </div>
              <div class="s5 cw-col">
                ${W.w('Стандарты', `<div class="cw-list">${stds}</div>`, { sub: 'отраслевые' })}
                ${W.w('Связи', `<div class="cw-list">${links}</div>`, { sub: O.links.length + ' связей' })}
              </div>
            </div>
          </main>
          ${W.sheetAI({
            domain: 'hr', screen: 'ontology',
            chat: W.bubbleAI('Онтология найма: <b>' + O.classes.length + ' классов</b>, ' + O.instances.length + ' экземпляров, ' + O.links.length + ' связей. Цепочка: вакансия → этап → кандидат → интервью → оффер → выход.', '<span>классов <b>' + O.classes.length + '</b></span><span>связей <b>' + O.links.length + '</b></span>'),
            sugg: ['Что такое онтология?', 'Где узкое место?']
          })}
        </div>
      </div>
    </div>`;
  }

  function memory() {
    const stage = st().memStage;
    const allFeed = H.feed.filter((e) => stage === 'Все' || e.stage === stage).slice().sort((a, b) => b.date.localeCompare(a.date));
    const list = allFeed.slice(0, 10);
    const refusals = H.feed.filter((e) => e.text.indexOf('отказ') >= 0).length;
    const evRows = list.map((e) => `
      <div class="cw-lrow col click" data-modal="event" data-id="${esc(e.id)}">
        <div class="top"><span class="nm">${esc(e.candidate)}<em>${esc(e.role)}</em></span><span class="gap"></span><span class="vl">${e.date.slice(8, 10)}.${e.date.slice(5, 7)}.${e.date.slice(0, 4)}</span></div>
        <div class="sub">${esc(e.text)} · этап: ${esc(e.stage)}</div>
      </div>`).join('') || '<div class="cw-note" style="padding:8px 0">Нет событий</div>';
    const byStage = H.stages.map((s) => ({ s, n: H.feed.filter((e) => e.stage === s).length }));
    const stageList = byStage.map((x) => '<div class="cw-lrow click" data-set="hr.memStage=' + esc(x.s) + '"><span class="nm">' + esc(x.s) + '</span><span class="gap"></span><span class="vl"><b>' + x.n + '</b></span></div>').join('');
    return `
    <div class="cw" data-theme="${window.ST.theme}">
      ${W.rail(W.RAIL_HR, 'memory', 'ОР', 'hr')}
      <div class="cw-shell">
        ${W.top('HR · Найм · Память', 'hr')}
        <div class="cw-body">
          <main class="cw-main">
            <div class="cw-head">
              <div><h1>Память компании</h1><p>${H.feed.length} событий найма · ${esc(st().period)}</p></div>
              <div class="cw-head-r">
                ${W.filter('Этап', stage === 'Все' ? 'Все' : stage, 'hr.memStage')}
                <button class="cw-btn ghost sm" data-csv="hrFeed">${ic('download', 13)} Экспорт CSV</button>
              </div>
            </div>
            ${TABS('memory')}
            <div class="cw-filters">
              ${W.filter('Период', st().period, 'hr.period')}
              ${W.filter('Этап', stage === 'Все' ? 'Все' : stage, 'hr.memStage')}
              <div class="sp"></div>
              <span class="cw-tabs-r" style="margin:0"><span class="dot"></span> память пополняется событиями воронки</span>
            </div>
            <div class="cw-kpis k4">
              ${W.kpi('Событий', String(list.length), '', stage === 'Все' ? 'в ленте' : 'этап: ' + stage)}
              ${W.kpi('Отказов', String(refusals), '', 'в ленте событий', refusals ? 'warn' : 'ok')}
              ${W.kpi('Этапов в памяти', String(new Set(H.feed.map((e) => e.stage)).size), '', 'из ' + H.stages.length)}
              ${W.kpi('Кандидатов', String(new Set(H.feed.map((e) => e.candidate)).size), '', 'в событиях')}
            </div>
            <div class="cw-grid">
              <div class="s8 cw-col">
                ${W.w('Лента событий', `<div class="cw-list">${evRows}</div>`, { sub: 'показано ' + list.length + ' из ' + allFeed.length, f: '<span>Клик по событию — карточка</span>' })}
              </div>
              <div class="s4 cw-col">
                ${W.w('По этапам', `<div class="cw-list">${stageList}</div>`, { sub: 'событий из ленты', f: '<span>Клик — фильтр по этапу</span>' })}
              </div>
            </div>
          </main>
          ${W.sheetAI({
            domain: 'hr', screen: 'memory',
            chat: W.bubbleAI('В памяти <b>' + H.feed.length + ' событий</b> найма: скрининг, отказы, офферы. Отказов кандидатов — ' + refusals + '.', '<span>событий <b>' + H.feed.length + '</b></span><span>отказов <b>' + refusals + '</b></span>'),
            sugg: ['Что в памяти?', 'Где узкое место?']
          })}
        </div>
      </div>
    </div>`;
  }

  window.SCREENS.hr = { overview, funnel, candidates, vacancies, interviews, ontology, memory };
})();
