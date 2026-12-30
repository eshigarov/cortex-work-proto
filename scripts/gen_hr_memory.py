#!/usr/bin/env python3
"""Генерирует ~1000 событий памяти найма (демо) в data-hr-memory.js на основе hr.json."""
import json, random, datetime as dt
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
hr = json.load(open('/home/shigarov/cortex-demos/src/data/hr.json'))
orig = hr['feed']                      # 12 исходных событий
stages = hr['stages']
role_pool = sorted({v['title'] for v in hr['vacancies']} | {c['role'] for c in hr['candidates']})
names = [c['name'] for c in hr['candidates']]
extra_names = ['А. Смирнов', 'Е. Волкова', 'И. Кузнецов', 'О. Соколова', 'Д. Попов', 'Н. Лебедева',
               'П. Морозов', 'Т. Новикова', 'С. Козлов', 'М. Фёдорова', 'В. Павлов', 'А. Орлова',
               'К. Зайцев', 'Л. Никитина', 'Р. Егоров', 'Ю. Белова', 'Г. Тарасов', 'З. Комарова',
               'Ф. Киселёв', 'Э. Громова', 'Б. Макаров', 'У. Захарова', 'Я. Виноградов', 'Х. Борисова']
names = names + extra_names

TEXTS = {
    'отклик': [('отклик получен', 6), ('резюме разобрано агентом', 3), ('отклик отклонён на скрининге', 1)],
    'скрининг': [('скрининг пройден', 6), ('скрининг не пройден', 2), ('ожидания по зарплате не совпали', 2)],
    'интервью': [('интервью назначено', 4), ('интервью проведено', 4), ('фидбек получен', 3), ('интервью перенесено', 1)],
    'финал': [('кандидат вышел на финал', 4), ('финальное интервью пройдено', 3), ('обсуждение оффера', 2)],
    'оффер': [('оффер отправлен', 3), ('оффер принят', 3), ('оффер отклонён', 1), ('контроффер от работодателя', 1)],
}
def weighted(lst):
    items, w = zip(*lst)
    return random.choices(items, weights=w, k=1)[0]

rng = random.Random(20261230)
start = dt.date(2026, 9, 1)
end = dt.date(2026, 11, 24)
days = (end - start).days + 1
TOTAL = 1000
n_gen = TOTAL - len(orig)
events = list(orig)
stage_weights = {'отклик': 34, 'скрининг': 26, 'интервью': 22, 'финал': 11, 'оффер': 7}
stage_keys = list(stage_weights.keys())
w = [stage_weights[s] for s in stage_keys]
for i in range(n_gen):
    d = start + dt.timedelta(days=rng.randrange(days))
    stg = rng.choices(stage_keys, weights=w, k=1)[0]
    events.append({
        'id': f'EV-{1000 + i}',
        'date': d.isoformat(),
        'candidate': rng.choice(names),
        'role': rng.choice(role_pool),
        'text': weighted(TEXTS[stg]),
        'stage': stg,
    })
events.sort(key=lambda e: (e['date'], e['id']))
out = ROOT / 'data-hr-memory.js'
with open(out, 'w') as f:
    f.write('window.HR_DATA.feed = ' + json.dumps(events, ensure_ascii=False) + ';')
print('events', len(events), 'orig', len(orig), 'dates', events[0]['date'], events[-1]['date'])
from collections import Counter
print('stages', Counter(e['stage'] for e in events))
print('size', out.stat().st_size)
