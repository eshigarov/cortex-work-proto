/* HR · Найм — экраны в стиле A+C (cortex-work) */
window.SCREENS = window.SCREENS || {};
(function () {
  const D = window.HR_DATA, W = window.W, ic = window.ic, C = window.Charts;
  const stages = D.stages; // отклик … оффер
  const stageCount = (s) => D.candidates.filter((c) => c.stage === s).length;
  const avgScore = Math.round(D.candidates.reduce((s, c) => s + c.score, 0) / D.candidates.length);
  const highRisk = D.candidates.filter((c) => c.risk === 'высокий').length;
  const offers = D.candidates.filter((c) => c.stage === 'оффер').length;

  const TABS = (active) => W.tabs([
    { label: 'Обзор', on: active === 'overview' },
    { label: 'Воронка', on: active === 'funnel' },
    { label: 'Кандидаты', c: 30, on: active === 'candidates' },
    { label: 'Вакансии', c: 10 },
    { label: 'Интервью', c: 10 },
    { label: 'Онтология' },
    { label: 'Память' }
  ], '<span class="dot"></span> обновлено 14:32');

  const HR_FILTERS = (extra) => `
    <div class="cw-filters">
      <button class="cw-filter">Период: <b>${D.meta.period}</b> ${ic('chevDown', 12)}</button>
      <button class="cw-filter">Подразделение: <b>Все 10</b> ${ic('chevDown', 12)}</button>
      <button class="cw-filter">Роль: <b>Рекрутер</b> ${ic('chevDown', 12)}</button>
      <div class="sp"></div>${extra || ''}
    </div>`;

  const funnelHTML = (big) => `
    <div class="cw-funnel">
      ${D.funnel.map((f, i) => `
        <div class="cw-frow${i === 0 ? ' tot' : ''}" style="--i:${i}">
          <span class="st">${f.stage}</span>
          <div class="trk"><i style="width:${Math.max(12, f.count / D.funnel[0].count * 100).toFixed(1)}%"></i></div>
          <span class="val"><b>${f.count}</b><em>${i === 0 ? '100%' : f.conv + '%'}</em></span>
        </div>`).join('')}
    </div>`;

  const HR_AI = {
    overview: {
      chat: W.bubbleAI('Воронка: <b>312 откликов → 11 офферов</b>, конверсия 3,5% против цели 4%. Узкое место — переход «скрининг → интервью»: 43%.', '<span>откликов <b>312</b></span><span>офферов <b>11</b></span><span>time-to-hire <b>34 дн</b></span>') +
        W.bubbleMe('Где мы теряем кандидатов?') +
        W.bubbleAI('На скрининге: из 148 до интервью доходят 64. Ещё 18 резюме без ответа с 02.12 — SLA скрининга два дня.', '<span>скрининг → интервью <b>43%</b></span><span>без ответа <b>18</b></span>'),
      sugg: ['Где узкое место?', 'Какие вакансии под угрозой?', 'Кто сильнее всех?']
    },
    funnel: {
      chat: W.bubbleAI('Источники: hh даёт <b>168 откликов и 6 наймов</b>, реферал — 42 и 4. Агентство: 480 тыс ₽ на 2 найма — дороже всех.', '<span>hh <b>168 → 6</b></span><span>реферал <b>42 → 4</b></span><span>агентство <b>480 тыс ₽</b></span>') +
        W.bubbleMe('Что чаще всего отказ?') +
        W.bubbleAI('Ожидания по зарплате — 24 отказа из 77, второй мотив — нет отраслевого опыта (18).', '<span>зарплата <b>24</b></span><span>опыт <b>18</b></span>'),
      sugg: ['Сколько стоит наём?', 'Где узкое место?', 'Сильные источники']
    },
    candidates: {
      chat: W.bubbleAI('Сильнее всех — <b>А. Иванов, 88 баллов</b>: этап «оффер», 14 дней в этапе, риск низкий. В заметке — контроффер от текущего работодателя.', '<span>скоринг <b>88</b></span><span>этап <b>оффер</b></span><span>вилка <b>200 тыс.</b></span>') +
        W.bubbleMe('Кому отказать на скрининге?') +
        W.bubbleAI('Кандидаты со скорингом ниже 50 на этапе «отклик»: М. Петрова (48) — нет опыта в нефтехимии. Рекомендую отказ с причиной.', '<span>ниже 50 <b>4</b></span>'),
      sugg: ['Кто сильнее всех?', 'Собрать вопросы на интервью', 'Показать отказы']
    }
  };
  const HR_VIEW = { roles: ['Рекрутер', 'Нанимающий', 'HR-директор'], roleIndex: 0, widgets: [['Воронка найма', true], ['Риски найма', true], ['Вакансии', true], ['Интервью', true], ['Ассистент', true]] };

  function overview() {
    const kpiHtml = D.kpi.map((k) => W.kpi(k.label, k.value, '', k.note, k.tone)).join('');
    const vac = D.vacancies.slice().sort((a, b) => b.daysOpen - a.daysOpen).slice(0, 4);
    const vacRows = vac.map((v) => `
      <div class="cw-tr" style="grid-template-columns:minmax(0,1.4fr) 74px 62px 74px">
        <span class="nm" style="display:block"><b>${v.title}</b><em style="display:block;font-style:normal;font-weight:400;font-size:10.5px;color:var(--dim)">${v.dept} · ${v.city}</em></span>
        <span class="r" style="color:${v.daysOpen > 45 ? 'var(--red)' : 'var(--muted)'}">${v.daysOpen} дн</span>
        <span class="r">${v.found} / ${v.target}</span>
        <span><span class="cw-badge ${v.priority === 'высокий' ? 'alarm' : v.priority === 'средний' ? 'warn' : ''}">${v.priority}</span></span>
      </div>`).join('');

    const signals = [
      { s: 93, t: 'alarm', title: 'Финалист ждёт оффер, конкурент активен', meta: 'закрытие на 2 недели раньше · сегодня' },
      { s: 90, t: 'warn', title: 'Вакансия 45 дней без финалистов', meta: 'срыв квартального плана · 12.12' },
      { s: 87, t: 'acc', title: '18 резюме без ответа с 02.12', meta: 'задержка 6 дней · 09.12' },
      { s: 85, t: 'warn', title: 'Оффер ниже рынка на 12%', meta: 'риск отказа 40% · 10.12' }
    ].map((x) => `<div class="cw-signal ${x.t}"><div class="sh"><b>${x.title}</b><span class="sc">${x.s}</span></div><div class="tx">${x.meta}</div></div>`).join('');

    const ivs = D.interviews.slice().sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).slice(0, 3).map((iv) => `
      <div class="cw-lrow col"><div class="top"><span class="nm">${iv.candidate}</span><span class="gap"></span><span class="vl">${iv.date.slice(8, 10)}.${iv.date.slice(5, 7)} · ${iv.time}</span></div><div class="sub">${iv.role} · ${iv.type} · ${iv.interviewer}</div></div>`).join('');

    return `
    <div class="cw" data-theme="light">
      ${W.rail(W.RAIL_HR, 'overview', 'ОР')}
      <div class="cw-shell">
        ${W.top('HR · Найм · Обзор')}
        <div class="cw-body">
          <main class="cw-main">
            <div class="cw-head">
              <div><h1>Обзор найма</h1><p>10 открытых вакансий · 30 кандидатов в воронке · ${D.meta.period}</p></div>
              <div class="cw-head-r">
                <button class="cw-chip">${ic('user', 13)} Роль: <b>Рекрутер</b> ${ic('chevDown', 12)}</button>
                <button class="cw-chip">${ic('ppr', 13)} ${D.meta.period}</button>
                <button class="cw-btn ghost sm">${ic('tune', 13)} Настроить вид</button>
                <button class="cw-btn primary sm">${ic('plus', 13)} Создать вакансию</button>
              </div>
            </div>
            ${TABS('overview')}
            ${HR_FILTERS('<div class="cw-seg"><button class="on">Этапы</button><button>Источники</button></div>')}
            <div class="cw-kpis k6">${kpiHtml}</div>
            <div class="cw-grid">
              <div class="s8 cw-col">
                ${W.w('Воронка найма', funnelHTML(false) , { sub: '5 этапов', f: `<span>Узкое место: скрининг → интервью · 43% перехода</span><a class="cw-link">К воронке →</a>` })}
                ${W.w('Вакансии с наибольшим сроком', `<div class="cw-table"><div class="cw-tr head" style="grid-template-columns:minmax(0,1.4fr) 74px 62px 74px"><span>Вакансия</span><span class="r">открыта</span><span class="r">найдено</span><span>приоритет</span></div>${vacRows}</div>`, { sub: 'открытых 10', f: '<span>Данные — демо-слой найма</span><a class="cw-link">Все вакансии →</a>' })}
              </div>
              <div class="s4 cw-col">
                ${W.w('Риски найма', `<div class="cw-signals">${signals}</div>`, { h: '<span class="cw-chip" style="padding:2px 7px">1 аларм</span>', f: '<span>По сигналам советника</span><a class="cw-link">Все сигналы →</a>' })}
                ${W.w('Интервью', `<div class="cw-list">${ivs}</div>`, { sub: 'ближайшие', f: '<span>10 интервью за период</span><a class="cw-link">Календарь →</a>' })}
              </div>
            </div>
          </main>
          ${W.sheetAI(HR_AI.overview)}
        </div>
      </div>
    </div>`;
  }

  function funnel() {
    const src = D.sources.slice().sort((a, b) => b.count - a.count).map((s) => `
      <div class="cw-lrow col">
        <div class="top"><span class="nm">${s.source}</span><span class="gap"></span><span class="vl"><b>${s.hired}</b> найм · ${s.count} откл.</span></div>
        <div class="cw-prog"><i class="accent" style="width:${(s.count / 168 * 100).toFixed(0)}%"></i></div>
      </div>`).join('');
    const SHORT = { 'ожидания по зарплате': 'зарплата', 'нет отраслевого опыта': 'опыт', 'не прошёл техническое': 'техтест', 'контроффер': 'контроффер', 'не вышел на связь': 'не отвечает', 'не подходит график': 'график' };
    const reject = D.rejections.map((r) => ({ label: SHORT[r.reason] || r.reason, value: r.count }));
    const rejChart = C.barsV({ rows: reject, w: 660, h: 176, pad: { l: 34, r: 8, t: 20, b: 30 }, barWidth: 34, yFmt: (v) => F0(v), valFmt: (v) => F0(v), ticks: 3 });
    const stageRows = stages.slice().reverse().map((s) => `
      <div class="cw-lrow"><span class="nm">${s}</span><span class="gap"></span><div style="width:120px"><div class="cw-prog"><i class="accent" style="width:${(stageCount(s) / Math.max(...stages.map(stageCount)) * 100).toFixed(0)}%"></i></div></div><span class="vl" style="width:26px;text-align:right"><b>${stageCount(s)}</b></span></div>`).join('');
    function F0(v) { return String(Math.round(v)); }
    return `
    <div class="cw" data-theme="light">
      ${W.rail(W.RAIL_HR, 'funnel', 'ОР')}
      <div class="cw-shell">
        ${W.top('HR · Найм · Воронка')}
        <div class="cw-body">
          <main class="cw-main">
            <div class="cw-head">
              <div><h1>Воронка и источники</h1><p>312 откликов → 11 офферов · конверсия 3,5% · ${D.meta.period}</p></div>
              <div class="cw-head-r">
                <button class="cw-chip">${ic('user', 13)} Роль: <b>HR-директор</b> ${ic('chevDown', 12)}</button>
                <button class="cw-btn ghost sm">${ic('download', 13)} Экспорт</button>
                <button class="cw-btn primary sm">${ic('plus', 13)} Создать вакансию</button>
              </div>
            </div>
            ${TABS('funnel')}
            ${HR_FILTERS('<div class="cw-seg"><button class="on">Кандидаты</button><button>Конверсия</button></div>')}
            <div class="cw-kpis k4">
              ${W.kpi('Откликов', '312', '', 'за период · 5 источников')}
              ${W.kpi('Дошли до интервью', '64', '', '148 скринингов · 43%')}
              ${W.kpi('Офферов', '11', '', 'конверсия 3,5% против цели 4%', 'warn')}
              ${W.kpi('Time-to-hire', '34', 'дн', 'медиана по офферам', 'warn')}
            </div>
            <div class="cw-grid">
              <div class="s7 cw-col">
                ${W.w('Воронка по этапам', funnelHTML(true), { sub: '312 → 11', f: '<span>Узкое место: скрининг → интервью · теряем 57%</span><a class="cw-link">Разобрать этап →</a>' })}
                ${W.w('Причины отказов', `<div class="cw-chartpad">${rejChart}</div>`, { sub: '77 отказов', f: '<span>Зарплатные ожидания — 24 из 77</span><a class="cw-link">Все причины →</a>' })}
              </div>
              <div class="s5 cw-col">
                ${W.w('Источники', `<div class="cw-list">${src}</div>`, { sub: '5 каналов', f: '<span>Агентство: 480 тыс ₽ на 2 найма</span><a class="cw-link">Стоимость найма →</a>' })}
                ${W.w('Кандидаты по этапам', `<div class="cw-list">${stageRows}</div>`, { sub: '30 активных', f: '<span>Демо-слой найма</span><a class="cw-link">К кандидатам →</a>' })}
              </div>
            </div>
          </main>
          ${W.sheetAI(HR_AI.funnel)}
        </div>
      </div>
    </div>`;
  }

  function candidates() {
    const list = D.candidates.slice().sort((a, b) => b.score - a.score).slice(0, 12);
    const sel = D.candidates.find((c) => c.id === 'C-400') || list[0];
    const rows = list.map((c) => `
      <div class="cw-tr${c.id === sel.id ? ' sel' : ''}" style="grid-template-columns:minmax(0,1.05fr) minmax(0,1.05fr) 74px 44px 92px 66px">
        <span class="nm">${c.name}</span>
        <span style="font-size:11.5px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${c.role}</span>
        <span><span class="cw-badge ${c.stage === 'оффер' ? 'ok' : c.stage === 'отклик' ? '' : 'neutral'}">${c.stage}</span></span>
        <span class="r">${c.daysInStage}</span>
        <span class="cw-hb"><u><i class="${c.score >= 75 ? '' : c.score >= 55 ? 'warn' : 'alarm'}" style="width:${c.score}%"></i></u><span style="width:20px">${c.score}</span></span>
        <span><span class="cw-badge ${c.risk === 'высокий' ? 'alarm' : c.risk === 'средний' ? 'warn' : 'ok'}">${c.risk}</span></span>
      </div>`).join('');
    return `
    <div class="cw" data-theme="light">
      ${W.rail(W.RAIL_HR, 'candidates', 'ОР')}
      <div class="cw-shell">
        ${W.top('HR · Найм · Кандидаты')}
        <div class="cw-body">
          <main class="cw-main">
            <div class="cw-head">
              <div><h1>Кандидаты</h1><p>30 активных кандидатов · 10 вакансий · ${D.meta.period}</p></div>
              <div class="cw-head-r">
                <button class="cw-chip">${ic('user', 13)} Роль: <b>Рекрутер</b> ${ic('chevDown', 12)}</button>
                <button class="cw-btn ghost sm">${ic('download', 13)} Экспорт</button>
                <button class="cw-btn primary sm">${ic('ppr', 13)} Назначить интервью</button>
              </div>
            </div>
            ${TABS('candidates')}
            <div class="cw-filters">
              <div class="cw-seg"><button class="on">Все 30</button><button>Отклик 10</button><button>Скрининг 6</button><button>Интервью 5</button><button>Финал 5</button><button>Оффер 4</button></div>
              <button class="cw-filter">Источник: <b>Все</b> ${ic('chevDown', 12)}</button>
              <button class="cw-filter">Риск: <b>Все</b> ${ic('chevDown', 12)}</button>
              <div class="sp"></div>
              <button class="cw-filter">${ic('filter', 13)} Сортировка: <b>скоринг ↓</b></button>
            </div>
            <div class="cw-kpis k4">
              ${W.kpi('Кандидатов', String(D.candidates.length), '', 'активные в воронке')}
              ${W.kpi('Средний скоринг', String(avgScore), '', 'по 30 кандидатам', avgScore >= 60 ? 'ok' : 'warn')}
              ${W.kpi('Высокий риск', String(highRisk), '', 'нужен контроль', 'alarm')}
              ${W.kpi('Офферов', String(offers), '', 'ждут решения', 'ok')}
            </div>
            <div class="cw-grid">
              <div class="s8 cw-col">
                ${W.w('Кандидаты · топ по скорингу', `<div class="cw-table"><div class="cw-tr head" style="grid-template-columns:minmax(0,1.05fr) minmax(0,1.05fr) 74px 44px 92px 66px"><span>Кандидат</span><span>Вакансия</span><span>Этап</span><span class="r">дней</span><span>скоринг</span><span>риск</span></div>${rows}</div>`, { h: '<div class="cw-seg"><button class="on">Топ-12</button><button>Все 30</button></div>', f: '<span>30 кандидатов · 10 вакансий · данные демо-слоя найма</span><a class="cw-link">Открыть воронку →</a>' })}
              </div>
              <div class="s4 cw-col">
                ${W.w('Профиль кандидата', `
                  <div class="cw-profile">
                    <div class="ph"><span class="pf-av">АИ</span><div><b>${sel.name}</b><span>${sel.role} · ${sel.city}</span></div></div>
                    <div class="score"><div><span class="lbl">Скоринг</span><div class="v">${sel.score}<small>/ 100</small></div></div><span class="cw-badge ${sel.risk === 'высокий' ? 'alarm' : sel.risk === 'средний' ? 'warn' : 'ok'}">риск: ${sel.risk}</span></div>
                    <div class="cw-fields">
                      <div><span>Этап</span><b>${sel.stage} · ${sel.daysInStage} дн</b></div>
                      <div><span>Вакансия</span><b>${sel.vacancy} · ${sel.role}</b></div>
                      <div><span>Вилка</span><b>${sel.salary}</b></div>
                      <div><span>Источник</span><b>${sel.source}</b></div>
                      <div><span>Интервьюеры</span><b>${sel.interviewers}</b></div>
                    </div>
                    <div class="note">${sel.note}</div>
                    <div class="acts"><button class="cw-btn sm">${ic('ppr', 13)} Интервью</button><button class="cw-btn primary sm">${ic('check', 13)} Оффер</button></div>
                  </div>`, { sub: sel.id, f: '<span>Из таблицы: выбран А. Иванов</span><a class="cw-link">Открыть в агентстве →</a>' })}
              </div>
            </div>
          </main>
          ${W.sheetAI(HR_AI.candidates)}
        </div>
      </div>
    </div>`;
  }

  window.SCREENS.hr = { overview, funnel, candidates };
})();
