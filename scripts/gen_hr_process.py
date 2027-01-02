#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""HR process mining: журнал событий процесса найма -> data-hr-process.js.

Кейс = кандидат на вакансии (плюс 10 кейсов «открытие вакансии»).
События: activity, ts, dur (ч), res, sys, rework.
Считаем: переходы, варианты маршрута, ожидания и SLA, узкие места, KPI.
"""
import json, random, datetime as dt, collections
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
hr = json.load(open('/home/shigarov/cortex-demos/src/data/hr.json'))
rng = random.Random(20270102)

START = dt.date(2026, 9, 1)
END = dt.date(2026, 11, 24)

# id, label, short, kind, role, system, slaH, stage
ACTIVITIES = [
    ('A01', 'Заявка на подбор создана', 'Заявка', 'human', 'Нанимающий руководитель', 'ATS', 8, 'Открытие вакансии'),
    ('A02', 'Согласование заявки', 'Согласование заявки', 'decision', 'HR-директор · бюджет', 'ATS', 24, 'Открытие вакансии'),
    ('A03', 'Публикация вакансии', 'Публикация', 'human', 'Рекрутер', 'ATS + каналы', 24, 'Открытие вакансии'),
    ('A04', 'Отклик получен', 'Отклик', 'system', 'Автоматически', 'ATS + каналы', 0, 'Воронка'),
    ('A05', 'Скрининг резюме', 'Скрининг резюме', 'human', 'Рекрутер', 'ATS', 48, 'Воронка'),
    ('A06', 'Ревью нанимающего', 'Ревью нанимающего', 'decision', 'Нанимающий руководитель', 'ATS + почта', 8, 'Воронка'),
    ('A07', 'Техническое интервью', 'Тех. интервью', 'human', 'Интервьюер', 'Календарь', 72, 'Интервью'),
    ('A08', 'Финал', 'Финал', 'human', 'Нанимающий руководитель', 'Календарь', 72, 'Интервью'),
    ('A09', 'Комитет по вилке', 'Комитет по вилке', 'control', 'Комитет · HR-директор', 'ATS + ERP', 48, 'Оффер'),
    ('A10', 'Оффер отправлен', 'Оффер', 'human', 'Рекрутер', 'ATS', 24, 'Оффер'),
    ('A11', 'Оффер принят', 'Оффер принят', 'decision', 'Кандидат', 'ATS + e-mail', 72, 'Оффер'),
    ('A12', 'Выход на работу', 'Выход на работу', 'human', 'HR-служба', 'HRIS', 8, 'Выход'),
    ('A13', 'Адаптация 30 дней', 'Адаптация 30 дн', 'control', 'Наставник', 'HRIS', 0, 'Адаптация'),
    ('A14', 'Испытательный срок пройден', 'Испытательный', 'control', 'Нанимающий руководитель', 'HRIS', 0, 'Адаптация'),
]
ACT = {a[0]: a for a in ACTIVITIES}

# среднее ожидание (дни), разброс (дни), длительность (ч), SLA (ч)
WAIT = {
    'A01': (0.2, 0.2, 0.4, 8),
    'A02': (2.4, 2.8, 0.6, 24),
    'A03': (1.2, 1.4, 1.2, 24),
    'A04': (0.0, 0.0, 0.05, 0),
    'A05': (3.4, 2.6, 1.1, 48),
    'A06': (5.4, 3.4, 0.4, 8),
    'A07': (2.3, 1.8, 1.6, 72),
    'A08': (2.7, 1.9, 1.4, 72),
    'A09': (7.1, 4.2, 0.8, 48),
    'A10': (0.9, 0.8, 0.4, 24),
    'A11': (3.0, 1.6, 0.2, 72),
    'A12': (8.0, 6.0, 0.6, 0),
    'A13': (30.0, 0.5, 0.1, 0),
    'A14': (60.0, 0.5, 0.2, 0),
}

events = []
cases = []


def add_event(cid, aid, ts, dur, resource, system, rework=False):
    events.append({'c': cid, 'a': aid, 'ts': ts.strftime('%Y-%m-%dT%H:%M'), 'dur': round(dur, 2),
                   'res': resource, 'sys': system, 'rework': bool(rework)})


def wait_days(aid):
    w = WAIT.get(aid, (0, 0, 0.2, 0))
    if aid == 'A04':
        return 0.0
    return max(0.05, w[0] * (0.35 + rng.random() * 1.7))


# ---------- 10 кейсов «Открытие вакансии» ----------
vacancies = hr['vacancies']
vac_open = {}
for v0 in vacancies:
    cid = 'V:' + v0['id']
    d0 = END - dt.timedelta(days=int(v0['daysOpen']))
    t = dt.datetime.combine(d0, dt.time(9, 0))
    trace = []
    for aid in ('A01', 'A02', 'A03'):
        t = t + dt.timedelta(days=wait_days(aid))
        dur = WAIT[aid][2]
        add_event(cid, aid, t, dur, ACT[aid][4], ACT[aid][5])
        trace.append(aid)
        t = t + dt.timedelta(hours=dur)
    vac_open[v0['id']] = d0
    cases.append({'id': cid, 'kind': 'vacancy', 'vacancy': v0['id'], 'role': v0['title'], 'dept': v0['dept'],
                  'source': '—', 'start': d0.isoformat(), 'end': t.strftime('%Y-%m-%dT%H:%M'),
                  'outcome': 'вакансия открыта', 'trace': trace, 'priority': v0['priority']})

# ---------- 312 кейсов-откликов ----------
weights = [v['target'] + 1 for v in vacancies]
tot_w = sum(weights)
counts_by_vac = [max(1, round(312 * w / tot_w)) for w in weights]
counts_by_vac[0] += 312 - sum(counts_by_vac)

OUT_COUNT = {'screening_short': 312 - 148, 'screen_reject': 148 - 64, 'interview_reject': 64 - 27,
             'final_reject': 27 - 11, 'offer_declined': 11 - 8, 'hired': 8}
outcomes = []
for k, n in OUT_COUNT.items():
    outcomes += [k] * n
rng.shuffle(outcomes)

vac_ids = []
for v0, cnt in zip(vacancies, counts_by_vac):
    vac_ids += [v0['id']] * cnt
rng.shuffle(vac_ids)

RECRUITERS = ['Т. Орлова', 'Р. Смирнов', 'Е. Белова', 'А. Гусев', 'М. Лебедева']
INTERVIEWERS = ['Р. Смирнов', 'А. Гусев', 'Е. Белова']
HMS = ['А. Гусев', 'К. Орлов', 'Л. Захарова', 'Д. Соколов']

for i in range(312):
    cid = 'C:' + str(320 + i)
    vid = vac_ids[i]
    v0 = next(v for v in vacancies if v['id'] == vid)
    out = outcomes[i]
    recruiter = RECRUITERS[i % len(RECRUITERS)]
    ivr = INTERVIEWERS[i % len(INTERVIEWERS)]
    hm = HMS[i % len(HMS)]
    start_d = vac_open[vid] + dt.timedelta(days=rng.randrange(0, 26))
    if start_d > END - dt.timedelta(days=1):
        start_d = END - dt.timedelta(days=1)
    t = dt.datetime.combine(start_d, dt.time(9 + rng.randrange(0, 8), rng.randrange(0, 59)))
    trace = []

    def do(aid, rework=False, resource=None):
        global t
        t = t + dt.timedelta(days=wait_days(aid))
        dur = WAIT[aid][2]
        res = resource or (recruiter if ACT[aid][4] in ('Рекрутер',) else ACT[aid][4])
        if aid in ('A06', 'A08', 'A14'):
            res = hm
        if aid == 'A07':
            res = ivr
        add_event(cid, aid, t, dur, res, ACT[aid][5], rework=rework)
        trace.append(aid)
        t = t + dt.timedelta(hours=dur)

    do('A04')
    do('A05')
    outcome_label = 'отказ на скрининге'
    if out != 'screening_short':
        if out == 'screen_reject':
            outcome_label = 'отказ на скрининге'
        else:
            if rng.random() < 0.16:
                do('A06'); do('A05', rework=True); do('A06')
            else:
                do('A06')
            if out in ('interview_reject', 'final_reject', 'offer_declined', 'hired'):
                do('A07')
                outcome_label = 'отказ после интервью'
                if rng.random() < 0.35:
                    do('A07', rework=True)
                if out in ('final_reject', 'offer_declined', 'hired'):
                    do('A08')
                    outcome_label = 'отказ после финала'
                    if out in ('offer_declined', 'hired'):
                        if rng.random() < 0.55:
                            do('A09')
                            if rng.random() < 0.08:
                                do('A10', rework=True); do('A09', rework=True)
                        do('A10')
                        outcome_label = 'оффер отклонён'
                        if out == 'hired':
                            do('A11'); do('A12'); do('A13'); do('A14')
                            outcome_label = 'найм'

    first_ts = next(e['ts'] for e in events if e['c'] == cid)
    cases.append({'id': cid, 'kind': 'application', 'vacancy': vid, 'role': v0['title'], 'dept': v0['dept'],
                  'source': hr['sources'][i % len(hr['sources'])]['source'],
                  'start': first_ts, 'end': t.strftime('%Y-%m-%dT%H:%M'), 'outcome': outcome_label,
                  'trace': trace, 'priority': v0['priority']})

# ---------- агрегаты ----------
by_act = collections.Counter(e['a'] for e in events)
trans = collections.Counter()
for c0 in cases:
    tr = c0['trace']
    for a, b in zip(tr, tr[1:]):
        trans[(a, b)] += 1
for c0 in cases:
    if c0['kind'] == 'vacancy':
        trans[('A03', 'A04')] += 0

ev_by_case = collections.defaultdict(list)
for e in events:
    ev_by_case[e['c']].append(e)
waits = collections.defaultdict(list)
trans_gap = collections.defaultdict(list)
for cid, evs in ev_by_case.items():
    evs.sort(key=lambda x: x['ts'])
    for j in range(1, len(evs)):
        prev, cur = evs[j - 1], evs[j]
        p_end = dt.datetime.fromisoformat(prev['ts']) + dt.timedelta(hours=prev['dur'])
        c_start = dt.datetime.fromisoformat(cur['ts'])
        gap_h = max(0.0, (c_start - p_end).total_seconds() / 3600)
        waits[cur['a']].append(gap_h)
        trans_gap[(prev['a'], cur['a'])].append(gap_h)

# ---------- варианты ----------
variants = collections.Counter(tuple(c0['trace']) for c0 in cases if c0['kind'] == 'application')
variants_top = []
for tr, n in variants.most_common(8):
    variants_top.append({'trace': list(tr), 'count': n, 'share': round(n / 312 * 100, 1)})

# ---------- узкие места ----------
CONC_BY_ACT = {
    'A02': ('cn:late', 'Согласование заявки ждёт подписи бюджета', 'Согласовать заявку в 1 день: шаблон и владелец решения'),
    'A05': ('cn:funnel', 'Скрининг резюме: SLA 2 дня нарушается в 60% случаев', 'Ответ на отклик за 2 рабочих дня, разбор пачкой, автосортировка по скорингу'),
    'A06': ('cn:late', 'Нанимающий не подтверждает слот ревью', 'SLA 8 часов на ревью резюме нанимающим; напоминание и эскалация'),
    'A08': ('cn:interviews', 'Финал переносится: слоты не подтверждены', 'Подтверждение слота за 24 часа, перенос вместо отмены'),
    'A09': ('cn:risk', 'Комитет по вилке подключается поздно', 'Предварительное одобрение вилки до финала для офферов выше 250 тыс. ₽'),
    'A11': ('cn:risk', 'Кандидат ждёт оффер дольше 3 дней — растёт риск контроффера', 'Оффер в течение 1 дня после финала'),
}

bottlenecks = []
for aid in ('A02', 'A05', 'A06', 'A07', 'A08', 'A09', 'A10', 'A11'):
    ws = waits.get(aid, [])
    if not ws:
        continue
    n = len(ws)
    avg_h = sum(ws) / n
    sla = ACT[aid][6] or 0
    viol = sum(1 for x in ws if sla and x > sla) / n * 100 if sla else 0
    queue = round(n * avg_h / 24 / 60, 1)
    excess = sum(max(0, x - sla) for x in ws) / 24 if sla else 0
    conc = CONC_BY_ACT.get(aid, (None, '', ''))
    bottlenecks.append({
        'activity': aid, 'label': ACT[aid][1], 'count': n,
        'avgWaitH': round(avg_h, 1), 'avgWaitD': round(avg_h / 24, 1),
        'slaH': sla, 'slaViolShare': round(viol, 0),
        'queue': queue, 'excessDays': round(excess, 0),
        'reworkShare': round(sum(1 for e in events if e['a'] == aid and e['rework']) / max(1, by_act[aid]) * 100, 0),
        'conclusion': conc[0], 'cause': conc[1], 'action': conc[2],
        'impact': round(avg_h / 24 * n, 0),
    })
bottlenecks.sort(key=lambda b: -b['impact'])
for k, b in enumerate(bottlenecks):
    b['rank'] = k + 1

# ---------- KPI ----------
hired = [c0 for c0 in cases if c0.get('outcome') == 'найм']
lead_days = []
for c0 in hired:
    a = dt.datetime.fromisoformat(c0['start'])
    evs = sorted([e for e in ev_by_case[c0['id']] if e['a'] == 'A12'], key=lambda x: x['ts'])
    b = dt.datetime.fromisoformat(evs[-1]['ts']) if evs else dt.datetime.fromisoformat(c0['end'])
    lead_days.append((b - a).total_seconds() / 86400)
lead_days.sort()
median_lead = lead_days[len(lead_days) // 2] if lead_days else 0
touch_h = sum(e['dur'] for e in events)
total_span_d = sum((dt.datetime.fromisoformat(c0['end']) - dt.datetime.fromisoformat(c0['start'])).total_seconds() / 86400 for c0 in cases if c0['kind'] == 'application')
wait_total_d = sum(sum(v) for v in waits.values()) / 24
rework_n = sum(1 for e in events if e['rework'])

kpis = {
    'cases': 312, 'vacancyCases': 10, 'events': len(events), 'activities': len(ACTIVITIES),
    'avgLeadD': round(sum(lead_days) / max(1, len(lead_days)), 1),
    'medianLeadD': round(median_lead, 1),
    'hired': len(hired),
    'touchShare': round(touch_h / max(1, sum(sum(v) for v in waits.values()) + touch_h) * 100, 1),
    'waitShare': round(sum(sum(v) for v in waits.values()) / max(1, sum(sum(v) for v in waits.values()) + touch_h) * 100, 1),
    'rework': rework_n, 'reworkShare': round(rework_n / len(events) * 100, 1),
    'slaViol': round(sum(1 for b in bottlenecks if b['slaViolShare'] > 50) / max(1, len([b for b in bottlenecks if b['slaH']])) * 100, 0),
    'throughputWeek': round(312 / 12, 1),
    'avgCaseDays': round(total_span_d / 312, 1),
}

meta = {
    'generated': '2027-01-02', 'seed': 20270102,
    'source': 'hr.json (cortex-demos) + синтетический журнал processes',
    'period': {'start': START.isoformat(), 'end': END.isoformat()},
    'process': {'id': 'p-hire', 'label': 'Найм сотрудника: от заявки до испытательного срока', 'owner': 'Дирекция по персоналу'},
}

payload = 'window.HR_PROCESS = ' + json.dumps({
    'meta': meta,
    'activities': [{'id': a[0], 'label': a[1], 'short': a[2], 'kind': a[3], 'role': a[4], 'system': a[5],
                    'slaH': a[6], 'stage': a[7]} for a in ACTIVITIES],
    'events': events, 'cases': [{k: v for k, v in c0.items() if k != 'trace'} for c0 in cases],
    'transitions': [{'from': a, 'to': b, 'count': n, 'avgGapH': round(sum(trans_gap.get((a, b), [0])) / max(1, len(trans_gap.get((a, b), [0]))), 1)} for (a, b), n in trans.most_common()],
    'variants': variants_top,
    'bottlenecks': bottlenecks,
    'kpis': kpis,
}, ensure_ascii=False) + ';\n'
(ROOT / 'data-hr-process.js').write_text(payload, encoding='utf-8')
print('process events', len(events), 'cases', len(cases), '| kpi', json.dumps(kpis, ensure_ascii=False))
print('bottlenecks', [(b['activity'], b['avgWaitD'], b['slaViolShare'], b['excessDays']) for b in bottlenecks[:5]])
print('variants', len(variants), variants_top[:3])
print('size', (ROOT / 'data-hr-process.js').stat().st_size)
