/* Пульт коммерческого директора — экраны в стиле A+C (cortex-work) */
window.SCREENS = window.SCREENS || {};
(function () {
  const D = window.DEALER_DATA, W = window.W, ic = window.ic, C = window.Charts;
  const F = {
    n: (v, d = 0) => Number(v).toLocaleString('ru-RU', { minimumFractionDigits: d, maximumFractionDigits: d }),
    num: (v, d = 1) => Number(v).toFixed(d).replace('.', ','),
    dec: (v, d = 2) => Number(v).toFixed(d).replace('.', ',')
  };
  const TABS = (active) => W.tabs([
    { label: 'Пульт', on: active === 'overview' },
    { label: 'Деньги и касса', on: active === 'money' },
    { label: 'Склад и товары', on: active === 'stock' },
    { label: 'Клиенты', c: 6 },
    { label: 'Команда', c: 7 },
    { label: 'Доставка' }
  ], '<span class="dot"></span> обновлено 14:32');

  const AI_TEXT = Object.fromEntries((D.agent.answers || []).map((a) => [a.q, a.a]));
  const AI_OVERVIEW = (() => {
    const ans = AI_TEXT['Что будет с кассой 12 декабря?'] || D.agent.answers[0].a;
    return {
      chat: W.bubbleAI(ans.slice(0, 230) + (ans.length > 230 ? '…' : ''), '<span>касса 12.12 <b>−4,2 млн</b></span><span>дебиторка <b>41,2 млн</b></span><span>просрочено <b>13,1 млн</b></span>') +
        W.bubbleMe('Где мы теряем маржу?') +
        W.bubbleAI((AI_TEXT['Где мы теряем маржу?'] || '').slice(0, 230) + '…', '<span>стройобъекты <b>18,9%</b></span><span>подрядчики <b>24,6%</b></span>'),
      sugg: D.agent.questions,
      input: 'Спросите про деньги, склад, команду или доставку…'
    };
  })();

  const DEALER_AI = {
    overview: AI_OVERVIEW,
    money: {
      chat: W.bubbleAI('Кассовый прогноз: <b>12.12 — минус 4,2 млн ₽</b>. Платёж по кредитной линии 8,4 млн в тот же день. Закрывают 6,8 млн старых долгов (60+ дней).', '<span>12.12 <b>−4,2 млн</b></span><span>долги 60+ <b>6,8 млн</b></span><span>платёж <b>8,4 млн</b></span>') +
        W.bubbleMe('Кого спросить про долги?') +
        W.bubbleAI('Топ-должник — ООО «МастерСтрой»: 6,8 млн, 62 дня, акт не подписан, спор по объёму партии. Менеджер — Дмитрий С.', '<span>МастерСтрой <b>6,8 млн</b></span><span>62 дня</span>'),
      sugg: ['Что будет с кассой 12 декабря?', 'Кто из менеджеров недотягивает?', 'Где мы теряем маржу?']
    },
    stock: {
      chat: W.bubbleAI('Дефицит ГСБ: заказы на <b>11 000 поддонов</b>, на складе 1 840, покрытие 12 дней. Завод даёт 21 день — нужна предоплата или альтернативный завод.', '<span>заказы <b>11 000</b></span><span>склад <b>1 840</b></span><span>покрытие <b>12 дн</b></span>') +
        W.bubbleMe('Что делать с кирпичом?') +
        W.bubbleAI((AI_TEXT['Что делать с кирпичом на складе?'] || '').slice(0, 230) + '…', '<span>склад <b>14 200</b></span><span>оборот <b>61 дн</b></span>'),
      sugg: ['Что делать с кирпичом на складе?', 'Что будет с кассой 12 декабря?', 'Где мы теряем маржу?']
    }
  };
  const DEALER_VIEW = {
    roles: ['Коммерческий директор', 'Руководитель продаж', 'Финансы'], roleIndex: 0,
    widgets: [['Выручка и план', true], ['Сигналы', true], ['Товарные группы', true], ['Команда', true], ['Кассовый прогноз', true], ['Ассистент', true]]
  };
  const VIEW = (ctxTitle, ctx) => W.sheetView(Object.assign({}, DEALER_VIEW, { ctxTitle, ctx }));

  function overview() {
    const kpiHtml = D.kpis.map((k) => W.kpi(k.label, k.value, '', k.note, k.tone)).join('');
    const revChart = C.barsPair({
      rows: D.weeks.map((w) => ({ label: w.w, a: w.rev, b: w.plan })), w: 690, h: 150, pad: { l: 36, r: 8, t: 20, b: 26 },
      colorA: 'var(--accent)', colorB: 'var(--c-unalloc)', labelA: 'факт', labelB: 'план', valFmt: (v) => F.num(v, 1), comboLabels: true, ticks: 3
    });
    const goods = D.goods.map((g) => `
      <div class="cw-tr" style="grid-template-columns:minmax(0,1.5fr) 66px 46px 78px 56px">
        <span class="nm" style="display:block"><b>${g.group}</b></span>
        <span class="r">${F.num(g.rev, 1)}</span>
        <span class="r">${g.share}%</span>
        <span><span class="cw-badge ${g.cover <= 14 ? 'alarm' : g.cover >= 45 ? 'warn' : ''}">${g.cover} дн</span></span>
        <span class="r">${F.num(g.margin, 1)}%</span>
      </div>`).join('');
    const signals = D.alerts.slice(0, 4).map((a) => `
      <div class="cw-signal ${a.tone === 'alarm' ? 'alarm' : 'warn'}"><div class="sh"><b>${a.title}</b></div><div class="tx">${a.text}</div></div>`).join('');
    const team = D.team.map((t) => ({ ...t, pct: t.fact / t.plan * 100 })).sort((a, b) => a.pct - b.pct).slice(0, 3).map((t) => `
      <div class="cw-lrow col">
        <div class="top"><span class="nm">${t.name}<em>${t.role}</em></span><span class="gap"></span><span class="vl"><b>${F.num(t.fact, 1)}</b> / ${t.plan} млн · ${F.num(t.pct, 0)}%</span></div>
        <div class="cw-prog"><i class="${t.pct < 75 ? 'alarm' : t.pct < 92 ? 'warn' : 'ok'}" style="width:${Math.min(100, t.pct).toFixed(0)}%"></i></div>
      </div>`).join('');

    return `
    <div class="cw" data-theme="light">
      ${W.rail(W.RAIL_DEALER, 'overview', 'КД')}
      <div class="cw-shell">
        ${W.top('Пульт коммерческого · Обзор')}
        <div class="cw-body">
          <main class="cw-main">
            <div class="cw-head">
              <div><h1>Пульт коммерческого директора</h1><p>${D.meta.brand} · выручка, маржа, деньги и склад · ${D.meta.period}</p></div>
              <div class="cw-head-r">
                <button class="cw-chip">${ic('user', 13)} Роль: <b>Коммерческий директор</b> ${ic('chevDown', 12)}</button>
                <button class="cw-btn ghost sm">${ic('tune', 13)} Настроить вид</button>
                <button class="cw-btn primary sm">${ic('file', 13)} Собрать сводку</button>
              </div>
            </div>
            ${TABS('overview')}
            <div class="cw-filters">
              <button class="cw-filter">Период: <b>Ноябрь 2026</b> ${ic('chevDown', 12)}</button>
              <button class="cw-filter">Канал: <b>Все 6</b> ${ic('chevDown', 12)}</button>
              <button class="cw-filter">Сегмент: <b>Все 4</b> ${ic('chevDown', 12)}</button>
              <div class="sp"></div>
              <div class="cw-seg"><button class="on">Недели</button><button>Каналы</button></div>
            </div>
            <div class="cw-kpis k6">${kpiHtml}</div>
            <div class="cw-grid">
              <div class="s8 cw-col">
                ${W.w('Выручка и план по неделям', `<div class="cw-legend2" style="margin-bottom:4px"><span><i style="background:var(--accent)"></i>факт</span><span><i style="background:var(--c-unalloc)"></i>план</span></div><div class="cw-chartpad">${revChart}</div>`, { sub: 'млн ₽', f: `<span>Итог ${F.num(D.weeks.reduce((s, w) => s + w.rev, 0), 1)} · план ${F.num(D.weeks.reduce((s, w) => s + w.plan, 0), 0)} млн ₽</span><a class="cw-link">К деньгам →</a>` })}
                ${W.w('Товарные группы', `<div class="cw-table"><div class="cw-tr head" style="grid-template-columns:minmax(0,1.5fr) 66px 46px 78px 56px"><span>Группа</span><span class="r">выручка</span><span class="r">доля</span><span>покрытие</span><span class="r">маржа</span></div>${goods}</div>`, { sub: 'млн ₽', f: '<span>Покрытие склада: ≤ 14 дн — дефицит, ≥ 45 дн — затоваривание</span><a class="cw-link">Склад и товары →</a>' })}
              </div>
              <div class="s4 cw-col">
                ${W.w('Сигналы дня', `<div class="cw-signals">${signals}</div>`, { h: '<span class="cw-chip" style="padding:2px 7px">2 аларма</span>', f: '<span>6 сигналов · 2 аларма</span><a class="cw-link">Все сигналы →</a>' })}
                ${W.w('Команда · выполнение плана', `<div class="cw-list">${team}</div>`, { sub: '7 менеджеров', f: `<span>План ${F.n(D.team.reduce((s, t) => s + t.plan, 0))} млн ₽ · факт ${F.num(D.team.reduce((s, t) => s + t.fact, 0), 1)} млн ₽</span><a class="cw-link">Вся команда →</a>` })}
              </div>
            </div>
          </main>
          ${W.sheetAI(DEALER_AI.overview)}
        </div>
      </div>
    </div>`;
  }

  function money() {
    const m = D.money;
    const forecast = C.line({
      values: m.forecast.map((f) => f.v), labels: m.forecast.map((f) => f.d), w: 700, h: 142, pad: { l: 40, r: 14, t: 12, b: 22 },
      yMin: -6, yMax: 16, ticksList: [-5, 0, 5, 10, 15], yFmt: (v) => F.num(v, 0), color: 'var(--accent)', area: false,
      markerIndex: 2, threshold: { value: 0, label: '0' }, lastDot: true, areaOpacity: 0
    });
    const flows = C.barsPair({
      rows: m.labels.map((l, i) => ({ label: l, a: m.inflow[i], b: Math.abs(m.outflow[i]) })), w: 700, h: 128, pad: { l: 34, r: 8, t: 20, b: 26 },
      colorA: 'var(--ink)', colorB: 'var(--accent)', labelA: 'приток', labelB: 'отток', valFmt: (v) => F.num(v, 1), ticks: 3
    });
    const aging = m.aging.map((a) => `
      <div class="cw-lrow col">
        <div class="top"><span class="nm">${a.label}</span><span class="gap"></span><span class="vl"><b>${F.num(a.value, 1)}</b> млн ₽</span></div>
        <div class="cw-prog"><i class="${a.tone === 'alarm' ? 'alarm' : a.tone === 'warn' ? 'warn' : a.tone === 'ok' ? 'ok' : ''}" style="width:${(a.value / 18.4 * 100).toFixed(0)}%"></i></div>
      </div>`).join('');
    const debtors = m.debtors.slice(0, 2).map((d) => `
      <div class="cw-lrow col">
        <div class="top"><span class="nm">${d.name}<em>${d.manager}</em></span><span class="gap"></span><span class="vl"><b>${F.num(d.sum, 1)}</b> млн</span></div>
        <div class="sub">${d.days} дн · ${d.note}</div>
      </div>`).join('');
    const usedPct = m.credit.used / m.credit.limit * 100;
    return `
    <div class="cw" data-theme="light">
      ${W.rail(W.RAIL_DEALER, 'money', 'КД')}
      <div class="cw-shell">
        ${W.top('Пульт коммерческого · Деньги и касса')}
        <div class="cw-body">
          <main class="cw-main">
            <div class="cw-head">
              <div><h1>Деньги и касса</h1><p>Кассовый прогноз, дебиторка и кредитная линия · ноябрь–декабрь 2026</p></div>
              <div class="cw-head-r">
                <button class="cw-chip">${ic('user', 13)} Роль: <b>Коммерческий директор</b> ${ic('chevDown', 12)}</button>
                <button class="cw-btn ghost sm">${ic('download', 13)} Экспорт</button>
                <button class="cw-btn primary sm">${ic('check', 13)} Согласовать платёж</button>
              </div>
            </div>
            ${TABS('money')}
            <div class="cw-filters">
              <button class="cw-filter">Период: <b>Ноябрь–декабрь 2026</b> ${ic('chevDown', 12)}</button>
              <button class="cw-filter">Сценарий: <b>Базовый</b> ${ic('chevDown', 12)}</button>
              <div class="sp"></div>
              <div class="cw-seg"><button class="on">По пятидневкам</button><button>По неделям</button></div>
            </div>
            <div class="cw-kpis k4">
              ${W.kpi('Дебиторка', '41,2', 'млн ₽', 'просрочено 13,1 млн · 6,8 — свыше 60 дней', 'warn')}
              ${W.kpi('Касса на 12.12', '−4,2', 'млн ₽', 'если не собрать дебиторку', 'alarm')}
              ${W.kpi('Кредитная линия', '34,2 / 60', 'млн ₽', 'использовано 57% · ставка 17,5%')}
              ${W.kpi('Платёж 12.12', '8,4', 'млн ₽', 'тело кредита в тот же день', 'warn')}
            </div>
            <div class="cw-grid">
              <div class="s8 cw-col">
                ${W.w('Кассовый прогноз', `<div class="cw-chartpad">${forecast}</div>`, { sub: 'млн ₽ · декабрь', f: '<span>12.12 — кассовый разрыв −4,2 млн ₽</span><a class="cw-link">Сценарии →</a>' })}
                ${W.w('Притоки и оттоки по пятидневкам', `<div class="cw-legend2" style="margin-bottom:4px"><span><i style="background:var(--ink)"></i>приток</span><span><i style="background:var(--accent)"></i>отток</span></div><div class="cw-chartpad">${flows}</div>`, { sub: 'млн ₽ · ноябрь', f: '<span>Сальдо ноября: +19,3 млн ₽</span><a class="cw-link">Платёжный календарь →</a>' })}
              </div>
              <div class="s4 cw-col">
                ${W.w('Возраст дебиторки', `<div class="cw-list">${aging}</div>`, { sub: 'млн ₽', f: '<span>Просрочено 13,1 млн ₽ (31+ дней)</span><a class="cw-link">К должникам →</a>' })}
                ${W.w('Кредитная линия', `
                  <div class="cw-bigrow"><div><span class="k">Использовано</span><div class="v">${F.num(m.credit.used, 1)}<small>из ${m.credit.limit} млн ₽</small></div></div><div style="margin-left:auto;text-align:right"><span class="k">Ставка</span><div class="v">17,5<small>%</small></div></div></div>
                  <div class="cw-prog" style="margin-top:8px"><i class="accent" style="width:${usedPct.toFixed(0)}%"></i></div>
                  <div class="cw-fields" style="margin-top:6px"><div><span>Платёж 12.12</span><b>8,4 млн ₽</b></div><div><span>Свободно</span><b>25,8 млн ₽</b></div></div>`, { sub: 'лимит 60 млн' })}
                ${W.w('Крупные должники', `<div class="cw-list">${debtors}</div>`, { sub: 'топ-2', f: '<span>6,8 млн свыше 60 дней</span><a class="cw-link">Все должники →</a>' })}
              </div>
            </div>
          </main>
          ${W.sheetAI(DEALER_AI.money)}
        </div>
      </div>
    </div>`;
  }

  function stock() {
    const goods = D.goods.map((g) => `
      <div class="cw-tr" style="grid-template-columns:minmax(0,1.5fr) 62px 44px 92px 56px 52px">
        <span class="nm" style="display:block"><b>${g.group}</b></span>
        <span class="r">${F.num(g.rev, 1)}</span>
        <span class="r">${g.share}%</span>
        <span class="r">${F.n(g.stock)} <span style="color:var(--dim);font-size:9.5px">${g.unit}</span></span>
        <span><span class="cw-badge ${g.cover <= 14 ? 'alarm' : g.cover >= 45 ? 'warn' : ''}">${g.cover} дн</span></span>
        <span class="r">${F.num(g.margin, 1)}%</span>
      </div>`).join('');
    const facs = D.factories.map((f) => `
      <div class="cw-lrow col">
        <div class="top"><span class="nm">${f.name}</span><span class="gap"></span><span class="vl">${f.price}% цены</span></div>
        <div class="sub">${f.group} · плечо ${f.lead} · ${f.reliability}</div>
      </div>`).join('');
    const chans = D.channels.map((c) => `
      <div class="cw-lrow"><span class="nm">${c.label}<em>${c.note}</em></span><span class="gap"></span><span class="vl"><b>${F.num(c.value, 1)}</b> млн · ${F.num(c.conv, 1)}%</span></div>`).join('');
    return `
    <div class="cw" data-theme="light">
      ${W.rail(W.RAIL_DEALER, 'stock', 'КД')}
      <div class="cw-shell">
        ${W.top('Пульт коммерческого · Склад и товары')}
        <div class="cw-body">
          <main class="cw-main">
            <div class="cw-head">
              <div><h1>Склад и товары</h1><p>Остатки, покрытие и заводы · ${D.meta.period}</p></div>
              <div class="cw-head-r">
                <button class="cw-chip">${ic('user', 13)} Роль: <b>Коммерческий директор</b> ${ic('chevDown', 12)}</button>
                <button class="cw-btn ghost sm">${ic('download', 13)} Экспорт</button>
                <button class="cw-btn primary sm">${ic('plus', 13)} Заявка заводу</button>
              </div>
            </div>
            ${TABS('stock')}
            <div class="cw-filters">
              <button class="cw-filter">Период: <b>Ноябрь 2026</b> ${ic('chevDown', 12)}</button>
              <button class="cw-filter">Группа: <b>Все 6</b> ${ic('chevDown', 12)}</button>
              <button class="cw-filter">Склад: <b>Все</b> ${ic('chevDown', 12)}</button>
              <div class="sp"></div>
              <div class="cw-seg"><button class="on">Покрытие</button><button>Оборот</button></div>
            </div>
            <div class="cw-kpis k4">
              ${W.kpi('Склад', '87,4', 'млн ₽', 'оборачиваемость 23 дня')}
              ${W.kpi('Дефицит ГСБ', '1 840', 'поддонов', 'покрытие 12 дн · заказы 11 000', 'alarm')}
              ${W.kpi('Затоваривание', '14 200', 'тыс. шт', 'кирпич · 61 день оборота', 'warn')}
              ${W.kpi('Групп в ассортименте', '6', '', 'выручка 148,6 млн ₽')}
            </div>
            <div class="cw-grid">
              <div class="s8 cw-col">
                ${W.w('Товарные группы', `<div class="cw-table"><div class="cw-tr head" style="grid-template-columns:minmax(0,1.5fr) 62px 44px 92px 56px 52px"><span>Группа</span><span class="r">выручка</span><span class="r">доля</span><span class="r">склад</span><span>покрытие</span><span class="r">маржа</span></div>${goods}</div>`, { sub: 'млн ₽', f: '<span>Покрытие: ≤ 14 дн — дефицит, ≥ 45 дн — затоваривание</span><a class="cw-link">К сигналам →</a>' })}
                ${W.w('Каналы продаж', `<div class="cw-list">${chans}</div>`, { sub: 'выручка · конверсия' })}
              </div>
              <div class="s4 cw-col">
                ${W.w('Заводы-поставщики', `<div class="cw-list">${facs}</div>`, { sub: '5 заводов', f: '<span>Цена — % от базовой</span><a class="cw-link">Все заводы →</a>' })}
              </div>
            </div>
          </main>
          ${W.sheetAI(DEALER_AI.stock)}
        </div>
      </div>
    </div>`;
  }

  window.SCREENS.dealer = { overview, money, stock };
})();
