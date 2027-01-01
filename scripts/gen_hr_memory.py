#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Память найма (cortex-work): семантические факты/правила/решения + эпизодические события.
Архитектура как в mining-proto: иерархия root → темы → сущности → факты, тип записи, провенанс, связи с классами онтологии.
"""
import json, random, datetime as dt
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
hr = json.load(open('/home/shigarov/cortex-demos/src/data/hr.json'))
onto_raw = (ROOT / 'data-hr-onto.js').read_text(encoding='utf-8')
onto = json.loads(onto_raw.split('=', 1)[1].strip().rstrip(';'))
CLASS_IDS = {c['id'] for c in onto['classes']}

TOPICS = [
    ('org', 'Организация', '#5b9dff', 'Вакансии, подразделения, роли и грейды.'),
    ('cand', 'Кандидаты', '#38c98f', 'Профили, скоринг, навыки и резерв.'),
    ('funnel', 'Воронка', '#22d3ee', 'Отклики, скрининг, переходы и SLA.'),
    ('interview', 'Интервью', '#f2a93b', 'Встречи, оценки, фидбек и решения.'),
    ('offer', 'Офферы и выход', '#e879f9', 'Офферы, условия, торг и адаптация.'),
    ('market', 'Источники и рынок', '#a78bfa', 'Каналы, стоимость, конкуренты и бенчмарки.'),
    ('analytics', 'Метрики и риски', '#ef5350', 'Time-to-hire, конверсия, риски и оповещения.'),
    ('rules', 'Регламенты и права', '#f59e0b', 'SLA, политики, согласия и хранение данных.'),
    ('decisions', 'Решения', '#c4b5fd', 'Принятые решения и уроки найма.'),
    ('asu', 'Управление и ИИ', '#8aa0b8', 'Память, модели, агент и провенанс.'),
    ('conclusions', 'Выводы', '#f97316', 'Разборы причин по данным: факты, «5 почему», коренная причина, мероприятия.'),
]
TOPIC_IDS = [t[0] for t in TOPICS]

nodes = []
seen = set()
def add(id, label, topic, parent, at, kind, note, src, links=None, extra=None):
    if id in seen:
        return
    seen.add(id)
    links = [l for l in (links or []) if l in CLASS_IDS]
    n = {'id': id, 'label': label, 'topic': topic, 'at': at, 'kind': kind, 'note': note, 'src': src, 'links': links}
    if parent:
        n['parent'] = parent
    if extra:
        n.update(extra)
    nodes.append(n)

START = '2026-09-01'
add('root', 'Компания · Найм', 'asu', None, START, 'корень',
    'Память найма за 3 месяца: вакансии, кандидаты, воронка, интервью, офферы, источники, метрики, правила и решения. Всё растёт из одного корня.',
    'Демо-контур · hr.json', ['org'])
for tid, tlabel, _, tnote in TOPICS:
    add('tp:' + tid, tlabel, tid, 'root', START, 'сущность', tnote, 'Схема памяти', [])

# ---------- семантическая память ----------
# вакансии
for v in hr['vacancies']:
    vid = 'sem:vac:' + v['id']
    add(vid, v['title'], 'org', 'tp:org', START, 'сущность',
        v['dept'] + ' · ' + v['grade'] + ' · открыта ' + str(v['daysOpen']) + ' дн · ' + str(v['found']) + '/' + str(v['target']) + ' · ' + v['salary'] + ' · ' + v['city'],
        'hr.json · vacancies', ['vacancy', 'role', 'dept', 'hm'])
    if v['daysOpen'] > 45:
        add('sem:vac:' + v['id'] + ':risk', v['title'] + ' — ' + str(v['daysOpen']) + ' дней без закрытия', 'analytics', vid, START, 'факт',
            'Приоритет ' + v['priority'] + ', найдено ' + str(v['found']) + ' из ' + str(v['target']) + '. Риск срыва квартального плана.',
            'Сигналы советника', ['vacancyrisk', 'risk', 'vacancy'])
    else:
        add('sem:vac:' + v['id'] + ':status', v['title'] + ' — в работе ' + str(v['daysOpen']) + ' дн', 'org', vid, START, 'факт',
            'Найдено ' + str(v['found']) + ' из ' + str(v['target']) + ', приоритет ' + v['priority'] + '.', 'hr.json', ['vacancy'])

# воронка
fun = hr['funnel']
add('sem:funnel', 'Воронка найма ' + str(fun[0]['count']) + ' → ' + str(fun[-1]['count']), 'funnel', 'tp:funnel', START, 'сущность',
    'Конверсия отклик → оффер 3,5% против цели 4%; узкое место — скрининг → интервью (43%).',
    'hr.json · funnel', ['funnel', 'stage', 'application'])
for f in fun:
    add('sem:funnel:' + f['stage'], f['stage'] + ': ' + str(f['count']) + ' (' + str(f['conv']) + '%)', 'funnel', 'sem:funnel', START, 'факт',
        'Этап воронки: ' + f['stage'] + ', конверсия ' + str(f['conv']) + '%.', 'hr.json · funnel', ['stage', 'funnel'])

# кандидаты (топ и риски)
for c0 in hr['candidates'][:8]:
    add('sem:cand:' + c0['id'], c0['name'] + ' · ' + c0['role'], 'cand', 'tp:cand', START, 'сущность',
        'Этап: ' + c0['stage'] + ' · скоринг ' + str(c0['score']) + ' · риск ' + c0['risk'] + ' · ' + c0['salary'] + ' · ' + c0['source'] + '. ' + c0['note'],
        'hr.json · candidates', ['candidate', 'scoring', 'source', 'resume'])
add('sem:cand:agg', 'Кандидаты в воронке · ' + str(len(hr['candidates'])), 'cand', 'tp:cand', START, 'сущность',
    'Средний скоринг 76; высокий риск — 13 кандидатов.', 'hr.json · candidates', ['candidate', 'scoring', 'pool'])
add('sem:cand:pool', 'Кадровый резерв · 12 профилей', 'cand', 'tp:cand', START, 'факт',
    'Сильные отказники прошлых вакансий; вернуть при пересмотре требований.', 'Память команды', ['pool', 'candidate'])

# интервью
add('sem:iv', 'Интервью · ' + str(len(hr['interviews'])) + ' встреч', 'interview', 'tp:interview', START, 'сущность',
    'Запланировано 6, проведено 4, средний балл 71. Фидбек по 5 встречам задерживается.', 'hr.json · interviews', ['interview', 'feedback', 'scorecard'])
for iv in hr['interviews'][:5]:
    add('sem:iv:' + iv['id'], iv['candidate'] + ' · ' + iv['type'], 'interview', 'sem:iv', iv['date'], 'факт',
        iv['role'] + ' · интервьюер ' + iv['interviewer'] + ' · оценка ' + str(iv['score']) + ' · ' + iv['status'] + '.',
        'hr.json · interviews', ['interview', 'interviewer', 'feedback'])

# офферы
add('sem:offer', 'Офферы · ' + str(fun[-1]['count']), 'offer', 'tp:offer', START, 'сущность',
    '11 офферов за период; 4 кандидата на этапе «оффер»; конверсия отклик → оффер 3,5%.', 'hr.json · funnel', ['offer', 'terms', 'acceptance'])
for c0 in [x for x in hr['candidates'] if x['stage'] == 'оффер']:
    add('sem:offer:' + c0['id'], 'Оффер ' + c0['name'] + ' · ' + c0['salary'], 'offer', 'sem:offer', START, 'факт',
        c0['role'] + ' · ' + c0['note'] + ' · риск ' + c0['risk'] + '.', 'hr.json · candidates', ['offer', 'candidate', 'salary'])

# источники и рынок
for s in hr['sources']:
    add('sem:src:' + s['source'], 'Источник ' + s['source'] + ' · ' + str(s['count']) + ' откликов → ' + str(s['hired']) + ' наймов', 'market', 'tp:market', START, 'сущность',
        'Затраты: ' + str(s['cost']) + ' ₽. Конверсия ' + str(round(s['hired'] / max(1, s['count']) * 100, 1)) + '%.', 'hr.json · sources', ['source', 'channel', 'cost'])
add('sem:market:bench', 'Зарплатный бенчмарк · специалист 320 тыс ₽', 'market', 'tp:market', START, 'факт',
    'Медиана по рынку выше оффера на 12% (280 против 320 тыс ₽) — риск отказа 40%.', 'Рынок труда · демо', ['salarybench', 'salary', 'competitor'])
add('sem:market:comp', 'Конкуренты активны на финалистах', 'market', 'tp:market', START, 'факт',
    'В заметках кандидатов — предложения конкурентов; ускорить решение по офферу.', 'Заметки рекрутеров', ['competitor', 'risk', 'offer'])

# метрики
add('sem:kpi', 'Метрики найма · ноябрь', 'analytics', 'tp:analytics', START, 'сущность',
    'Time-to-hire 34 дн, конверсия 3,5%, стоимость найма ~41 тыс ₽, офферов 11.', 'hr.json · kpi', ['metric', 'ttf', 'offerrate', 'costperhire'])
for mid, label, note, links in [
    ('ttf', 'Time-to-hire 34 дня · цель 30', 'Медиана по офферам за период; +4 дня к цели.', ['ttf', 'metric', 'sla']),
    ('conv', 'Конверсия отклик → оффер 3,5% · цель 4%', 'Узкое место — скрининг → интервью: 43%.', ['offerrate', 'metric', 'funnel']),
    ('cost', 'Стоимость найма ~41 тыс ₽', 'Платные источники: 660 тыс ₽ на 16 наймов; агентство — 480 тыс ₽ на 2.', ['costperhire', 'metric', 'cost']),
    ('risk', 'Вакансий > 45 дней: 3', 'Риск срыва квартального плана.', ['vacancyrisk', 'risk', 'vacancy']),
]:
    add('sem:kpi:' + mid, label, 'analytics', 'sem:kpi', START, 'факт', note, 'hr.json · kpi', links)

# риски и оповещения
for i, (title, note) in enumerate([
    ('Финалист ждёт оффер, конкурент активен', 'Кандидат на финале пять дней, статус не двигался. Закрытие на 2 недели раньше при быстром оффере.'),
    ('Вакансия 45 дней без финалистов', 'Воронка: 18 скринингов, ноль интервью. Требования шире рынка.'),
    ('18 резюме без ответа с 02.12', 'SLA скрининга — два дня. Кандидаты остывают.'),
    ('Оффер ниже рынка на 12%', 'Медиана 320 тыс ₽, в оффере 280 тыс ₽.'),
    ('Пять интервью без фидбека', 'Оценки не выставлены, кандидаты ждут.'),
]):
    add('sem:risk:' + str(i), title, 'analytics', 'tp:analytics', START, 'факт', note, 'Сигналы советника', ['risk', 'alert', 'recruiter'])

# регламенты
for i, (label, note) in enumerate([
    ('SLA скрининга — 2 дня', 'Ответ кандидату после отклика не дольше двух рабочих дней.'),
    ('Фидбек после интервью — 1 день', 'Оценка и рекомендация выставляются интервьюером в течение дня.'),
    ('Оффер выше 250 тыс ₽ — через комитет', 'Превышение вилки грейда согласует комитет.'),
    ('Скоринг ниже 50 — отказ на скрининге', 'Порог отсечения на этапе скрининга.'),
    ('Согласие ПДн до скрининга', 'Без согласия обработка данных кандидата запрещена (152-ФЗ, GDPR).'),
    ('Резюме хранится 6 месяцев', 'Срок хранения персональных данных кандидата.'),
]):
    add('sem:rule:' + str(i), label, 'rules', 'tp:rules', START, 'правило', note, 'Политика найма', ['policy', 'sla', 'consent'])

# решения
for i, (label, note) in enumerate([
    ('Пересмотреть вилку аналитика до рыночной', 'Оффер ниже рынка на 12% — согласовать 320 тыс ₽.'),
    ('Вернуть сильных отказников', 'Кандидаты с высоким скорингом прошлых вакансий в резерве.'),
    ('Приоритет V-102 и V-101', 'Дольше 45 дней, высокий приоритет — разобрать на этой неделе.'),
    ('Усилить реферал', 'Реферал: 4 найма из 42 откликов — лучшая конверсия.'),
    ('Разбирать резюме пачкой', '18 резюме без ответа — назначить разбор пачкой.'),
]):
    add('sem:dec:' + str(i), label, 'decisions', 'tp:decisions', START, 'решение', note, 'Решения команды найма', ['decision', 'lesson', 'memoryrecord'])

# управление и ИИ: память, модели, агент, провенанс
add('sem:ai:mem', 'Память найма · два слоя', 'asu', 'tp:asu', START, 'сущность',
    'Семантическая память — сущности, факты, правила и решения; эпизодическая — события журнала найма. Оба слоя в одном графе от корня компании.',
    'Схема памяти', ['memoryrecord', 'provenance', 'event'])
add('sem:ai:prov', 'Провенанс у каждой записи', 'asu', 'sem:ai:mem', START, 'факт',
    'У записи есть источник, дата и связи с классами онтологии; запись без провенанса в память не попадает.',
    'Политика памяти', ['provenance', 'datasource', 'memoryrecord'])
add('sem:ai:agent', 'Агент-советник найма', 'asu', 'tp:asu', START, 'сущность',
    'Видит те же данные, что и экран: вакансии, воронку, интервью, офферы, метрики и записи памяти. Гипотезы помечает отдельно.',
    'Настройки агента', ['agent', 'model'])
add('sem:ai:rule', 'Агент отвечает только по записям памяти', 'asu', 'tp:asu', START, 'правило',
    'Ответ строится по данным экрана и записям памяти с провенансом; внешние догадки не выдаются за факты.',
    'Политика ИИ', ['agent', 'memoryrecord', 'policy'])
add('sem:ai:onto', 'Связи памяти с онтологией: ' + str(len(onto['classes'])) + ' классов, ' + str(len(onto['relations'])) + ' связей', 'asu', 'tp:asu', START, 'факт',
    'Каждая запись ссылается на классы онтологии — онтология задаёт словарь, память хранит факты по этому словарю.',
    'data-hr-onto.js', ['model', 'integration', 'memoryrecord'])
add('sem:ai:dec', 'Провенанс — обязательное поле записи', 'asu', 'tp:asu', START, 'решение',
    'Записи без источника и даты не сохраняем; при импорте из внешних систем провенанс проставляется автоматически.',
    'Решение команды', ['provenance', 'decision', 'integration'])
add('sem:ai:epi', 'Журнал найма · ' + str(len(hr['feed'])) + ' базовых событий', 'asu', 'tp:asu', START, 'факт',
    'Эпизоды пишутся по мере работы воронки: отклик, скрининг, интервью, финал, оффер. Эпизоды — источник для метрик и обучения.',
    'hr.json · feed', ['event', 'metric', 'memoryrecord'])

# ---------- эпизодическая память ----------
rng = random.Random(20261230)
start_d = dt.date(2026, 9, 1)
end_d = dt.date(2026, 11, 24)

STAGE_ORDER = ['отклик', 'скрининг', 'интервью', 'финал', 'оффер']
STAGE_TOPIC = {'отклик': 'funnel', 'скрининг': 'funnel', 'интервью': 'interview', 'финал': 'interview', 'оффер': 'offer'}
IV_BY_CAND = {}
for iv0 in hr['interviews']:
    IV_BY_CAND.setdefault(iv0['candidate'], []).append(iv0)

feed = [dict(e) for e in hr['feed']]
_ev = [400]


def clamp(d):
    return max(start_d, min(end_d, d))


def ev(cand, date, text, stage):
    _ev[0] += 1
    feed.append({'id': 'EV-' + str(_ev[0]), 'date': clamp(date).isoformat(), 'candidate': cand['name'],
                 'role': cand['role'], 'text': text, 'stage': stage, 'vacancy': cand.get('vacancy', '')})


def add_trail(cand, end_date, upto):
    idx = STAGE_ORDER.index(upto) if upto in STAGE_ORDER else 0
    cur = clamp(end_date)
    spans = []
    for k in range(idx, -1, -1):
        dur = 2 + (rng.randrange(0, 5) if k else 0)
        s = clamp(cur - dt.timedelta(days=dur))
        spans.append([STAGE_ORDER[k], s, cur])
        cur = clamp(s - dt.timedelta(days=rng.randrange(0, 2)))
    spans.reverse()
    ivs0 = IV_BY_CAND.get(cand['name']) or []
    if ivs0:
        try:
            ivd = dt.date.fromisoformat(ivs0[0]['date'])
        except Exception:
            ivd = None
        if ivd:
            jj = next((i for i, sp in enumerate(spans) if sp[0] == 'интервью'), None)
            if jj is not None:
                delta = clamp(ivd) - spans[jj][1]
                for sp in spans:
                    sp[1] = clamp(sp[1] + delta)
                    sp[2] = clamp(sp[2] + delta)
    for stg, s, e in spans:
        if stg == 'отклик':
            ev(cand, s, 'отклик через «' + cand.get('source', 'hh') + '» · резюме разобрано агентом', 'отклик')
        elif stg == 'скрининг':
            ok = cand['score'] >= 50
            ev(cand, s, ('скрининг пройден' if ok else 'скрининг не пройден') + ' · скоринг ' + str(cand['score']), 'скрининг')
        elif stg == 'интервью':
            ivs = IV_BY_CAND.get(cand['name']) or []
            if ivs:
                iv0 = ivs[0]
                ev(cand, s, 'интервью (' + iv0['type'] + ') · ' + iv0['interviewer'] + ' · ' + iv0['status'] + ' · оценка ' + str(iv0['score']), 'интервью')
            else:
                ev(cand, s, 'интервью проведено · оценка ' + str(min(95, cand['score'] + rng.randrange(-8, 6))), 'интервью')
        elif stg == 'финал':
            ev(cand, s, 'кандидат вышел на финал · встреча с нанимающим руководителем', 'финал')
        else:
            if cand.get('hasOffer'):
                ev(cand, s, 'оффер отправлен · ' + cand['salary'], 'оффер')
                note = cand.get('note') or ''
                if 'контроффер' in note:
                    ev(cand, e, 'контроффер от текущего работодателя · ожидание решения', 'оффер')
                else:
                    ev(cand, e, 'оффер принят · выход согласован', 'оффер')
            else:
                ev(cand, s, 'обсуждение оффера · ' + cand['salary'], 'оффер')


# трассы реальных 30 кандидатов hr.json (у кого есть события в исходном feed — берём их как есть)
_feed_names = {e['candidate'] for e in hr['feed']}
for c0 in hr['candidates']:
    if c0['name'] in _feed_names:
        continue
    end0 = end_d - dt.timedelta(days=int(c0.get('daysInStage') or 0))
    add_trail(c0, end0, c0['stage'])

# поток остальных кандидатов периода — до 1000 эпизодов (демо-контур, HR_DATA)
SURNAMES = ['Абрамов', 'Богданов', 'Верещагин', 'Горбунов', 'Дьяков', 'Ершов', 'Жуков', 'Зимин', 'Игнатьев', 'Калинин',
            'Лаптев', 'Мещеряков', 'Никифоров', 'Осипов', 'Пантелеев', 'Рожков', 'Савельев', 'Тарасов', 'Устинов', 'Фомин',
            'Хомяков', 'Чернов', 'Шестаков', 'Щербаков', 'Юдин', 'Яковлев', 'Белоусов', 'Власов', 'Григорьев', 'Демидов']
INITIALS = ['А.', 'И.', 'С.', 'М.', 'Д.', 'Е.', 'О.', 'В.', 'П.', 'Н.']
VAC_LIST = hr['vacancies']
SRC_LIST = [s['source'] for s in hr['sources']]
synth_i = 0
while len(feed) < 1000 and synth_i < 600:
    synth_i += 1
    v0 = rng.choice(VAC_LIST)
    sal0 = (v0.get('salary') or '150–200 тыс.').split('–')[0].strip() + ' тыс.'
    sc0 = rng.randrange(44, 96)
    stg0 = rng.choices(STAGE_ORDER, weights=[34, 26, 22, 11, 7], k=1)[0]
    nm = SURNAMES[(synth_i - 1) % len(SURNAMES)] + ' ' + INITIALS[((synth_i - 1) // len(SURNAMES)) % len(INITIALS)]
    if synth_i > len(SURNAMES) * len(INITIALS):
        nm += ' ' + str(synth_i // (len(SURNAMES) * len(INITIALS)) + 1)
    c0 = {'id': 'C-S%03d' % synth_i, 'name': nm,
          'role': v0['title'], 'vacancy': v0['id'], 'stage': stg0, 'score': sc0,
          'source': rng.choice(SRC_LIST), 'salary': sal0, 'note': '', 'hasOffer': stg0 == 'оффер'}
    add_trail(c0, end_d - dt.timedelta(days=rng.randrange(0, 60)), stg0)

feed.sort(key=lambda e: (e['date'], e['id']))
for e in feed:
    topic = STAGE_TOPIC.get(e['stage'], 'funnel')
    add(e['id'], e['candidate'] + ' · ' + e['text'], topic, 'tp:' + topic, e['date'], 'событие',
        e['role'] + ' · этап: ' + e['stage'] + (' · вакансия ' + e['vacancy'] if e.get('vacancy') else ''),
        'Журнал найма · hr.json', ['event', 'candidate'] + (['vacancy'] if e['stage'] in ('интервью', 'финал', 'оффер') else []))

# ---------- выводы · разборы как в RCA ----------
fmap = {x['stage']: x for x in hr['funnel']}
rej = sorted(hr['rejections'], key=lambda r: -r['count'])
rej_total = sum(r['count'] for r in rej)
iv_all = hr['interviews']
iv_done = sum(1 for x in iv_all if x['status'] == 'проведено')
iv_plan = sum(1 for x in iv_all if x['status'] == 'запланировано')
iv_canc = sum(1 for x in iv_all if x['status'] == 'отменено')
iv_avg = round(sum(x['score'] for x in iv_all if x['status'] == 'проведено') / max(1, iv_done))
cand_all = hr['candidates']
high_risk = sum(1 for c in cand_all if c['risk'] == 'высокий')
counter_n = sum(1 for c in cand_all if 'контроффер' in (c.get('note') or ''))
vac_late = sorted([v for v in hr['vacancies'] if v['daysOpen'] > 45], key=lambda v: -v['daysOpen'])
target_total = sum(v['target'] for v in hr['vacancies'])
found_total = sum(v['found'] for v in hr['vacancies'])
src_agg = next((s for s in hr['sources'] if s['source'] == 'агентство'), None)
src_ref = next((s for s in hr['sources'] if s['source'] == 'реферал'), None)
hh = next((s for s in hr['sources'] if s['source'] == 'hh'), None)
cost_total = sum(s['cost'] for s in hr['sources'])
hire_total = sum(s['hired'] for s in hr['sources'])

CONCLUSIONS = [
    {
        'id': 'cn:funnel',
        'topic': 'conclusions',
        'label': 'Скрининг → интервью: теряется 84 из 148 кандидатов',
        'note': 'Конверсия отклик → оффер 3,5% при цели 4%. Основной разрыв — переход скрининг → интервью (43%): '
                'именно здесь воронка теряет больше всего кандидатов.',
        'facts': [
            '312 откликов → 148 скринингов (47%)',
            '148 → 64 интервью (43%): −84 кандидата',
            '64 → 27 финалов (42%) → 11 офферов (41%)',
            'итоговая конверсия 11 из 312 = 3,5% при цели 4%',
            'отказы: зарплата ' + str(rej[0]['count']) + ' из ' + str(rej_total) + ' (' + str(round(rej[0]['count'] / rej_total * 100)) + '%), '
            'нет отраслевого опыта ' + str(rej[1]['count']) + ' (' + str(round(rej[1]['count'] / rej_total * 100)) + '%)',
        ],
        'why': [
            ('Почему конверсия отклик → оффер ниже цели?', 'Основная потеря — переход скрининг → интервью: 84 из 148 кандидатов (57%) не доходят до интервью.'),
            ('Почему кандидаты не доходят до интервью?', '24 отказа из ' + str(rej_total) + ' — ожидания по зарплате, ' + str(rej[1]['count']) + ' — нет отраслевого опыта; часть резюме ждёт ответа дольше SLA скрининга.'),
            ('Почему ожидания по зарплате не совпадают?', 'Вилки вакансий ниже рыночного бенчмарка: 280 против 320 тыс. ₽ (−12%).'),
            ('Почему вилки ниже рынка?', 'Вилка задаётся при открытии вакансии и дальше не пересматривается — рынок не проверяется.'),
            ('Почему вилка не сверяется с рынком?', 'В регламенте открытия вакансии нет шага сверки с бенчмарком — коренная причина.'),
        ],
        'root': 'В регламенте открытия вакансии нет сверки вилки с рыночным бенчмарком',
        'branch': 'Метод',
        'evidence': 'hr.json: funnel, rejections, kpi, зарплатный бенчмарк',
        'actions': [
            ('Ввести сверку вилки с бенчмарком при открытии вакансии (чек-лист)', 'Системное (регламентное)', 'HR-директор', '2026-12-15', '−30% отказов по зарплате'),
            ('Пересмотреть вилку аналитика данных до 320 тыс. ₽', 'Корректирующее', 'Т. Орлова', '2026-12-10', 'оффер C-400 не уйдёт конкуренту'),
            ('Ответ на отклик в течение 2 рабочих дней (SLA скрининга)', 'Предупреждающее', 'Рекрутер', '2026-12-08', '0 резюме без ответа'),
        ],
        'effect': 'При снятии потерь на скрининге конверсия 3,5% → 4,1%',
        'links': ['funnel', 'stage', 'application', 'screening', 'offerrate', 'metric', 'sla', 'salarybench', 'reason'],
    },
    {
        'id': 'cn:late',
        'topic': 'conclusions',
        'label': 'Вакансии дольше 45 дней: V-102 (71 день) и V-101 (54 дня)',
        'note': 'План найма выполнен на ' + str(round(found_total / target_total * 100)) + '% (' + str(found_total) + ' из ' + str(target_total) + '). '
                'Обе «долгие» вакансии — высокого приоритета, по V-102 нет ни одного финалиста.',
        'facts': [
            'V-102 «Мастер участка пиролиза» — 71 день, найдено 0 из 1, вилка 220–260 тыс.',
            'V-101 «Инженер по надёжности» — 54 дня, найдено 1 из 2',
            'прогресс плана: ' + str(found_total) + ' из ' + str(target_total) + ' (' + str(round(found_total / target_total * 100)) + '%)',
            'KPI-плитка «вакансий > 45 дней» показывает 3 — по списку вакансий таких 2 (расхождение в исходных данных)',
        ],
        'why': [
            ('Почему V-102 открыта 71 день?', 'Приоритет высокий, но нет ни одного финалиста: 0 из 1.'),
            ('Почему нет финалистов?', 'Требования и зарплатные ожидания не сходятся: зарплата — главная причина отказов (' + str(rej[0]['count']) + ' из ' + str(rej_total) + ').'),
            ('Почему ожидания не сходятся?', 'Вилка 220–260 тыс. не сверена с рынком: бенчмарк 320 тыс. против 280 (−12%).'),
            ('Почему вилку не пересмотрели?', 'Пересмотр вилки идёт только по запросу нанимающего руководителя.'),
            ('Почему нет правила пересмотра?', 'Регламент не требует пересматривать вилку и требования вакансии, открытой дольше 45 дней — коренная причина.'),
        ],
        'root': 'Нет правила пересмотра вилки и требований по вакансии, открытой дольше 45 дней',
        'branch': 'Метод',
        'evidence': 'hr.json: vacancies, kpi, rejections, salarybench',
        'actions': [
            ('Пересмотреть вилку и требования V-102, согласовать с нанимающим руководителем', 'Корректирующее', 'Т. Орлова', '2026-12-05', 'V-102 в работе 71 → закрытие'),
            ('Еженедельный обзор вакансий > 45 дней с решением: вилка / требования / канал', 'Системное (регламентное)', 'HR-директор', '2026-12-11', '0 вакансий без плана'),
            ('Вернуть в воронку сильных отказников по V-101 (резерв)', 'Предупреждающее', 'Р. Смирнов', '2026-12-09', '2 финалиста за 2 недели'),
        ],
        'effect': 'Снятие риска срыва квартального плана по 2 вакансиям',
        'links': ['vacancy', 'vacancyrisk', 'plan', 'risk', 'hm', 'salary', 'metric'],
    },
    {
        'id': 'cn:cost',
        'topic': 'conclusions',
        'label': 'Агентство: 240 тыс. ₽ за найм против 30 тыс. ₽ у реферала',
        'note': 'Все ' + str(hire_total) + ' наймов обошлись в ' + str(cost_total // 1000) + ' тыс. ₽ (' + str(round(cost_total / hire_total / 100) * 100) + ' ₽ за найм). '
                'Каналы с оплатой дают разную цену найма, а самый дешёвый — реферал — получает меньше всего откликов.',
        'facts': [
            'агентство: ' + str(src_agg['count']) + ' откликов → ' + str(src_agg['hired']) + ' наймов, ' + str(src_agg['cost'] // 1000) + ' тыс. ₽ = ' + str(src_agg['cost'] // src_agg['hired'] // 1000) + ' тыс. ₽ за найм',
            'реферал: ' + str(src_ref['count']) + ' откликов → ' + str(src_ref['hired']) + ' наймов, ' + str(src_ref['cost'] // 1000) + ' тыс. ₽ = ' + str(src_ref['cost'] // src_ref['hired'] // 1000) + ' тыс. ₽ за найм',
            'hh: ' + str(hh['count']) + ' откликов → ' + str(hh['hired']) + ' наймов (' + str(round(hh['hired'] / hh['count'] * 100, 1)) + '%), без затрат',
            'всего: ' + str(cost_total // 1000) + ' тыс. ₽ на ' + str(hire_total) + ' наймов = ' + str(round(cost_total / hire_total)) + ' ₽ за найм',
        ],
        'why': [
            ('Почему стоимость найма 41 тыс. ₽ при бесплатном hh?', 'Одна треть наймов закрыта через агентство по 240 тыс. ₽ за найм.'),
            ('Почему агентство дорого?', 'Два найма из 28 откликов, фиксированная стоимость 480 тыс. ₽.'),
            ('Почему реферал не используется?', '42 отклика против 168 у hh: программу реферала не продвигают.'),
            ('Почему реферал не продвигают?', 'Эффект каналов не считается на уровне денег: в отчётах есть отклики и наймы, но нет цены найма.'),
            ('Почему нет такой метрики?', 'Атрибуция затрат по каналам не закреплена в правилах отчётности — коренная причина.'),
        ],
        'root': 'Нет правила отчётности cost per hire по каналам — бюджет распределяют без цифр',
        'branch': 'Метод',
        'evidence': 'hr.json: sources, kpi (стоимость найма)',
        'actions': [
            ('Ввести отчёт cost per hire по каналам (ежемесячно)', 'Системное (регламентное)', 'HR-аналитик', '2026-12-20', 'прозрачная цена канала'),
            ('Перераспределить бюджет: агентство точечно на 1–2 роли', 'Корректирующее', 'HR-директор', '2026-12-15', '480 → ≤240 тыс. ₽'),
            ('Продвинуть реферал: выплата и напоминание о бонусах', 'Предупреждающее', 'Рекрутер', '2026-12-12', 'реферал 42 → 80+ откликов'),
        ],
        'effect': 'Цена найма 41 → ~25 тыс. ₽ при том же плане',
        'links': ['source', 'channel', 'cost', 'costperhire', 'referral', 'agency', 'metric'],
    },
    {
        'id': 'cn:interviews',
        'topic': 'conclusions',
        'label': 'Отменяется 4 из 10 интервью (40%), средний балл проведённых — ' + str(iv_avg),
        'note': 'Интервью отменяются без переноса, а фидбек по проведённым приходит с задержкой — '
                'кандидаты остывают, этап «интервью» теряет 42% перехода.',
        'facts': [
            'интервью: ' + str(iv_done) + ' проведено · ' + str(iv_plan) + ' запланировано · ' + str(iv_canc) + ' отменено',
            'средний балл проведённых: ' + str(iv_avg),
            'один кандидат (В. Зайцев) прошёл два технических интервью подряд',
            'фидбек по 5 встречам задерживается (семантическая память, сем:iv)',
        ],
        'why': [
            ('Почему 40% интервью отменены?', 'Отмены без переноса: IV-302, IV-303, IV-304, IV-308.'),
            ('Почему встречи отменяются?', 'Слот не подтверждается ни кандидатом, ни интервьюером до дня встречи.'),
            ('Почему нет подтверждения?', 'Напоминания и правила переноса в процессе нет.'),
            ('Почему нет напоминаний?', 'SLA этапа «интервью» не закреплён — работает практика «как договорились».'),
            ('Почему SLA не закреплён?', 'Регламент описывает только скрининг и оффер — коренная причина.'),
        ],
        'root': 'В регламенте нет SLA интервью: подтверждение слота и фидбек в течение дня',
        'branch': 'Метод',
        'evidence': 'hr.json: interviews, funnel (переход интервью → финал 42%)',
        'actions': [
            ('Подтверждение слота за 24 часа до встречи (напоминание кандидату и интервьюеру)', 'Системное (регламентное)', 'Т. Орлова', '2026-12-12', '−2 отмены из 4'),
            ('Перенос вместо отмены: минимум 2 слота в часы кандидата', 'Корректирующее', 'Рекрутер', '2026-12-09', 'сохранение 2 кандидатов/мес'),
            ('Фидбек в течение 1 рабочего дня после интервью', 'Предупреждающее', 'Интервьюеры', '2026-12-08', '5 фидбеков → 0 задержек'),
        ],
        'effect': 'Переход интервью → финал 42% → 50%',
        'links': ['interview', 'interviewplan', 'scorecard', 'feedback', 'sla', 'interviewer', 'stage'],
    },
    {
        'id': 'cn:risk',
        'topic': 'conclusions',
        'label': '13 из 30 кандидатов (43%) — высокий риск: контроффер в заметках у ' + str(counter_n),
        'note': 'Каждый второй финалист ждёт решение дольше, чем нужно, чтобы получить встречное предложение. '
                'Офферы при этом ниже рынка на 12%.',
        'facts': [
            'высокий риск: ' + str(high_risk) + ' из ' + str(len(cand_all)) + ' (' + str(round(high_risk / len(cand_all) * 100)) + '%)',
            'контроффер в заметках: ' + str(counter_n) + ' кандидатов',
            'time-to-hire 34 дня при цели 30',
            'на этапе оффера 4 кандидата, из них часть с пометкой контроффер',
        ],
        'why': [
            ('Почему 43% кандидатов — высокий риск?', 'Основные пометки: контроффер от текущего работодателя и нет опыта в отрасли.'),
            ('Почему контроффер возникает?', 'Решение по офферу принимается дольше, чем кандидат получает встречное предложение.'),
            ('Почему решение долгое?', 'Вилка и условия согласуются только после финала — комитет подключается в конце.'),
            ('Почему комитет в конце?', 'Порядок согласования не привязан к этапу: правило «оффер выше 250 тыс. — через комитет» не имеет дедлайна.'),
            ('Почему нет дедлайна?', 'В регламенте согласования вилки нет этапа предварительного одобрения — коренная причина.'),
        ],
        'root': 'Предварительное одобрение вилки не закреплено в регламенте: комитет подключается после финала',
        'branch': 'Метод',
        'evidence': 'hr.json: candidates, kpi (time-to-hire 34, офферы 11)',
        'actions': [
            ('Предварительное согласование вилки до финала для вакансий с оффером > 250 тыс. ₽', 'Системное (регламентное)', 'Комитет · HR-директор', '2026-12-15', 'time-to-hire 34 → 28 дн'),
            ('Держать финалистов в контакте: контакт не реже раза в 3 дня', 'Предупреждающее', 'Рекрутер', '2026-12-10', 'меньше отказов по контрофферу'),
            ('Вернуть сильных отказников из резерва (12 профилей)', 'Корректирующее', 'Р. Смирнов', '2026-12-14', '2–3 кандидата в воронку'),
        ],
        'effect': 'Доля высокого риска 43% → 25%, контрофферы как причина отказа 9 → 4',
        'links': ['candidate', 'risk', 'counteroffer', 'offer', 'approval', 'ttf', 'pool'],
    },
]


def conf_of(c):
    return min(95, 52 + 7 * len(c['facts']) + 4 * len(c['evidence'].split(',')))


for cc in CONCLUSIONS:
    cid = cc['id']
    add(cid, cc['label'], 'conclusions', 'tp:conclusions', '2026-11-25', 'вывод',
        cc['note'], 'Вывод по данным · ' + cc['evidence'],
        cc['links'],
        extra={'rca': {'facts': cc['facts'], 'why': [{'q': q, 'a': a} for q, a in cc['why']], 'root': cc['root'],
                       'branch': cc['branch'], 'confidence': conf_of(cc), 'evidence': cc['evidence'],
                       'actions': [{'title': t, 'type': ty, 'owner': ow, 'due': du, 'effect': ef} for t, ty, ow, du, ef in cc['actions']],
                       'effect': cc['effect']}})

sem = [n for n in nodes if n['kind'] in ('сущность', 'факт', 'правило', 'решение', 'вывод')]
epi = [n for n in nodes if n['kind'] == 'событие']
records = [n for n in nodes if n['id'] != 'root' and not n['id'].startswith('tp:')]
meta = {
    'start': START, 'end': '2026-11-24',
    'counts': {'total': len(records), 'semantic': len(sem), 'episodic': len(epi), 'topics': len(TOPICS),
               'conclusions': len(CONCLUSIONS),
               'hubs': sum(1 for n in nodes if n['id'].startswith('tp:'))},
    'kinds': {k: sum(1 for n in nodes if n['kind'] == k) for k in ['корень', 'сущность', 'факт', 'правило', 'решение', 'вывод', 'событие']},
    'source': 'scripts/gen_hr_memory.py · seed 20261230',
}
topics_js = [{'id': t[0], 'label': t[1], 'color': t[2], 'note': t[3], 'count': sum(1 for n in records if n['topic'] == t[0])} for t in TOPICS]
payload = 'window.HR_MEMORY = ' + json.dumps({'meta': meta, 'topics': topics_js, 'nodes': nodes, 'conclusions': [
    {'id': cc['id'], 'label': cc['label'], 'note': cc['note'], 'topic': cc['topic'], 'branch': cc['branch'], 'root': cc['root'],
     'facts': cc['facts'], 'why': [{'q': q, 'a': a} for q, a in cc['why']], 'evidence': cc['evidence'],
     'confidence': conf_of(cc), 'effect': cc['effect'],
     'actions': [{'title': t, 'type': ty, 'owner': ow, 'due': du, 'effect': ef} for t, ty, ow, du, ef in cc['actions']]}
    for cc in CONCLUSIONS]}, ensure_ascii=False) + ';\n'
payload += 'window.HR_DATA.feed = ' + json.dumps(feed, ensure_ascii=False) + ';\n'
(ROOT / 'data-hr-memory.js').write_text(payload, encoding='utf-8')
print('memory nodes', len(nodes), '| semantic', len(sem), '| episodic', len(epi), '| feed', len(feed), '| conclusions', len(CONCLUSIONS))
print('topics', [(t['id'], t['count']) for t in topics_js])
print('size', (ROOT / 'data-hr-memory.js').stat().st_size)
