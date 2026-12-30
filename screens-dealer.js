/* Пульт коммерческого директора — интерактивные экраны в стиле A+C (cortex-work) */
window.SCREENS = window.SCREENS || {};
(function () {
  const D = window.DEALER_DATA, W = window.W, ic = window.ic, C = window.Charts, esc = W.esc;
  const st = () => window.ST.dealer;
  const F = {
    n: (v, d = 0) => Number(v).toLocaleString('ru-RU', { minimumFractionDigits: d, maximumFractionDigits: d }),
    num: (v, d = 1) => Number(v).toFixed(d).replace('.', ','),
    dec: (v, d = 2) => Number(v).toFixed(d).replace('.', ',')
  };
  const TABS = (active) => W.tabs([
    { label: 'Пульт', nav: 'overview', on: active === 'overview' },
    { label: 'Деньги и касса', nav: 'money', on: active === 'money' },
    { label: 'Склад и товары', nav: 'stock', on: active === 'stock' },
    { label: 'Клиенты', c: D.clients.length, nav: 'clients', on: active === 'clients' },
    { label: 'Команда', c: D.team.length, nav: 'team', on: active === 'team' },
    { label: 'Доставка', nav: 'logistics', on: active === 'logistics' }
  ], 'dealer', '<span class="dot"></span> обновлено 14:32');

  const AI = Object.fromEntries((D.agent.answers || []).map((a) => [a.q, a.a]));
  const aiAns = (q) => AI[q] || D.agent.answers[0].a;

  const weeksSubset = () => {
    const p = st().period;
    if (p === '1–14 нояб') return D.weeks.slice(0, 2);
    if (p === '15–30 нояб') return D.weeks.slice(2);
    return D.weeks;
  };
  const teamPct = (t) => t.fact / t.plan * 100;
  const filteredTeam = () => {
    const f = st().teamFilter;
    if (f === 'Топ-3 отставших') return D.team.slice().sort((a, b) => teamPct(a) - teamPct(b)).slice(0, 3);
    if (f === 'Выше 90%') return D.team.filter((t) => teamPct(t) >= 90);
    return D.team;
  };
  const filteredAlerts = () => st().signals === 'Только алармы' ? D.alerts.filter((a) => a.tone === 'alarm') : D.alerts;
  const filteredGoods = () => D.goods.filter((g) => {
    const gr = st().group;
    const groupOk = gr === 'Все' || (gr === 'Кирпич' ? g.group.indexOf('Кирпич') === 0 : g.group.indexOf(gr) === 0);
    const sf = st().stockFilter;
    const stockOk = sf === 'Все' || (sf === 'Дефицит' && g.cover <= 14) || (sf === 'Затоваривание' && g.cover >= 45) || (sf === 'Норма' && g.cover > 14 && g.cover < 45);
    const mf = st().marginFilter;
    const marginOk = mf === 'Все' || (mf === '≥ 25%' && g.margin >= 25) || (mf === '< 20%' && g.margin < 20);
    return groupOk && stockOk && marginOk;
  });
  const forecastAdj = () => {
    const base = D.money.forecast.map((f) => f.v);
    const sc = st().scenario;
    if (sc === 'Собрать долг 60+') return base.map((v, i) => i >= 2 ? +(v + 6.8).toFixed(1) : v);
    if (sc === 'Перенести платёж') return base.map((v, i) => i >= 2 ? +(v + 8.4).toFixed(1) : v);
    return base;
  };
  const cash12 = () => forecastAdj()[2];
  const flowSeries = () => {
    const m = D.money;
    if (st().segMoney === 'Недели') {
      const lab = ['01–10', '11–20', '21–30'];
      const half = [0, 1, 2].map((i) => ({
        label: lab[i],
        a: +(m.inflow[i * 2] + m.inflow[i * 2 + 1]).toFixed(1),
        b: +(Math.abs(m.outflow[i * 2]) + Math.abs(m.outflow[i * 2 + 1])).toFixed(1)
      }));
      return { labels: lab, inflow: half.map((x) => x.a), outflowAbs: half.map((x) => x.b) };
    }
    return { labels: m.labels, inflow: m.inflow, outflowAbs: m.outflow.map(Math.abs) };
  };

  function overview() {
    const ws = weeksSubset();
    const rev = ws.reduce((s, w) => s + w.rev, 0), plan = ws.reduce((s, w) => s + w.plan, 0);
    const kpiHtml = D.kpis.map((k, i) => {
      let value = k.value, note = k.note, tone = k.tone;
      if (i === 0 && st().period !== 'Все недели') { value = F.num(rev, 1) + ' млн ₽'; note = 'план ' + F.num(plan, 0) + ' млн · ' + st().period; }
      if (i === 5) { const c = cash12(); value = (c < 0 ? '−' + F.num(Math.abs(c), 1) : F.num(c, 1)) + ' млн ₽'; note = st().scenario === 'Базовый' ? k.note : 'сценарий: ' + st().scenario; tone = c < 0 ? 'alarm' : 'ok'; }
      return W.kpi(k.label, value, '', note, tone);
    }).join('');
    const chart = st().segOverview === 'Каналы'
      ? C.barsV({ rows: D.channels.map((c) => ({ label: c.label.split(/[(,]/)[0].trim(), value: c.value })), w: 690, h: 150, pad: { l: 34, r: 8, t: 20, b: 28 }, barWidth: 40, yFmt: (v) => F.num(v, 0), valFmt: (v) => F.num(v, 1), ticks: 3 })
      : C.barsPair({ rows: ws.map((w) => ({ label: w.w, a: w.rev, b: w.plan })), w: 690, h: 150, pad: { l: 36, r: 8, t: 20, b: 26 }, colorA: 'var(--accent)', colorB: 'var(--c-unalloc)', labelA: 'факт', labelB: 'план', valFmt: (v) => F.num(v, 1), comboLabels: true, ticks: 3 });
    const goodsList = filteredGoods();
    const goods = goodsList.map((g) => `
      <div class="cw-tr click" data-modal="good" data-id="${esc(g.group)}" style="grid-template-columns:minmax(0,1.5fr) 66px 46px 78px 56px">
        <span class="nm" style="display:block"><b>${esc(g.group)}</b></span>
        <span class="r">${F.num(g.rev, 1)}</span>
        <span class="r">${g.share}%</span>
        <span><span class="cw-badge ${g.cover <= 14 ? 'alarm' : g.cover >= 45 ? 'warn' : ''}">${g.cover} дн</span></span>
        <span class="r">${F.num(g.margin, 1)}%</span>
      </div>`).join('') || '<div class="cw-note" style="padding:12px 8px">Нет групп под фильтр</div>';
    const signals = filteredAlerts().slice(0, 4).map((a, i) => `
      <div class="cw-signal click ${a.tone === 'alarm' ? 'alarm' : 'warn'}" data-modal="alert" data-idx="${D.alerts.indexOf(a)}"><div class="sh"><b>${esc(a.title)}</b></div><div class="tx">${esc(a.text)}</div></div>`).join('') || '<div class="cw-note" style="padding:6px 0">Нет сигналов под фильтр</div>';
    const team = filteredTeam().map((t) => ({ ...t, pct: teamPct(t) })).sort((a, b) => a.pct - b.pct).slice(0, 3).map((t) => `
      <div class="cw-lrow col click" data-modal="member" data-id="${esc(t.name)}">
        <div class="top"><span class="nm">${esc(t.name)}<em>${esc(t.role)}</em></span><span class="gap"></span><span class="vl"><b>${F.num(t.fact, 1)}</b> / ${t.plan} млн · ${F.num(t.pct, 0)}%</span></div>
        <div class="cw-prog"><i class="${t.pct < 75 ? 'alarm' : t.pct < 92 ? 'warn' : 'ok'}" style="width:${Math.min(100, t.pct).toFixed(0)}%"></i></div>
      </div>`).join('') || '<div class="cw-note" style="padding:6px 0">Нет менеджеров под фильтр</div>';
    const tf = filteredTeam();
    const ans1 = aiAns('Что будет с кассой 12 декабря?');
    return `
    <div class="cw" data-theme="${window.ST.theme}">
      ${W.rail(W.RAIL_DEALER, 'overview', 'КД', 'dealer')}
      <div class="cw-shell">
        ${W.top('Пульт коммерческого · Обзор', 'dealer')}
        <div class="cw-body">
          <main class="cw-main">
            <div class="cw-head">
              <div><h1>Пульт коммерческого директора</h1><p>${D.meta.brand} · выручка, маржа, деньги и склад · ${D.meta.period}</p></div>
              <div class="cw-head-r">
                ${W.chip(ic('user', 13) + ' Роль: <b>' + esc(st().role) + '</b>', 'dealer.role')}
                <button class="cw-btn ghost sm" data-set="dealer.sheet=view">${ic('tune', 13)} Настроить вид</button>
                <button class="cw-btn primary sm" data-modal="summary">${ic('file', 13)} Собрать сводку</button>
              </div>
            </div>
            ${TABS('overview')}
            <div class="cw-filters">
              ${W.filter('Период', st().period === 'Все недели' ? 'Все недели' : st().period, 'dealer.period')}
              ${W.filter('Команда', st().teamFilter, 'dealer.teamFilter')}
              ${W.filter('Сигналы', st().signals, 'dealer.signals')}
              <div class="sp"></div>
              ${W.seg(['Недели', 'Каналы'], st().segOverview, 'dealer.segOverview')}
            </div>
            <div class="cw-kpis k6">${kpiHtml}</div>
            <div class="cw-grid">
              <div class="s8 cw-col">
                ${st().segOverview === 'Каналы'
                  ? W.w('Каналы · выручка, млн ₽', `<div class="cw-chartpad">${chart}</div>`, { sub: '6 каналов', f: '<span>Шоурумы — лучшая конверсия 24,1%</span><a class="cw-link" data-set="dealer.segOverview=Недели">К неделям →</a>' })
                  : W.w('Выручка и план по неделям', `<div class="cw-legend2" style="margin-bottom:4px"><span><i style="background:var(--accent)"></i>факт</span><span><i style="background:var(--c-unalloc)"></i>план</span></div><div class="cw-chartpad">${chart}</div>`, { sub: 'млн ₽', f: `<span>Итог ${F.num(rev, 1)} · план ${F.num(plan, 0)} млн ₽ · ${st().period}</span><a class="cw-link" data-nav="dealer/money">К деньгам →</a>` })}
                ${W.w('Товарные группы', `<div class="cw-table"><div class="cw-tr head" style="grid-template-columns:minmax(0,1.5fr) 66px 46px 78px 56px"><span>Группа</span><span class="r">выручка</span><span class="r">доля</span><span>покрытие</span><span class="r">маржа</span></div>${goods}</div>`, { sub: 'млн ₽ · ' + goodsList.length + ' групп', f: '<span>Покрытие: ≤ 14 дн — дефицит, ≥ 45 дн — затоваривание</span><a class="cw-link" data-nav="dealer/stock">Склад и товары →</a>' })}
              </div>
              <div class="s4 cw-col">
                ${W.w('Сигналы дня', `<div class="cw-signals">${signals}</div>`, { h: `<span class="cw-chip" style="padding:2px 7px">${filteredAlerts().filter((a) => a.tone === 'alarm').length} аларма</span>`, f: `<span>${filteredAlerts().length} сигналов</span><a class="cw-link" data-modal="signals">Все сигналы →</a>` })}
                ${W.w('Команда · выполнение плана', `<div class="cw-list">${team}</div>`, { sub: tf.length + ' менеджеров', f: `<span>План ${F.n(tf.reduce((s, t) => s + t.plan, 0))} млн ₽ · факт ${F.num(tf.reduce((s, t) => s + t.fact, 0), 1)} млн ₽</span><a class="cw-link" data-nav="dealer/team">Вся команда →</a>` })}
              </div>
            </div>
          </main>
          ${W.sheetAI({
            domain: 'dealer', screen: 'overview',
            chat: W.bubbleAI(ans1.slice(0, 230) + (ans1.length > 230 ? '…' : ''), '<span>касса 12.12 <b>−4,2 млн</b></span><span>дебиторка <b>41,2 млн</b></span><span>просрочено <b>13,1 млн</b></span>') +
              W.bubbleMe('Где мы теряем маржу?') +
              W.bubbleAI((AI['Где мы теряем маржу?'] || '').slice(0, 230) + '…', '<span>стройобъекты <b>18,9%</b></span><span>подрядчики <b>24,6%</b></span>'),
            sugg: D.agent.questions,
            input: 'Спросите про деньги, склад, команду или доставку…'
          })}
        </div>
      </div>
    </div>`;
  }

  function money() {
    const m = D.money;
    const fc = forecastAdj();
    const c12 = fc[2];
    const fs = flowSeries();
    const forecast = C.line({
      values: fc, labels: m.forecast.map((f) => f.d), w: 700, h: 142, pad: { l: 40, r: 14, t: 12, b: 22 },
      yMin: -6, yMax: 18, ticksList: [-5, 0, 5, 10, 15], yFmt: (v) => F.num(v, 0), color: c12 < 0 ? 'var(--accent)' : 'var(--green)', area: false,
      markerIndex: 2, threshold: { value: 0, label: '0' }, lastDot: true, areaOpacity: 0
    });
    const flows = C.barsPair({
      rows: fs.labels.map((l, i) => ({ label: l, a: fs.inflow[i], b: fs.outflowAbs[i] })), w: 700, h: 128, pad: { l: 34, r: 8, t: 20, b: 26 },
      colorA: 'var(--ink)', colorB: 'var(--accent)', labelA: 'приток', labelB: 'отток', valFmt: (v) => F.num(v, 1), ticks: 3
    });
    const aging = m.aging.map((a) => `
      <div class="cw-lrow col">
        <div class="top"><span class="nm">${esc(a.label)}</span><span class="gap"></span><span class="vl"><b>${F.num(a.value, 1)}</b> млн ₽</span></div>
        <div class="cw-prog"><i class="${a.tone === 'alarm' ? 'alarm' : a.tone === 'warn' ? 'warn' : a.tone === 'ok' ? 'ok' : ''}" style="width:${(a.value / 18.4 * 100).toFixed(0)}%"></i></div>
      </div>`).join('');
    const debtors = m.debtors.filter((d) => st().debtorFilter === 'Все' || d.days > 60).slice(0, 2).map((d) => `
      <div class="cw-lrow col click" data-modal="debtor" data-id="${esc(d.name)}">
        <div class="top"><span class="nm">${esc(d.name)}<em>${esc(d.manager)}</em></span><span class="gap"></span><span class="vl"><b>${F.num(d.sum, 1)}</b> млн</span></div>
        <div class="sub">${d.days} дн · ${esc(d.note)}</div>
      </div>`).join('');
    const usedPct = m.credit.used / m.credit.limit * 100;
    const scenNote = { 'Базовый': 'базовый сценарий', 'Собрать долг 60+': '+6,8 млн долгов до 12.12', 'Перенести платёж': '+8,4 млн, платёж перенесён' };
    return `
    <div class="cw" data-theme="${window.ST.theme}">
      ${W.rail(W.RAIL_DEALER, 'money', 'КД', 'dealer')}
      <div class="cw-shell">
        ${W.top('Пульт коммерческого · Деньги и касса', 'dealer')}
        <div class="cw-body">
          <main class="cw-main">
            <div class="cw-head">
              <div><h1>Деньги и касса</h1><p>Кассовый прогноз, дебиторка и кредитная линия · ноябрь–декабрь 2026</p></div>
              <div class="cw-head-r">
                ${W.chip(ic('user', 13) + ' Роль: <b>' + esc(st().role) + '</b>', 'dealer.role')}
                <button class="cw-btn ghost sm" data-csv="dealerForecast">${ic('download', 13)} Экспорт</button>
                <button class="cw-btn primary sm" data-modal="payment">${ic('check', 13)} Согласовать платёж</button>
              </div>
            </div>
            ${TABS('money')}
            <div class="cw-filters">
              ${W.filter('Сценарий', st().scenario, 'dealer.scenario')}
              ${W.filter('Должники', st().debtorFilter, 'dealer.debtorFilter')}
              <div class="sp"></div>
              ${W.seg(['Пятидневки', 'Недели'], st().segMoney, 'dealer.segMoney')}
            </div>
            <div class="cw-kpis k4">
              ${W.kpi('Дебиторка', '41,2', 'млн ₽', 'просрочено 13,1 млн · 6,8 — свыше 60 дней', 'warn')}
              ${W.kpi('Касса на 12.12', (c12 < 0 ? '−' + F.num(Math.abs(c12), 1) : F.num(c12, 1)), 'млн ₽', scenNote[st().scenario], c12 < 0 ? 'alarm' : 'ok')}
              ${W.kpi('Кредитная линия', '34,2 / 60', 'млн ₽', 'использовано 57% · ставка 17,5%')}
              ${W.kpi('Платёж 12.12', '8,4', 'млн ₽', 'тело кредита в тот же день', 'warn')}
            </div>
            <div class="cw-grid">
              <div class="s8 cw-col">
                ${W.w('Кассовый прогноз', `<div class="cw-chartpad">${forecast}</div>`, { sub: 'млн ₽ · декабрь · ' + st().scenario.toLowerCase(), f: `<span>12.12: ${c12 < 0 ? 'кассовый разрыв ' + F.num(c12, 1) + ' млн ₽' : 'профицит +' + F.num(c12, 1) + ' млн ₽'}</span><a class="cw-link" data-modal="scenarioHelp">Сценарии →</a>` })}
                ${W.w('Притоки и оттоки · ' + (st().segMoney === 'Недели' ? 'по неделям' : 'по пятидневкам'), `<div class="cw-legend2" style="margin-bottom:4px"><span><i style="background:var(--ink)"></i>приток</span><span><i style="background:var(--accent)"></i>отток</span></div><div class="cw-chartpad">${flows}</div>`, { sub: 'млн ₽ · ноябрь', f: `<span>Сальдо ноября: +${F.num(m.inflow.reduce((a, b) => a + b, 0) - m.outflow.reduce((a, b) => a + Math.abs(b), 0), 1)} млн ₽</span><a class="cw-link" data-modal="calendar">Платёжный календарь →</a>` })}
              </div>
              <div class="s4 cw-col">
                ${W.w('Возраст дебиторки', `<div class="cw-list">${aging}</div>`, { sub: 'млн ₽', f: '<span>Просрочено 13,1 млн ₽ (31+ дней)</span><a class="cw-link" data-nav="dealer/clients">К должникам →</a>' })}
                ${W.w('Кредитная линия', `
                  <div class="cw-bigrow"><div><span class="k">Использовано</span><div class="v">${F.num(m.credit.used, 1)}<small>из ${m.credit.limit} млн ₽</small></div></div><div style="margin-left:auto;text-align:right"><span class="k">Ставка</span><div class="v">17,5<small>%</small></div></div></div>
                  <div class="cw-prog" style="margin-top:8px"><i class="accent" style="width:${usedPct.toFixed(0)}%"></i></div>
                  <div class="cw-fields" style="margin-top:6px"><div><span>Платёж 12.12</span><b>8,4 млн ₽</b></div><div><span>Свободно</span><b>25,8 млн ₽</b></div></div>`, { sub: 'лимит 60 млн' })}
                ${W.w('Крупные должники', `<div class="cw-list">${debtors}</div>`, { sub: 'топ-2', f: '<span>6,8 млн свыше 60 дней</span><a class="cw-link" data-modal="allDebtors">Все должники →</a>' })}
              </div>
            </div>
          </main>
          ${W.sheetAI({
            domain: 'dealer', screen: 'money',
            chat: W.bubbleAI('Кассовый прогноз: <b>12.12 — минус 4,2 млн ₽</b>. Платёж по кредитной линии 8,4 млн в тот же день. Закрывают 6,8 млн старых долгов (60+ дней).', '<span>12.12 <b>−4,2 млн</b></span><span>долги 60+ <b>6,8 млн</b></span><span>платёж <b>8,4 млн</b></span>') +
              W.bubbleMe('Кого спросить про долги?') +
              W.bubbleAI('Топ-должник — ООО «МастерСтрой»: 6,8 млн, 62 дня, акт не подписан, спор по объёму партии. Менеджер — Дмитрий С.', '<span>МастерСтрой <b>6,8 млн</b></span><span>62 дня</span>'),
            sugg: ['Что будет с кассой 12 декабря?', 'Кто из менеджеров недотягивает?', 'Где мы теряем маржу?']
          })}
        </div>
      </div>
    </div>`;
  }

  function stock() {
    const goods = filteredGoods();
    const byTurn = st().segStock === 'Оборот';
    const rows = goods.map((g) => `
      <div class="cw-tr click" data-modal="good" data-id="${esc(g.group)}" style="grid-template-columns:minmax(0,1.5fr) 62px 44px 92px 56px 52px">
        <span class="nm" style="display:block"><b>${esc(g.group)}</b></span>
        <span class="r">${F.num(g.rev, 1)}</span>
        <span class="r">${g.share}%</span>
        <span class="r">${F.n(g.stock)} <span style="color:var(--dim);font-size:9.5px">${esc(g.unit)}</span></span>
        <span><span class="cw-badge ${g.cover <= 14 ? 'alarm' : g.cover >= 45 ? 'warn' : ''}">${byTurn ? g.days : g.cover} дн</span></span>
        <span class="r">${F.num(g.margin, 1)}%</span>
      </div>`).join('') || '<div class="cw-note" style="padding:12px 8px">Нет групп под фильтр</div>';
    const facs = D.factories.map((f) => `
      <div class="cw-lrow col click" data-modal="factory" data-id="${esc(f.name)}">
        <div class="top"><span class="nm">${esc(f.name)}</span><span class="gap"></span><span class="vl">${f.price}% цены</span></div>
        <div class="sub">${esc(f.group)} · плечо ${esc(f.lead)} · ${esc(f.reliability)}</div>
      </div>`).join('');
    const chans = D.channels.map((c) => `
      <div class="cw-lrow click" data-modal="channel" data-id="${esc(c.label)}"><span class="nm">${esc(c.label)}<em>${esc(c.note)}</em></span><span class="gap"></span><span class="vl"><b>${F.num(c.value, 1)}</b> млн · ${F.num(c.conv, 1)}%</span></div>`).join('');
    const gsb = D.goods[0];
    return `
    <div class="cw" data-theme="${window.ST.theme}">
      ${W.rail(W.RAIL_DEALER, 'stock', 'КД', 'dealer')}
      <div class="cw-shell">
        ${W.top('Пульт коммерческого · Склад и товары', 'dealer')}
        <div class="cw-body">
          <main class="cw-main">
            <div class="cw-head">
              <div><h1>Склад и товары</h1><p>Остатки, покрытие и заводы · ${D.meta.period}</p></div>
              <div class="cw-head-r">
                ${W.chip(ic('user', 13) + ' Роль: <b>' + esc(st().role) + '</b>', 'dealer.role')}
                <button class="cw-btn ghost sm" data-csv="dealerGoods">${ic('download', 13)} Экспорт</button>
                <button class="cw-btn primary sm" data-modal="factoryOrder">${ic('plus', 13)} Заявка заводу</button>
              </div>
            </div>
            ${TABS('stock')}
            <div class="cw-filters">
              ${W.filter('Группа', st().group, 'dealer.group')}
              ${W.filter('Склад', st().stockFilter, 'dealer.stockFilter')}
              ${W.filter('Маржа', st().marginFilter, 'dealer.marginFilter')}
              <div class="sp"></div>
              ${W.seg(['Покрытие', 'Оборот'], st().segStock, 'dealer.segStock')}
            </div>
            <div class="cw-kpis k4">
              ${W.kpi('Склад', '87,4', 'млн ₽', 'оборачиваемость 23 дня')}
              ${W.kpi('Дефицит ГСБ', F.n(gsb.stock), 'поддонов', 'покрытие ' + gsb.cover + ' дн · заказы 11 000', 'alarm')}
              ${W.kpi('Затоваривание', F.n(D.goods[1].stock), 'тыс. шт', 'кирпич · ' + D.goods[1].days + ' день оборота', 'warn')}
              ${W.kpi('Групп в фильтре', String(goods.length), '', 'из ' + D.goods.length + ' в ассортименте')}
            </div>
            <div class="cw-grid">
              <div class="s8 cw-col">
                ${W.w('Товарные группы', `<div class="cw-table"><div class="cw-tr head" style="grid-template-columns:minmax(0,1.5fr) 62px 44px 92px 56px 52px"><span>Группа</span><span class="r">выручка</span><span class="r">доля</span><span class="r">склад</span><span>${byTurn ? 'оборот' : 'покрытие'}</span><span class="r">маржа</span></div>${rows}</div>`, { sub: 'млн ₽ · ' + goods.length + ' групп', f: `<span>Покрытие: ≤ 14 дн — дефицит, ≥ 45 дн — затоваривание · сейчас: ${byTurn ? 'оборот' : 'покрытие'}</span><a class="cw-link" data-modal="signals">К сигналам →</a>` })}
                ${W.w('Каналы продаж', `<div class="cw-list">${chans}</div>`, { sub: 'выручка · конверсия' })}
              </div>
              <div class="s4 cw-col">
                ${W.w('Заводы-поставщики', `<div class="cw-list">${facs}</div>`, { sub: D.factories.length + ' заводов', f: '<span>Цена — % от базовой</span><button class="cw-link" data-modal="factoryOrder">Заявка →</button>' })}
              </div>
            </div>
          </main>
          ${W.sheetAI({
            domain: 'dealer', screen: 'stock',
            chat: W.bubbleAI('Дефицит ГСБ: заказы на <b>11 000 поддонов</b>, на складе 1 840, покрытие 12 дней. Завод даёт 21 день — нужна предоплата или альтернативный завод.', '<span>заказы <b>11 000</b></span><span>склад <b>1 840</b></span><span>покрытие <b>12 дн</b></span>') +
              W.bubbleMe('Что делать с кирпичом?') +
              W.bubbleAI((AI['Что делать с кирпичом на складе?'] || '').slice(0, 230) + '…', '<span>склад <b>14 200</b></span><span>оборот <b>61 дн</b></span>'),
            sugg: ['Что делать с кирпичом на складе?', 'Что будет с кассой 12 декабря?', 'Где мы теряем маржу?']
          })}
        </div>
      </div>
    </div>`;
  }

  function clients() {
    const segs = Array.from(new Set(D.clients.map((c) => c.segment)));
    const list = D.clients.filter((c) => st().clientSeg === 'Все' || c.segment === st().clientSeg).slice();
    const sort = st().clientSort;
    if (sort === 'маржа ↓') list.sort((a, b) => b.margin - a.margin);
    else if (sort === 'тренд ↓') list.sort((a, b) => b.trend - a.trend);
    else list.sort((a, b) => b.revenue - a.revenue);
    const rows = list.map((c) => `
      <div class="cw-tr click" data-modal="client" data-id="${esc(c.name)}" style="grid-template-columns:minmax(0,1.3fr) 110px 72px 62px 96px 64px">
        <span class="nm">${esc(c.name)}</span>
        <span style="font-size:11.5px;color:var(--muted)">${esc(c.segment)}</span>
        <span class="r">${F.num(c.revenue, 1)}</span>
        <span class="r">${F.num(c.margin, 1)}%</span>
        <span style="font-size:11px;color:var(--muted)">${esc(c.term)}</span>
        <span class="r" style="color:${c.trend >= 0 ? 'var(--green)' : 'var(--red)'}">${c.trend >= 0 ? '+' : ''}${c.trend}%</span>
      </div>`).join('') || '<div class="cw-note" style="padding:12px 8px">Нет клиентов под фильтр</div>';
    const segList = D.segments.map((s) => {
      const n = D.clients.filter((c) => c.segment.toLowerCase().indexOf(s.label.split(/[ ,]/)[0].toLowerCase()) === 0 || s.label.toLowerCase().indexOf(c.segment) >= 0).length;
      return '<div class="cw-lrow col"><div class="top"><span class="nm">' + esc(s.label) + '</span><span class="gap"></span><span class="vl"><b>' + F.num(s.value, 1) + '</b> млн · ' + F.num(s.margin, 1) + '%</span></div><div class="sub">' + esc(s.note) + '</div></div>';
    }).join('');
    const rev = list.reduce((s, c) => s + c.revenue, 0), avgM = list.length ? list.reduce((s, c) => s + c.margin, 0) / list.length : 0, grow = list.filter((c) => c.trend > 0).length;
    return `
    <div class="cw" data-theme="${window.ST.theme}">
      ${W.rail(W.RAIL_DEALER, 'clients', 'КД', 'dealer')}
      <div class="cw-shell">
        ${W.top('Пульт коммерческого · Клиенты', 'dealer')}
        <div class="cw-body">
          <main class="cw-main">
            <div class="cw-head">
              <div><h1>Клиенты</h1><p>${D.clients.length} ключевых клиентов · ${segs.length} сегмента · ноябрь 2026</p></div>
              <div class="cw-head-r">
                ${W.chip(ic('user', 13) + ' Роль: <b>' + esc(st().role) + '</b>', 'dealer.role')}
                <button class="cw-btn ghost sm" data-csv="dealerClients">${ic('download', 13)} Экспорт</button>
                <button class="cw-btn primary sm" data-modal="newClient">${ic('plus', 13)} Добавить клиента</button>
              </div>
            </div>
            ${TABS('clients')}
            <div class="cw-filters">
              ${W.filter('Сегмент', st().clientSeg, 'dealer.clientSeg')}
              <div class="sp"></div>
              ${W.filter('', sort, 'dealer.clientSort', 'filter')}
            </div>
            <div class="cw-kpis k4">
              ${W.kpi('Клиентов', String(list.length), '', st().clientSeg === 'Все' ? 'ключевые' : 'сегмент: ' + st().clientSeg)}
              ${W.kpi('Выручка', F.num(rev, 1), 'млн ₽', 'по выбранным клиентам')}
              ${W.kpi('Средняя маржа', F.num(avgM, 1), '%', 'взвешенно по списку')}
              ${W.kpi('Растут', String(grow), '', 'из ' + list.length + ' · тренд положительный', 'ok')}
            </div>
            <div class="cw-grid">
              <div class="s8 cw-col">
                ${W.w('Клиенты', `<div class="cw-table"><div class="cw-tr head" style="grid-template-columns:minmax(0,1.3fr) 110px 72px 62px 96px 64px"><span>Клиент</span><span>Сегмент</span><span class="r">выручка</span><span class="r">маржа</span><span>Условия</span><span class="r">тренд</span></div>${rows}</div>`, { sub: 'млн ₽', f: '<span>Клик по строке — карточка клиента</span><a class="cw-link" data-modal="allDebtors">Должники →</a>' })}
              </div>
              <div class="s4 cw-col">
                ${W.w('Сегменты', `<div class="cw-list">${segList}</div>`, { sub: 'выручка · маржа', f: '<span>Клик — фильтр по сегменту</span>' })}
              </div>
            </div>
          </main>
          ${W.sheetAI({
            domain: 'dealer', screen: 'clients',
            chat: W.bubbleAI('Крупнейший клиент — <b>ООО «СтройПрофи»</b>: 18,4 млн ₽, но маржа 16,2% — ниже средней. МастерСтрой: 12,1 млн ₽ и долг 6,8 млн (62 дня).', '<span>СтройПрофи <b>18,4 млн</b></span><span>маржа <b>16,2%</b></span>') +
              W.bubbleMe('Кого спросить про долги?') +
              W.bubbleAI('Топ-должник — ООО «МастерСтрой»: 6,8 млн, 62 дня, акт не подписан. Менеджер — Дмитрий С.', '<span>МастерСтрой <b>6,8 млн</b></span>'),
            sugg: ['Где мы теряем маржу?', 'Что будет с кассой 12 декабря?', 'Кто из менеджеров недотягивает?']
          })}
        </div>
      </div>
    </div>`;
  }

  function team() {
    const sort = st().teamSort;
    const list = D.team.slice().map((t) => ({ ...t, pct: teamPct(t) }));
    if (sort === 'план ↓') list.sort((a, b) => b.plan - a.plan);
    else if (sort === 'маржа ↓') list.sort((a, b) => b.margin - a.margin);
    else list.sort((a, b) => a.pct - b.pct);
    const plan = D.team.reduce((s, t) => s + t.plan, 0), fact = D.team.reduce((s, t) => s + t.fact, 0);
    const rows = list.map((t) => `
      <div class="cw-tr click" data-modal="member" data-id="${esc(t.name)}" style="grid-template-columns:minmax(0,1fr) minmax(0,1.1fr) 52px 56px minmax(100px,1fr) 56px 56px">
        <span class="nm">${esc(t.name)}</span>
        <span style="font-size:11.5px;color:var(--muted)">${esc(t.role)}</span>
        <span class="r">${t.plan}</span>
        <span class="r">${F.num(t.fact, 1)}</span>
        <span class="cw-hb"><u><i class="${t.pct < 75 ? 'alarm' : t.pct < 92 ? 'warn' : 'ok'}" style="width:${Math.min(100, t.pct).toFixed(0)}%"></i></u><span style="width:34px">${F.num(t.pct, 0)}%</span></span>
        <span class="r">${F.num(t.margin, 1)}%</span>
        <span class="r">${F.num(t.debt, 1)}</span>
      </div>`).join('');
    return `
    <div class="cw" data-theme="${window.ST.theme}">
      ${W.rail(W.RAIL_DEALER, 'team', 'КД', 'dealer')}
      <div class="cw-shell">
        ${W.top('Пульт коммерческого · Команда', 'dealer')}
        <div class="cw-body">
          <main class="cw-main">
            <div class="cw-head">
              <div><h1>Команда</h1><p>7 менеджеров · план ${F.n(plan)} млн ₽ · факт ${F.num(fact, 1)} млн ₽</p></div>
              <div class="cw-head-r">
                ${W.chip(ic('user', 13) + ' Роль: <b>' + esc(st().role) + '</b>', 'dealer.role')}
                <button class="cw-btn ghost sm" data-csv="dealerTeam">${ic('download', 13)} Экспорт</button>
                <button class="cw-btn primary sm" data-modal="teamPlan">${ic('check', 13)} Согласовать план</button>
              </div>
            </div>
            ${TABS('team')}
            <div class="cw-filters">
              ${W.filter('Сортировка', sort, 'dealer.teamSort', 'filter')}
              <button class="cw-chip" data-modal="member" data-id="Сергей М.">Сергей М. — риск плана</button>
              <div class="sp"></div>
              <span class="cw-tabs-r" style="margin:0"><span class="dot"></span> данные ноября</span>
            </div>
            <div class="cw-kpis k4">
              ${W.kpi('План', F.n(plan), 'млн ₽', '7 менеджеров')}
              ${W.kpi('Факт', F.num(fact, 1), 'млн ₽', 'выполнение ' + F.num(fact / plan * 100, 0) + '%')}
              ${W.kpi('Маржа средней', F.num(list.reduce((s, t) => s + t.margin, 0) / list.length, 1), '%', 'по команде')}
              ${W.kpi('Ниже 80%', String(list.filter((t) => t.pct < 80).length), '', 'нужен разбор', 'warn')}
            </div>
            <div class="cw-grid">
              <div class="s8 cw-col">
                ${W.w('Менеджеры', `<div class="cw-table"><div class="cw-tr head" style="grid-template-columns:minmax(0,1fr) minmax(0,1.1fr) 52px 56px minmax(100px,1fr) 56px 56px"><span>Менеджер</span><span>Направление</span><span class="r">план</span><span class="r">факт</span><span>выполнение</span><span class="r">маржа</span><span class="r">долг</span></div>${rows}</div>`, { sub: 'млн ₽', f: '<span>Клик по строке — карточка менеджера</span><a class="cw-link" data-csv="dealerTeam">Выгрузить CSV →</a>' })}
              </div>
              <div class="s4 cw-col">
                ${W.w('Кто недотягивает', `<div class="cw-list">${list.filter((t) => t.pct < 90).slice(0, 4).map((t) => '<div class="cw-lrow col click" data-modal="member" data-id="' + esc(t.name) + '"><div class="top"><span class="nm">' + esc(t.name) + '<em>' + esc(t.role) + '</em></span><span class="gap"></span><span class="vl"><b>' + F.num(t.pct, 0) + '%</b></span></div><div class="cw-prog"><i class="' + (t.pct < 75 ? 'alarm' : 'warn') + '" style="width:' + Math.min(100, t.pct).toFixed(0) + '%"></i></div></div>').join('')}</div>`, { sub: 'ниже 90% плана', f: '<span>Долг команды: ' + F.num(D.team.reduce((s, t) => s + t.debt, 0), 1) + ' млн ₽</span>' })}
              </div>
            </div>
          </main>
          ${W.sheetAI({
            domain: 'dealer', screen: 'team',
            chat: W.bubbleAI((AI['Кто из менеджеров недотягивает?'] || '').split('. ').slice(0, 2).join('. ') + '.', '<span>Сергей М. <b>72%</b></span><span>Наталья Б. <b>79%</b></span>'),
            sugg: ['Кто из менеджеров недотягивает?', 'Где мы теряем маржу?', 'Что будет с кассой 12 декабря?']
          })}
        </div>
      </div>
    </div>`;
  }

  function logistics() {
    const L = D.logistics;
    const cars = L.vehicles.filter((v) => st().lvStatus === 'Все' || v.status === st().lvStatus);
    const rows = cars.map((v) => `
      <div class="cw-tr click" data-modal="vehicle" data-id="${esc(v.id)}" style="grid-template-columns:76px minmax(0,1fr) minmax(0,1.3fr) minmax(0,1fr) 50px 86px">
        <span class="nm">${esc(v.id)}</span>
        <span style="font-size:11.5px;color:var(--muted)">${esc(v.driver)}</span>
        <span style="font-size:11.5px">${esc(v.route)}</span>
        <span style="font-size:11.5px;color:var(--muted)">${esc(v.cargo)}</span>
        <span class="r">${v.km} км</span>
        <span><span class="cw-badge ${v.status === 'в рейсе' ? 'ok' : v.status === 'ремонт' ? 'alarm' : 'warn'}">${esc(v.status)}</span></span>
      </div>`).join('');
    const routes = L.routes.map((r) => '<div class="cw-lrow"><span class="nm">' + esc(r.to) + '</span><span class="gap"></span><span class="vl"><b>' + r.tons + ' т</b> · ' + r.sum + ' км</span></div>').join('');
    const sites = L.sites.map((s) => '<div class="cw-lrow col"><div class="top"><span class="nm">' + esc(s.name) + '<em>' + esc(s.city) + '</em></span><span class="gap"></span><span class="vl"><b>' + s.tons + ' т</b></span></div><div class="sub">' + esc(s.stage) + '</div></div>').join('');
    const stt = L.stats;
    return `
    <div class="cw" data-theme="${window.ST.theme}">
      ${W.rail(W.RAIL_DEALER, 'logistics', 'КД', 'dealer')}
      <div class="cw-shell">
        ${W.top('Пульт коммерческого · Доставка', 'dealer')}
        <div class="cw-body">
          <main class="cw-main">
            <div class="cw-head">
              <div><h1>Доставка</h1><p>Парк ${stt.fleet} машин · ${stt.onRoute} в рейсе · в срок ${stt.onTime}% · ${D.meta.period}</p></div>
              <div class="cw-head-r">
                ${W.chip(ic('user', 13) + ' Роль: <b>' + esc(st().role) + '</b>', 'dealer.role')}
                <button class="cw-btn ghost sm" data-csv="dealerLogistics">${ic('download', 13)} Экспорт</button>
                <button class="cw-btn primary sm" data-modal="route">${ic('plus', 13)} Назначить рейс</button>
              </div>
            </div>
            ${TABS('logistics')}
            <div class="cw-filters">
              ${W.filter('Статус', st().lvStatus, 'dealer.lvStatus')}
              ${W.filter('Период', 'Ноябрь 2026', 'dealer.lvPeriod')}
              <div class="sp"></div>
              <button class="cw-filter" data-modal="route">${ic('truck', 13)} Назначить рейс</button>
            </div>
            <div class="cw-kpis k4">
              ${W.kpi('Парк', String(stt.fleet), 'машин', 'в рейсе ' + stt.onRoute + ' · погрузка ' + stt.loading + ' · ремонт ' + stt.repair)}
              ${W.kpi('В рейсе', String(stt.onRoute), '', 'из ' + stt.fleet + ' машин', 'ok')}
              ${W.kpi('Км за день', F.n(stt.kmDay), 'км', 'средний радиус ' + stt.radius + ' км')}
              ${W.kpi('Доставка в срок', String(stt.onTime), '%', 'по ноябрю', 'ok')}
            </div>
            <div class="cw-grid">
              <div class="s8 cw-col">
                ${W.w('Машины', `<div class="cw-table"><div class="cw-tr head" style="grid-template-columns:76px minmax(0,1fr) minmax(0,1.3fr) minmax(0,1fr) 50px 86px"><span>Машина</span><span>Водитель</span><span>Маршрут</span><span>Груз</span><span class="r">пробег</span><span>статус</span></div>${rows}</div>`, { sub: cars.length + ' из ' + L.vehicles.length, f: '<span>Клик по строке — карточка машины</span><a class="cw-link" data-modal="route">Назначить рейс →</a>' })}
              </div>
              <div class="s4 cw-col">
                ${W.w('Маршруты', `<div class="cw-list">${routes}</div>`, { sub: 'т · км' })}
                ${W.w('Объекты', `<div class="cw-list">${sites}</div>`, { sub: L.sites.length + ' стройки', f: '<span>Отгрузки по объектам</span>' })}
              </div>
            </div>
          </main>
          ${W.sheetAI({
            domain: 'dealer', screen: 'logistics',
            chat: W.bubbleAI('9 из 14 машин в рейсе, 3 на погрузке, 2 в ремонте. В срок — <b>91%</b>, средний радиус 84 км, пробег за день 1 284 км.', '<span>парк <b>14</b></span><span>в рейсе <b>9</b></span><span>в срок <b>91%</b></span>'),
            sugg: ['Что с доставкой?', 'Куда везём больше всего?']
          })}
        </div>
      </div>
    </div>`;
  }

  window.SCREENS.dealer = { overview, money, stock, clients, team, logistics };
})();
