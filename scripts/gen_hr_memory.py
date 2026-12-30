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
]
TOPIC_IDS = [t[0] for t in TOPICS]

nodes = []
seen = set()
def add(id, label, topic, parent, at, kind, note, src, links=None):
    if id in seen:
        return
    seen.add(id)
    links = [l for l in (links or []) if l in CLASS_IDS]
    n = {'id': id, 'label': label, 'topic': topic, 'at': at, 'kind': kind, 'note': note, 'src': src, 'links': links}
    if parent:
        n['parent'] = parent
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
days = (end_d - start_d).days + 1
names = [c['name'] for c in hr['candidates']]
role_pool = sorted({v['title'] for v in hr['vacancies']} | {c['role'] for c in hr['candidates']})
stage_weights = {'отклик': 34, 'скрининг': 26, 'интервью': 22, 'финал': 11, 'оффер': 7}
stage_keys = list(stage_weights.keys())
weights = [stage_weights[s] for s in stage_keys]
TEXTS = {
    'отклик': [('отклик получен', 6), ('резюме разобрано агентом', 3), ('отклик отклонён на скрининге', 1)],
    'скрининг': [('скрининг пройден', 6), ('скрининг не пройден', 2), ('ожидания по зарплате не совпали', 2)],
    'интервью': [('интервью назначено', 4), ('интервью проведено', 4), ('фидбек получен', 3), ('интервью перенесено', 1)],
    'финал': [('кандидат вышел на финал', 4), ('финальное интервью пройдено', 3), ('обсуждение оффера', 2)],
    'оффер': [('оффер отправлен', 3), ('оффер принят', 3), ('оффер отклонён', 1), ('контроффер от работодателя', 1)],
}
def wchoice(lst):
    items, wts = zip(*lst)
    return rng.choices(items, weights=wts, k=1)[0]
STAGE_TOPIC = {'отклик': 'funnel', 'скрининг': 'funnel', 'интервью': 'interview', 'финал': 'interview', 'оффер': 'offer'}
feed = []
# сохраняем 12 исходных событий
for e in hr['feed']:
    feed.append(dict(e))
EPI_N = 1000 - len(feed)
for i in range(EPI_N):
    d = start_d + dt.timedelta(days=rng.randrange(days))
    stg = rng.choices(stage_keys, weights=weights, k=1)[0]
    e = {
        'id': 'EV-' + str(1000 + i),
        'date': d.isoformat(),
        'candidate': rng.choice(names),
        'role': rng.choice(role_pool),
        'text': wchoice(TEXTS[stg]),
        'stage': stg,
    }
    feed.append(e)
feed.sort(key=lambda e: (e['date'], e['id']))
for e in feed:
    topic = STAGE_TOPIC.get(e['stage'], 'funnel')
    add(e['id'], e['candidate'] + ' · ' + e['text'], topic, 'tp:' + topic, e['date'], 'событие',
        e['role'] + ' · этап: ' + e['stage'],
        'Журнал найма · hr.json', ['event', 'candidate'] + (['vacancy'] if e['stage'] in ('интервью', 'финал', 'оффер') else []))

sem = [n for n in nodes if n['kind'] in ('сущность', 'факт', 'правило', 'решение')]
epi = [n for n in nodes if n['kind'] == 'событие']
records = [n for n in nodes if n['id'] != 'root' and not n['id'].startswith('tp:')]
meta = {
    'start': START, 'end': '2026-11-24',
    'counts': {'total': len(records), 'semantic': len(sem), 'episodic': len(epi), 'topics': len(TOPICS),
               'hubs': sum(1 for n in nodes if n['id'].startswith('tp:'))},
    'kinds': {k: sum(1 for n in nodes if n['kind'] == k) for k in ['корень', 'сущность', 'факт', 'правило', 'решение', 'событие']},
    'source': 'scripts/gen_hr_memory.py · seed 20261230',
}
topics_js = [{'id': t[0], 'label': t[1], 'color': t[2], 'note': t[3], 'count': sum(1 for n in records if n['topic'] == t[0])} for t in TOPICS]
payload = 'window.HR_MEMORY = ' + json.dumps({'meta': meta, 'topics': topics_js, 'nodes': nodes}, ensure_ascii=False) + ';\n'
payload += 'window.HR_DATA.feed = ' + json.dumps(feed, ensure_ascii=False) + ';\n'
(ROOT / 'data-hr-memory.js').write_text(payload, encoding='utf-8')
print('memory nodes', len(nodes), '| semantic', len(sem), '| episodic', len(epi), '| feed', len(feed))
print('topics', [(t['id'], t['count']) for t in topics_js])
print('size', (ROOT / 'data-hr-memory.js').stat().st_size)
