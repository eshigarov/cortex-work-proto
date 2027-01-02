#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""HR-онтология найма (TBox + SHACL + ABox) и экспорт data-hr-onto.js.
Архитектура как в mining-proto: полосы (layers) → классы → связи → TTL → SHACL → ABox → pyshacl.
"""
import json, os, re, datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ONT = ROOT / 'ontology'; ONT.mkdir(exist_ok=True)
hr = json.load(open('/home/shigarov/cortex-demos/src/data/hr.json'))

LAYERS = [
    ('base', 'Верхний уровень и стандарты', 'Стандарты, документы, согласия и провенанс — фундамент онтологии.'),
    ('org', 'Организация и роли', 'Компания → подразделение → вакансия → роль → грейд; нанимающий, рекрутер, команда.'),
    ('cand', 'Кандидаты и профиль', 'Кандидат, резюме, навыки, опыт, образование, источники и скоринг.'),
    ('funnel', 'Воронка и этапы', 'Стадии, переходы, SLA, скрининг, отказы и причины.'),
    ('interview', 'Интервью и оценка', 'Интервью, вопросы, скоркарты, фидбек, тесты и решение комитета.'),
    ('offer', 'Оффер и выход', 'Оффер, условия, согласования, переговоры, выход и адаптация.'),
    ('market', 'Источники и рынок', 'Каналы, кампании, стоимость, конкуренты и зарплатные бенчмарки.'),
    ('analytics', 'Метрики и риски', 'Метрики найма, план, прогноз, риски вакансий, оповещения и отчёты.'),
    ('asu', 'Управление и ИИ', 'События, память, модели, агент, уроки, интеграции и источники данных.'),
    ('process', 'Процессы', 'Процесс как объект: операции, переходы, SLA, ожидания, очереди, возвраты, варианты маршрута, узкие места, системы и ресурсы.'),
]

C = []
def c(id, layer, label, note, props=None, kind='сущность', n=0):
    C.append({'id': id, 'layer': layer, 'label': label, 'note': note, 'props': props or [], 'kind': kind, 'n': n})

# ---- base
c('standard', 'base', 'Стандарт', 'Внешняя нормативная основа: HR Open Standards (HR-XML), ESCO, O*NET/SOC, ISO 30414, Schema.org (JobPosting, Person), GDPR/152-ФЗ, W3C OWL 2/SHACL/PROV-O.', [('code', 'str'), ('scope', 'str'), ('url', 'str')], 'категория', 8)
c('doc', 'base', 'Документ', 'Документ-основание: резюме, оффер, согласие ПДн, акт, регламент.', [('kind', 'enum'), ('date', 'date')], 'документ', 5)
c('policy', 'base', 'Политика / регламент', 'Правило найма: SLA скрининга 2 дня, вилка до 250 тыс. без комитета, хранение резюме 6 мес.', [('code', 'str'), ('owner', 'ref')], 'правило', 4)
c('consent', 'base', 'Согласие ПДн', 'Юридическое основание обработки персональных данных кандидата (152-ФЗ, GDPR).', [('candidate', 'ref'), ('at', 'date'), ('expires', 'date')], 'документ', 30)

# ---- org
c('org', 'org', 'Компания', 'Промышленный холдинг с подразделениями и площадками.', [('name', 'str')], 'сущность', 1)
c('dept', 'org', 'Подразделение', 'Заказчик вакансии: ТОиР, Производство, Цифровизация, Закупки…', [('name', 'str'), ('head', 'ref')], 'категория', 9)
c('unit', 'org', 'Участок / функция', 'Группа ролей внутри подразделения.', [('name', 'str')], 'категория', 6)
c('location', 'org', 'Локация', 'Город/удалёнка и площадка работы.', [('city', 'str'), ('remote', 'bool')], 'категория', 6)
c('vacancy', 'org', 'Вакансия', 'Открытая позиция: подразделение, грейд, приоритет, срок открытия, вилка.', [('code', 'str'), ('title', 'str'), ('dept', 'ref'), ('grade', 'enum'), ('priority', 'enum'), ('daysOpen', 'int'), ('target', 'int'), ('found', 'int'), ('salary', 'str')], 'документ', 10)
c('requisition', 'org', 'Заявка на подбор', 'Заявка нанимающего: обоснование, бюджет, срок закрытия.', [('number', 'str'), ('approved', 'bool')], 'документ', 10)
c('role', 'org', 'Роль', 'Семейство ролей и профессия (ESCO/O*NET occupation).', [('name', 'str'), ('family', 'str')], 'категория', 18)
c('grade', 'org', 'Грейд', 'Уровень роли: рабочий, специалист, руководитель.', [('level', 'enum'), ('band', 'str')], 'категория', 4)
c('jobprofile', 'org', 'Профиль должности', 'Требования, задачи и навыки роли.', [('summary', 'str')], 'документ', 10)
c('hm', 'org', 'Нанимающий руководитель', 'Владелец вакансии.', [('name', 'str'), ('dept', 'ref')], 'человек', 10)
c('recruiter', 'org', 'Рекрутер', 'Ведёт вакансии и кандидатов, назначает интервью.', [('name', 'str'), ('role', 'enum')], 'человек', 3)
c('employee', 'org', 'Сотрудник', 'Работник компании; новый сотрудник после выхода.', [('name', 'str'), ('dept', 'ref'), ('hiredAt', 'date')], 'человек', 8)
c('team', 'org', 'Команда подбора', 'Рекрутеры и интервьюеры, распределение нагрузки.', [('size', 'int')], 'сущность', 1)
c('workload', 'org', 'Нагрузка', 'Число активных вакансий и интервью на рекрутера.', [('vacancies', 'int'), ('interviews', 'int')], 'показатель', 3)
c('budget', 'org', 'Бюджет найма', 'Бюджет на источники и агентства.', [('amount', 'int'), ('unit', 'str')], 'показатель', 1)

# ---- cand
c('candidate', 'cand', 'Кандидат', 'Составной профиль: контакты, резюме, навыки, этап, скоринг, риск.', [('name', 'str'), ('role', 'str'), ('stage', 'enum'), ('daysInStage', 'int'), ('score', 'int'), ('source', 'str'), ('salary', 'str'), ('city', 'str'), ('risk', 'enum')], 'человек', 30)
c('resume', 'cand', 'Резюме', 'Файл/парсинг резюме, версия и дата загрузки.', [('file', 'str'), ('parsed', 'bool'), ('at', 'date')], 'документ', 30)
c('profile', 'cand', 'Профиль кандидата', 'Нормализованный профиль: опыт, навыки, ожидания.', [('completeness', 'int')], 'документ', 30)
c('skill', 'cand', 'Навык', 'Компетенция (ESCO skill): надёжность оборудования, аналитика, КИПиА.', [('name', 'str'), ('type', 'enum')], 'показатель', 18)
c('competency', 'cand', 'Компетенция', 'Поведенческая/техническая компетенция и уровень.', [('name', 'str'), ('level', 'enum')], 'показатель', 12)
c('education', 'cand', 'Образование', 'ВУЗ/колледж, специальность, год.', [('institution', 'str'), ('major', 'str')], 'сущность', 24)
c('experience', 'cand', 'Опыт работы', 'Место работы, роль, период и отрасль (нефтехимия/производство).', [('company', 'str'), ('role', 'str'), ('years', 'decimal')], 'сущность', 60)
c('language', 'cand', 'Язык', 'Язык и уровень владения.', [('name', 'str'), ('level', 'enum')], 'категория', 20)
c('certificate', 'cand', 'Сертификат / допуск', 'Профессиональный сертификат и допуски.', [('name', 'str'), ('until', 'date')], 'документ', 9)
c('source', 'cand', 'Источник', 'Канал привлечения: hh, карьерный сайт, реферал, агентство, LinkedIn.', [('name', 'str'), ('count', 'int'), ('hired', 'int'), ('cost', 'int')], 'поток', 5)
c('referral', 'cand', 'Реферал', 'Внутренняя рекомендация сотрудника.', [('referrer', 'ref')], 'поток', 4)
c('agency', 'cand', 'Агентство', 'Внешний подрядчик по подбору.', [('name', 'str'), ('fee', 'int')], 'поток', 1)
c('pool', 'cand', 'Кадровый резерв', 'Сохранённые кандидаты на будущие вакансии.', [('size', 'int')], 'сущность', 12)
c('scoring', 'cand', 'Скоринг', 'Оценка соответствия профиля требованиям вакансии.', [('score', 'int'), ('threshold', 'int'), ('model', 'str')], 'показатель', 30)

# ---- funnel
c('stage', 'funnel', 'Этап воронки', 'Отклик, скрининг, интервью, финал, оффер.', [('name', 'str'), ('order', 'int')], 'этап', 5)
c('application', 'funnel', 'Отклик', 'Заявка кандидата на вакансию: дата, источник, статус.', [('at', 'date'), ('status', 'enum')], 'событие', 312)
c('funnel', 'funnel', 'Воронка найма', 'Сквозная воронка: конверсия от отклика до оффера.', [('from', 'stage'), ('to', 'stage'), ('conv', 'decimal')], 'показатель', 1)
c('transition', 'funnel', 'Переход этапа', 'Смена статуса кандидата с датой и инициатором.', [('at', 'date'), ('by', 'ref')], 'событие', 410)
c('sla', 'funnel', 'SLA этапа', 'Срок реакции на этапе: скрининг 2 дня, фидбек 1 день.', [('name', 'str'), ('hours', 'int')], 'правило', 5)
c('task', 'funnel', 'Задача рекрутера', 'Действие по кандидату: позвонить, назначить, напомнить.', [('due', 'date'), ('status', 'enum')], 'событие', 28)
c('reminder', 'funnel', 'Напоминание', 'Авто-напоминание по SLA.', [('at', 'date')], 'событие', 18)
c('screening', 'funnel', 'Скрининг', 'Короткий разговор: ожидания, срок выхода, вилка.', [('result', 'enum'), ('at', 'date')], 'событие', 148)
c('rejection', 'funnel', 'Отказ кандидату', 'Решение об отказе и причина.', [('reason', 'ref'), ('at', 'date')], 'событие', 77)
c('reason', 'funnel', 'Причина отказа', 'Зарплатные ожидания, нет опыта, техтест, контроффер…', [('name', 'str'), ('count', 'int')], 'причина', 6)
c('withdraw', 'funnel', 'Отказ кандидата', 'Кандидат сам снялся с процесса.', [('at', 'date'), ('reason', 'str')], 'событие', 12)
c('duplicate', 'funnel', 'Дубль кандидата', 'Повторный отклик/склейка профилей.', [('merged', 'bool')], 'событие', 7)

# ---- interview
c('interview', 'interview', 'Интервью', 'Встреча с оценкой, интервьюером и фидбеком.', [('candidate', 'ref'), ('role', 'str'), ('date', 'date'), ('time', 'str'), ('type', 'enum'), ('interviewer', 'str'), ('score', 'int'), ('status', 'enum')], 'событие', 10)
c('interviewplan', 'interview', 'План интервью', 'Структура встречи: блоки, тайминг, участники.', [('blocks', 'int')], 'документ', 10)
c('question', 'interview', 'Вопрос интервью', 'Вопрос из банка под роль/компетенцию.', [('text', 'str'), ('competency', 'ref')], 'документ', 12)
c('scorecard', 'interview', 'Оценочный лист', 'Шкала оценки по критериям.', [('criteria', 'int'), ('scale', 'str')], 'документ', 10)
c('feedback', 'interview', 'Фидбек', 'Оценка интервьюера: сильные стороны, риски, рекомендация.', [('score', 'int'), ('decision', 'enum')], 'документ', 10)
c('interviewer', 'interview', 'Интервьюер', 'Проводит интервью и выставляет оценку.', [('name', 'str'), ('role', 'str')], 'человек', 6)
c('panel', 'interview', 'Панель интервью', 'Комиссия из нескольких интервьюеров.', [('members', 'int')], 'сущность', 4)
c('assessment', 'interview', 'Ассессмент', 'Проверка компетенций на кейсах.', [('result', 'enum')], 'событие', 8)
c('test', 'interview', 'Тестовое задание', 'Практическое задание с оценкой.', [('kind', 'str'), ('score', 'int')], 'событие', 9)
c('checklist', 'interview', 'Чек-лист', 'Проверка комплектности оценки.', [('items', 'int')], 'документ', 6)
c('decision', 'interview', 'Решение', 'Выбор: финал, оффер, отказ, пауза.', [('kind', 'enum'), ('at', 'date')], 'решение', 44)
c('committee', 'interview', 'Комитет', 'Согласование оффера выше порога вилки.', [('meets', 'date')], 'сущность', 4)

# ---- offer
c('offer', 'offer', 'Оффер', 'Предложение условий кандидату.', [('candidate', 'ref'), ('salary', 'str'), ('status', 'enum'), ('date', 'date')], 'документ', 11)
c('terms', 'offer', 'Условия оффера', 'Вилка, бонус, дата выхода, график, релокация.', [('salary', 'str'), ('bonus', 'str'), ('start', 'date')], 'документ', 11)
c('salary', 'offer', 'Зарплата', 'Вилка и медиана по рынку.', [('min', 'int'), ('max', 'int'), ('median', 'int')], 'показатель', 11)
c('bonus', 'offer', 'Бонус', 'Квартальный/годовой бонус.', [('amount', 'int')], 'показатель', 8)
c('approver', 'offer', 'Согласующий', 'Руководитель, который утверждает оффер.', [('name', 'str')], 'человек', 5)
c('approval', 'offer', 'Согласование', 'Маршрут утверждения оффера.', [('status', 'enum'), ('at', 'date')], 'событие', 11)
c('negotiation', 'offer', 'Переговоры', 'Обсуждение условий с кандидатом.', [('rounds', 'int')], 'событие', 12)
c('counteroffer', 'offer', 'Контроффер', 'Встречное предложение работодателя.', [('amount', 'int')], 'событие', 4)
c('acceptance', 'offer', 'Принятие оффера', 'Кандидат принял условия.', [('at', 'date')], 'событие', 8)
c('decline', 'offer', 'Отклонение оффера', 'Кандидат отказался от оффера.', [('reason', 'str')], 'событие', 3)
c('hire', 'offer', 'Выход на работу', 'Фактический старт сотрудника.', [('at', 'date')], 'событие', 8)
c('onboarding', 'offer', 'Адаптация', 'Программа первых месяцев.', [('days', 'int')], 'событие', 8)
c('mentor', 'offer', 'Наставник', 'Закреплённый наставник новичка.', [('name', 'str')], 'человек', 8)
c('probation', 'offer', 'Испытательный срок', 'Срок и результат испытательного.', [('months', 'int'), ('passed', 'bool')], 'событие', 8)

# ---- market
c('market', 'market', 'Рынок труда', 'Ситуация по ролям: дефицит, конкуренция, ставки.', [('region', 'str')], 'сущность', 1)
c('channel', 'market', 'Канал', 'Канал привлечения с метриками.', [('name', 'str'), ('conv', 'decimal'), ('value', 'decimal')], 'поток', 6)
c('media', 'market', 'Площадка', 'hh, LinkedIn, карьерный сайт, Авито.', [('name', 'str'), ('url', 'str')], 'поток', 5)
c('campaign', 'market', 'Кампания', 'Рекламная кампания по вакансии.', [('budget', 'int'), ('from', 'date'), ('to', 'date')], 'сущность', 4)
c('cost', 'market', 'Стоимость привлечения', 'Затраты на канал и за найм.', [('amount', 'int'), ('unit', 'str')], 'показатель', 5)
c('salarybench', 'market', 'Зарплатный бенчмарк', 'Медиана и диапазон по роли.', [('role', 'ref'), ('median', 'int')], 'показатель', 6)
c('competitor', 'market', 'Конкурент', 'Работодатель-конкурент по роли.', [('name', 'str'), ('offerDiff', 'decimal')], 'сущность', 5)
c('brand', 'market', 'Бренд работодателя', 'Показатели привлекательности.', [('nps', 'int')], 'показатель', 1)
c('careersite', 'market', 'Карьерный сайт', 'Собственный канал компании.', [('visits', 'int')], 'поток', 1)
c('hh', 'market', 'hh.ru', 'Основная площадка: 168 откликов → 6 наймов.', [('count', 'int'), ('hired', 'int')], 'поток', 1)

# ---- analytics
c('metric', 'analytics', 'Метрика найма', 'Базовая метрика: значение, единица, период.', [('name', 'str'), ('value', 'decimal'), ('unit', 'str')], 'показатель', 12)
c('ttf', 'analytics', 'Time-to-hire', 'Медиана до оффера: 34 дня (цель 30).', [('value', 'int'), ('target', 'int')], 'показатель', 1)
c('costperhire', 'analytics', 'Стоимость найма', 'Затраты на один найм: ~41 тыс ₽ по платным каналам.', [('value', 'int')], 'показатель', 1)
c('offerrate', 'analytics', 'Конверсия в оффер', 'Отклик → оффер: 3,5% против цели 4%.', [('value', 'decimal'), ('target', 'decimal')], 'показатель', 1)
c('qualityhire', 'analytics', 'Качество найма', 'Доля успешных испытательных сроков.', [('value', 'decimal')], 'показатель', 1)
c('risk', 'analytics', 'Риск', 'Риск найма: вероятность × эффект (ISO 31000).', [('level', 'enum'), ('effect', 'str')], 'причина', 5)
c('vacancyrisk', 'analytics', 'Риск вакансии', 'Срыв срока закрытия вакансии.', [('vacancy', 'ref'), ('score', 'int')], 'показатель', 3)
c('plan', 'analytics', 'План найма', 'Цель по закрытию вакансий и офферам.', [('hires', 'int'), ('period', 'str')], 'документ', 1)
c('forecast', 'analytics', 'Прогноз найма', 'Прогноз закрытия вакансий и потребности.', [('value', 'decimal')], 'показатель', 4)
c('alert', 'analytics', 'Оповещение', 'Сигнал советника: просрочка SLA, риск отказа, вилка ниже рынка.', [('title', 'str'), ('tone', 'enum')], 'событие', 6)
c('report', 'analytics', 'Отчёт', 'Сводка для HR-директора.', [('period', 'str')], 'документ', 4)
c('dashboard', 'analytics', 'Дашборд', 'Пульт найма и виджеты.', [('owner', 'ref')], 'документ', 2)

# ---- asu
c('event', 'asu', 'Событие (факт)', 'Запись журнала найма: что произошло, когда, по какому кандидату.', [('at', 'date'), ('kind', 'str')], 'событие', 1000)
c('memoryrecord', 'asu', 'Запись памяти', 'Семантическая или эпизодическая запись с провенансом.', [('kind', 'enum'), ('topic', 'str'), ('at', 'date'), ('src', 'str')], 'сущность', 0)
c('provenance', 'asu', 'Провенанс', 'Происхождение факта (PROV-O): кто, откуда, когда.', [('src', 'str'), ('at', 'date'), ('by', 'str')], 'документ', 1000)
c('model', 'asu', 'Модель / алгоритм', 'Скоринг соответствия, прогноз срока закрытия.', [('name', 'str'), ('version', 'str')], 'документ', 4)
c('agent', 'asu', 'Агент', 'ИИ-ассистент рекрутера: сводки, вопросы, риски.', [('name', 'str')], 'сущность', 3)
c('lesson', 'asu', 'Урок', 'Извлечённый урок из инцидента найма.', [('text', 'str')], 'решение', 5)
c('integration', 'asu', 'Интеграция', 'Обмен с hh, 1С, календарём, ERP.', [('system', 'str'), ('direction', 'enum')], 'сущность', 5)
c('datasource', 'asu', 'Источник данных', 'hh, ATS, календарь, опросы.', [('name', 'str'), ('kind', 'enum')], 'поток', 4)


# ---- process (процесс как объект)
c('process', 'process', 'Процесс', 'Процесс компании как объект: вход, выход, владелец, границы, SLA.', [('name', 'str'), ('owner', 'ref'), ('trigger', 'str'), ('outcome', 'str')], 'сущность', 1)
c('activity', 'process', 'Операция процесса', 'Шаг процесса: код, название, тип (человек/система/решение/контроль), SLA.', [('code', 'str'), ('label', 'str'), ('kind', 'enum'), ('slaHours', 'int')], 'этап', 14)
c('transition', 'process', 'Переход', 'Ребро процесса: от операции к операции, поток и среднее ожидание.', [('from', 'ref'), ('to', 'ref'), ('count', 'int')], 'связь', 20)
c('case', 'process', 'Экземпляр процесса', 'Кейс: кандидат на вакансии (или открытие вакансии).', [('caseId', 'str'), ('start', 'date'), ('end', 'date'), ('outcome', 'str')], 'сущность', 322)
c('event', 'process', 'Событие журнала', 'Запись журнала: активность, метка времени, длительность, ресурс, система.', [('ts', 'datetime'), ('durH', 'decimal'), ('resource', 'ref')], 'событие', 890)
c('wait', 'process', 'Ожидание', 'Разрыв между операциями: очередь и простой кейса.', [('queueLen', 'int'), ('avgWaitH', 'decimal')], 'показатель', 8)
c('rework', 'process', 'Возврат / переделка', 'Повтор операции: возврат на скрининг, переназначение интервью, пересогласование вилки.', [('share', 'decimal'), ('target', 'ref')], 'показатель', 3)
c('gateway', 'process', 'Развилка', 'Точка ветвления маршрута: пройден/отказ, комитет или нет.', [('condition', 'str')], 'категория', 4)
c('queue', 'process', 'Очередь', 'Скопление кейсов перед операцией.', [('avgItems', 'decimal'), ('maxItems', 'int')], 'показатель', 5)
c('bottleneck', 'process', 'Узкое место', 'Операция, где кейсы ждут дольше SLA и создаётся основной срок.', [('rank', 'int'), ('avgWaitH', 'decimal'), ('slaViolShare', 'decimal'), ('impact', 'decimal')], 'показатель', 8)
c('variant', 'process', 'Вариант маршрута', 'Типовой маршрут кейса (trace) и его доля.', [('trace', 'str'), ('share', 'decimal')], 'категория', 15)
c('system', 'process', 'Информационная система', 'ATS, ERP, HRIS, календарь, e-mail — где выполняется операция.', [('name', 'str'), ('class', 'enum')], 'сущность', 5)
c('resource', 'process', 'Ресурс процесса', 'Исполнитель операции: рекрутер, нанимающий, интервьюер, комитет.', [('name', 'str'), ('role', 'enum'), ('load', 'decimal')], 'человек', 12)
c('processmetric', 'process', 'Метрика процесса', 'KPI процесса: lead time, wait time, touch time, rework, throughput.', [('name', 'str'), ('value', 'decimal'), ('unit', 'str')], 'показатель', 8)
c('throughput', 'process', 'Пропускная способность', 'Число кейсов на выходе операции за период.', [('perWeek', 'decimal')], 'показатель', 14)
c('leadtime', 'process', 'Время выполнения', 'Полное время кейса от отклика до выхода на работу.', [('days', 'decimal')], 'показатель', 2)
c('waitingtime', 'process', 'Время ожидания', 'Суммарное ожидание кейса в очередях.', [('hours', 'decimal')], 'показатель', 1)
c('touchtime', 'process', 'Полезное время', 'Суммарная длительность операций, где кейс реально обрабатывают.', [('hours', 'decimal')], 'показатель', 1)
c('automation', 'process', 'Автоматизация', 'Доля операций, выполняемых системой без человека.', [('share', 'decimal')], 'показатель', 1)
c('controlpoint', 'process', 'Контрольная точка', 'Проверка или согласование внутри процесса (бюджет, комитет, испытательный срок).', [('check', 'str')], 'правило', 4)

# ---------------- relations ----------------
R = []
def r(s, t, rel, card='1..N'):
    R.append({'s': s, 't': t, 'rel': rel, 'card': card})

# base
r('standard', 'policy', 'задаёт', '1..N'); r('policy', 'doc', 'оформляется как', '1..N'); r('doc', 'consent', 'включает', '0..N')
r('consent', 'candidate', 'даёт', 'N..1'); r('policy', 'sla', 'устанавливает', '1..N'); r('doc', 'memoryrecord', 'подтверждает', '1..N')
# org
r('org', 'dept', 'состоит из', '1..N'); r('org', 'team', 'имеет', '1..N'); r('org', 'market', 'работает на', '1..1'); r('org', 'plan', 'планирует', '1..N')
r('dept', 'unit', 'делится на', '1..N'); r('dept', 'vacancy', 'заказывает', '0..N'); r('dept', 'hm', 'возглавляет', '1..1'); r('dept', 'budget', 'имеет', '1..1')
r('unit', 'role', 'включает', '1..N'); r('role', 'grade', 'имеет', '1..N'); r('role', 'jobprofile', 'описан в', '1..1'); r('role', 'skill', 'требует', '1..N')
r('vacancy', 'role', 'роль', 'N..1'); r('vacancy', 'grade', 'грейд', 'N..1'); r('vacancy', 'location', 'локация', 'N..1'); r('vacancy', 'hm', 'владелец', 'N..1')
r('vacancy', 'recruiter', 'ведёт', 'N..1'); r('vacancy', 'requisition', 'открыта по', '1..1'); r('vacancy', 'jobprofile', 'требует', '1..1'); r('vacancy', 'stage', 'проходит этапы', '1..N')
r('recruiter', 'vacancy', 'ведёт', '1..N'); r('recruiter', 'task', 'выполняет', '0..N'); r('recruiter', 'interview', 'назначает', '0..N'); r('team', 'recruiter', 'состоит из', '1..N')
r('team', 'workload', 'имеет', '1..1'); r('hm', 'interview', 'участвует в', '0..N'); r('hm', 'decision', 'принимает', '0..N'); r('employee', 'hm', 'может быть', '0..N')
# cand
r('candidate', 'resume', 'имеет', '1..N'); r('candidate', 'profile', 'описан в', '1..1'); r('candidate', 'skill', 'имеет', '0..N'); r('candidate', 'competency', 'обладает', '0..N')
r('candidate', 'education', 'получил', '0..N'); r('candidate', 'experience', 'имеет', '0..N'); r('candidate', 'language', 'знает', '0..N'); r('candidate', 'certificate', 'имеет', '0..N')
r('candidate', 'source', 'пришёл из', 'N..1'); r('candidate', 'scoring', 'оценён', '1..1'); r('candidate', 'application', 'подаёт', '1..N'); r('candidate', 'pool', 'в резерве', '0..1')
r('profile', 'candidate', 'принадлежит', 'N..1'); r('resume', 'doc', 'является', 'N..1'); r('scoring', 'model', 'использует', 'N..1'); r('scoring', 'skill', 'учитывает', '1..N')
r('source', 'channel', 'вид', '1..1'); r('source', 'referral', 'вид', '0..1'); r('source', 'agency', 'вид', '0..1'); r('source', 'cost', 'имеет', '1..1')
r('referral', 'employee', 'рекомендует', 'N..1'); r('agency', 'cost', 'стоит', '1..1'); r('pool', 'candidate', 'хранит', '0..N'); r('pool', 'vacancy', 'подходит к', '0..N')
# funnel
r('funnel', 'stage', 'состоит из', '1..N'); r('stage', 'transition', 'имеет', '1..N'); r('application', 'vacancy', 'на', 'N..1'); r('application', 'candidate', 'от', 'N..1')
r('application', 'stage', 'находится на', 'N..1'); r('application', 'source', 'источник', 'N..1'); r('transition', 'stage', 'меняет', 'N..1'); r('transition', 'candidate', 'касается', 'N..1')
r('sla', 'stage', 'ограничивает', '1..N'); r('sla', 'task', 'порождает', '0..N'); r('task', 'candidate', 'по', 'N..1'); r('task', 'reminder', 'имеет', '0..N')
r('screening', 'candidate', 'проводится с', 'N..1'); r('screening', 'vacancy', 'по', 'N..1'); r('screening', 'stage', 'этап', 'N..1'); r('screening', 'feedback', 'даёт', '0..1')
r('rejection', 'candidate', 'кандидату', 'N..1'); r('rejection', 'reason', 'причина', 'N..1'); r('rejection', 'vacancy', 'по', 'N..1'); r('application', 'rejection', 'завершается', '0..1')
r('withdraw', 'candidate', 'от', 'N..1'); r('withdraw', 'vacancy', 'по', 'N..1'); r('duplicate', 'candidate', 'склеивает', 'N..2'); r('reason', 'rejection', 'объясняет', '1..N')
# interview
r('interview', 'candidate', 'с', 'N..1'); r('interview', 'vacancy', 'по', 'N..1'); r('interview', 'interviewer', 'проводит', 'N..1'); r('interview', 'feedback', 'имеет', '0..1')
r('interview', 'scorecard', 'оценивается по', 'N..1'); r('interviewplan', 'interview', 'описывает', 'N..1'); r('interviewplan', 'question', 'включает', '1..N'); r('question', 'competency', 'проверяет', 'N..1')
r('panel', 'interviewer', 'состоит из', '1..N'); r('panel', 'interview', 'проводит', '0..N'); r('assessment', 'candidate', 'оценивает', 'N..1'); r('test', 'candidate', 'выполняет', 'N..1')
r('test', 'vacancy', 'по', 'N..1'); r('checklist', 'interview', 'сопровождает', 'N..1'); r('decision', 'candidate', 'о', 'N..1'); r('decision', 'interview', 'на основе', '0..N')
r('decision', 'hm', 'принимает', 'N..1'); r('committee', 'decision', 'утверждает', '1..N'); r('scorecard', 'competency', 'оценивает', '1..N')
# offer
r('offer', 'candidate', 'кандидату', 'N..1'); r('offer', 'vacancy', 'по', 'N..1'); r('offer', 'terms', 'содержит', '1..1'); r('terms', 'salary', 'включает', '1..1')
r('terms', 'bonus', 'включает', '0..1'); r('offer', 'approval', 'проходит', '1..1'); r('approval', 'approver', 'утверждает', '1..N'); r('approval', 'committee', 'при превышении вилки', '0..1')
r('offer', 'negotiation', 'сопровождается', '0..1'); r('negotiation', 'counteroffer', 'включает', '0..1'); r('offer', 'acceptance', 'завершается', '0..1'); r('offer', 'decline', 'завершается', '0..1')
r('acceptance', 'hire', 'приводит к', '1..1'); r('hire', 'employee', 'создаёт', '1..1'); r('hire', 'onboarding', 'запускает', '1..1'); r('onboarding', 'mentor', 'назначает', '1..1')
r('onboarding', 'probation', 'включает', '1..1'); r('employee', 'offer', 'пришёл по', '1..1'); r('committee', 'approver', 'состоит из', '1..N'); r('salary', 'salarybench', 'сравнивается с', '1..1')
# market
r('market', 'channel', 'состоит из', '1..N'); r('channel', 'source', 'даёт', '0..N'); r('channel', 'media', 'размещён на', '0..N'); r('channel', 'campaign', 'продвигает', '0..N')
r('campaign', 'vacancy', 'по', '0..N'); r('campaign', 'cost', 'стоит', '1..1'); r('media', 'careersite', 'вид', '0..1'); r('media', 'hh', 'вид', '0..1')
r('salarybench', 'role', 'по роли', 'N..1'); r('salarybench', 'market', 'часть', 'N..1'); r('competitor', 'salarybench', 'ориентируется на', '0..N'); r('competitor', 'vacancy', 'конкурирует за', '0..N')
r('brand', 'market', 'характеризует', '1..1'); r('channel', 'cost', 'имеет', '1..1'); r('source', 'channel', 'вид', '1..1')
# analytics
r('metric', 'funnel', 'измеряет', '0..N'); r('metric', 'vacancy', 'измеряет', '0..N'); r('ttf', 'metric', 'вид', '1..1'); r('costperhire', 'metric', 'вид', '1..1')
r('offerrate', 'metric', 'вид', '1..1'); r('qualityhire', 'metric', 'вид', '1..1'); r('vacancyrisk', 'vacancy', 'касается', 'N..1'); r('vacancyrisk', 'risk', 'оценивает', 'N..1')
r('risk', 'alert', 'порождает', '0..N'); r('alert', 'recruiter', 'адресовано', '0..N'); r('plan', 'vacancy', 'охватывает', '0..N'); r('plan', 'metric', 'цель', '1..N')
r('forecast', 'vacancy', 'прогноз', '0..N'); r('report', 'metric', 'агрегирует', '1..N'); r('report', 'dashboard', 'показывается на', '1..1'); r('dashboard', 'hm', 'для', '1..1')
r('ttf', 'sla', 'зависит от', '0..N'); r('qualityhire', 'probation', 'измеряет', 'N..1'); r('risk', 'market', 'учитывает', '0..1')
# asu
r('event', 'candidate', 'о', '0..N'); r('event', 'vacancy', 'о', '0..N'); r('event', 'provenance', 'имеет', '1..1'); r('memoryrecord', 'event', 'описывает', '0..1')
r('memoryrecord', 'provenance', 'имеет', '1..1'); r('memoryrecord', 'standard', 'опирается на', '0..N'); r('memoryrecord', 'decision', 'фиксирует', '0..N'); r('memoryrecord', 'lesson', 'содержит', '0..N')
r('agent', 'memoryrecord', 'читает', '0..N'); r('agent', 'alert', 'выдаёт', '0..N'); r('agent', 'report', 'собирает', '0..N'); r('model', 'scoring', 'лежит в основе', '1..N')
r('integration', 'datasource', 'подключает', 'N..1'); r('datasource', 'event', 'поставляет', '1..N'); r('decision', 'lesson', 'формирует', '0..N'); r('policy', 'memoryrecord', 'подтверждается', '0..N')


# process
r('process', 'activity', 'содержит', '1..N'); r('activity', 'role', 'исполняет', '0..1'); r('activity', 'system', 'выполняется в', '0..1')
r('activity', 'sla', 'имеет норматив', '0..1'); r('transition', 'activity', 'из', '1..1'); r('transition', 'activity', 'в', '1..1')
r('case', 'process', 'экземпляр', 'N..1'); r('case', 'variant', 'идёт по', '0..1'); r('event', 'activity', 'фиксирует', 'N..1')
r('event', 'case', 'принадлежит', 'N..1'); r('event', 'resource', 'выполняет', '0..1'); r('wait', 'activity', 'перед', '0..1')
r('bottleneck', 'activity', 'характеризует', 'N..1'); r('bottleneck', 'wait', 'измеряется', '0..1'); r('bottleneck', 'rework', 'включает', '0..0')
r('rework', 'activity', 'возвращает в', 'N..1'); r('gateway', 'transition', 'управляет', '0..N'); r('queue', 'activity', 'накапливается перед', '0..1')
r('processmetric', 'metric', 'вид', '0..1'); r('throughput', 'activity', 'на выходе', '0..1'); r('leadtime', 'case', 'измеряет', '0..N')
r('waitingtime', 'wait', 'суммирует', '0..N'); r('touchtime', 'event', 'суммирует', '0..N'); r('automation', 'activity', 'оценивает', '0..N')
r('controlpoint', 'activity', 'контролирует', '0..N'); r('agent', 'bottleneck', 'находит', '0..N'); r('bottleneck', 'memoryrecord', 'подтверждается', '0..N')
r('process', 'dept', 'владелец', '0..1'); r('activity', 'doc', 'регламентируется', '0..0'); r('process', 'processmetric', 'измеряется', '1..N')
r('variant', 'transition', 'состоит из', '0..N')

# ---------------- instance counts from data ----------------
counts = {
    'candidate': len(hr['candidates']), 'vacancy': len(hr['vacancies']), 'interview': len(hr['interviews']),
    'application': hr['funnel'][0]['count'], 'screening': sum(1 for c in hr['candidates'] if c['stage'] in ('скрининг','интервью','финал','оффер')) + 120,
    'offer': hr['funnel'][-1]['count'], 'hire': 8, 'rejection': sum(r['count'] for r in hr['rejections']),
    'reason': len(hr['rejections']), 'source': len(hr['sources']), 'channel': 6, 'alert': 6, 'dept': len({v['dept'] for v in hr['vacancies']}),
    'role': len({v['title'] for v in hr['vacancies']} | {c['role'] for c in hr['candidates']}), 'hm': len(hr['vacancies']), 'stage': len(hr['stages']),
    'skill': 18, 'question': 12, 'scorecard': 10, 'doc': 5, 'policy': 4, 'consent': len(hr['candidates']), 'employee': 8, 'scoring': len(hr['candidates']),
    'decision': 44, 'test': 9, 'assessment': 8, 'rejection': sum(r['count'] for r in hr['rejections']), 'event': 1000,
    'process': 1, 'activity': 14, 'transition': 20, 'case': 322, 'bottleneck': 8, 'variant': 15, 'resource': 12, 'system': 5, 'wait': 8, 'rework': 3, 'queue': 5, 'gateway': 4, 'processmetric': 8, 'controlpoint': 4,
}
for cl in C:
    if counts.get(cl['id']) is not None:
        cl['n'] = counts[cl['id']]

# ---------------- TTL export ----------------
PREFIX = """@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#> .
@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .
@prefix owl: <http://www.w3.org/2002/07/owl#> .
@prefix xsd: <http://www.w3.org/2001/XMLSchema#> .
@prefix skos: <http://www.w3.org/2004/02/skos/core#> .
@prefix sh: <http://www.w3.org/ns/shacl#> .
@prefix mc: <https://cortex-work.example/hr#> .
@prefix abox: <https://cortex-work.example/hr/abox#> .
@prefix : <https://cortex-work.example/hr#> .
"""
def esc(s): return s.replace('\\', '\\\\').replace('"', '\\"')
ttl = [PREFIX, '\n# TBox HR-онтологии найма (cortex-work). Сгенерировано scripts/gen_hr_ontology.py\n', '<https://cortex-work.example/hr> a owl:Ontology ;\n  rdfs:label "HR ontology · recruitment"@en ; rdfs:label "Онтология найма"@ru .\n']
for lid, label, note in LAYERS:
    ttl.append('mc:Layer_%s a owl:Class ; rdfs:label "%s"@ru ; rdfs:comment "%s"@ru .\n' % (lid, esc(label), esc(note)))
for cl in C:
    ttl.append('mc:%s a owl:Class ; rdfs:label "%s"@ru ; rdfs:comment "%s"@ru ; mc:layer "%s" ; mc:kind "%s" .\n' % (cl['id'], esc(cl['label']), esc(cl['note']), cl['layer'], cl['kind']))
    for p in cl['props']:
        ttl.append('mc:%s_%s a owl:DatatypeProperty ; rdfs:label "%s"@ru ; rdfs:domain mc:%s ; rdfs:range xsd:string .\n' % (cl['id'], p[0], esc(p[0]), cl['id']))
for i, rel in enumerate(R):
    pid = 'rel_%s_%s_%d' % (rel['s'], rel['t'], i)
    ttl.append('mc:%s a owl:ObjectProperty ; rdfs:label "%s"@ru ; rdfs:domain mc:%s ; rdfs:range mc:%s ; mc:card "%s" .\n' % (pid, esc(rel['rel']), rel['s'], rel['t'], rel['card']))
(ONT / 'hr.ttl').write_text('\n'.join(ttl), encoding='utf-8')

# ---------------- SHACL shapes ----------------
shapes = [PREFIX, '\n# SHACL-контракт ядра HR-онтологии\n']
SH = [
    ('CandidateShape', 'candidate', [
        ('mc:name', 'sh:minCount 1 ; sh:datatype xsd:string'),
        ('mc:stage', 'sh:minCount 1 ; sh:in ( "отклик" "скрининг" "интервью" "финал" "оффер" )'),
        ('mc:score', 'sh:minCount 1 ; sh:datatype xsd:integer ; sh:minInclusive 0 ; sh:maxInclusive 100'),
        ('mc:source', 'sh:minCount 1'),
        ('mc:risk', 'sh:minCount 1 ; sh:in ( "низкий" "средний" "высокий" )'),
    ]),
    ('VacancyShape', 'vacancy', [
        ('mc:title', 'sh:minCount 1 ; sh:datatype xsd:string'),
        ('mc:dept', 'sh:minCount 1'),
        ('mc:daysOpen', 'sh:minCount 1 ; sh:datatype xsd:integer ; sh:minInclusive 0'),
        ('mc:priority', 'sh:minCount 1 ; sh:in ( "высокий" "средний" "низкий" )'),
    ]),
    ('InterviewShape', 'interview', [
        ('mc:candidate', 'sh:minCount 1'),
        ('mc:date', 'sh:minCount 1'),
        ('mc:status', 'sh:minCount 1 ; sh:in ( "запланировано" "проведено" "отменено" )'),
        ('mc:score', 'sh:minCount 1 ; sh:datatype xsd:integer ; sh:minInclusive 0 ; sh:maxInclusive 100'),
    ]),
    ('SourceShape', 'source', [
        ('mc:name', 'sh:minCount 1'),
        ('mc:count', 'sh:minCount 1 ; sh:datatype xsd:integer ; sh:minInclusive 0'),
        ('mc:hired', 'sh:minCount 1 ; sh:datatype xsd:integer ; sh:minInclusive 0'),
    ]),
    ('MemoryRecordShape', 'memoryrecord', [
        ('mc:kind', 'sh:minCount 1 ; sh:in ( "семантическая" "эпизодическая" )'),
        ('mc:at', 'sh:minCount 1'),
        ('mc:src', 'sh:minCount 1'),
    ]),
]
for name, target, props in SH:
    shapes.append('mc:%s a sh:NodeShape ;\n  sh:targetClass mc:%s ;\n%s .\n' % (name, target, ' ;\n'.join('  sh:property [ sh:path %s ; %s ]' % (p, c) for p, c in props)))
(ONT / 'hr-shapes.ttl').write_text('\n'.join(shapes), encoding='utf-8')

# ---------------- ABox from demo data ----------------
def lit(s): return '"%s"' % str(s).replace('\\', '\\\\').replace('"', '\\"')
ab = [PREFIX, '\n# ABox: экземпляры найма из демо-данных\n']
for v in hr['vacancies']:
    ab.append('abox:vac_%s a mc:vacancy ; mc:title %s ; mc:dept %s ; mc:grade %s ; mc:priority %s ; mc:daysOpen %d ; mc:target %d ; mc:found %d ; mc:city %s ; mc:salary %s .\n' % (
        v['id'].replace('-', '_'), lit(v['title']), lit(v['dept']), lit(v['grade']), lit(v['priority']), v['daysOpen'], v['target'], v['found'], lit(v['city']), lit(v['salary'])))
for cnd in hr['candidates']:
    ab.append('abox:cand_%s a mc:candidate ; mc:name %s ; mc:role %s ; mc:stage %s ; mc:daysInStage %d ; mc:score %d ; mc:source %s ; mc:salary %s ; mc:city %s ; mc:risk %s ; mc:note %s ; mc:vacancy abox:vac_%s .\n' % (
        cnd['id'].replace('-', '_'), lit(cnd['name']), lit(cnd['role']), lit(cnd['stage']), cnd['daysInStage'], cnd['score'], lit(cnd['source']), lit(cnd['salary']), lit(cnd['city']), lit(cnd['risk']), lit(cnd['note']), cnd['vacancy'].replace('-', '_')))
for iv in hr['interviews']:
    ab.append('abox:iv_%s a mc:interview ; mc:candidate %s ; mc:role %s ; mc:date %s ; mc:time %s ; mc:type %s ; mc:interviewer %s ; mc:score %d ; mc:status %s .\n' % (
        iv['id'].replace('-', '_'), lit(iv['candidate']), lit(iv['role']), lit(iv['date']), lit(iv['time']), lit(iv['type']), lit(iv['interviewer']), iv['score'], lit(iv['status'])))
for s in hr['sources']:
    ab.append('abox:src_%s a mc:source ; mc:name %s ; mc:count %d ; mc:hired %d ; mc:cost %d .\n' % (
        re.sub(r'[^a-zA-Z0-9_]', '_', s['source']), lit(s['source']), s['count'], s['hired'], s['cost']))
(ONT / 'hr-abox.ttl').write_text('\n'.join(ab), encoding='utf-8')

# ---------------- validate ----------------
def validate():
    from rdflib import Graph, Namespace, RDF, Literal, BNode
    from pyshacl import validate as shval
    g = Graph(); g.parse(ONT / 'hr.ttl', format='turtle'); g.parse(ONT / 'hr-abox.ttl', format='turtle')
    sh = Graph(); sh.parse(ONT / 'hr-shapes.ttl', format='turtle')
    ok, rg, text = shval(g, shacl_graph=sh, inference='rdfs', abort_on_first=False)
    triples = len(g)
    # negative test: candidate score 150 must fail
    mc = Namespace('https://cortex-work.example/hr#'); ab = Namespace('https://cortex-work.example/hr/abox#')
    from rdflib import URIRef
    g2 = Graph(); g2.parse(ONT / 'hr.ttl', format='turtle')
    for t in [ (ab.bad, RDF.type, mc.candidate), (ab.bad, mc.name, Literal('Плохой кандидат')), (ab.bad, mc.stage, Literal('отклик')),
               (ab.bad, mc.score, Literal(150)), (ab.bad, mc.source, Literal('hh')), (ab.bad, mc.risk, Literal('низкий')) ]:
        g2.add(t)
    ok2, _, _ = shval(g2, shacl_graph=sh, inference='rdfs', abort_on_first=False)
    print('TBox: classes', len(C), 'relations', len(R), 'layers', len(LAYERS))
    print('ABox triples:', triples, '| positive:', bool(ok), '| negative rejected:', not bool(ok2))
    assert ok, 'positive ABox must conform'
    assert not ok2, 'negative fixture must be rejected'
    return {'classes': len(C), 'relations': len(R), 'layers': len(LAYERS), 'aboxTriples': triples, 'tboxTriples': len(Graph().parse(ONT / 'hr.ttl', format='turtle')), 'conforms': True, 'negativeRejected': True}

stats = validate()

# ---------------- JS data ----------------
classes_js = []
for cl in C:
    classes_js.append({'id': cl['id'], 'layer': cl['layer'], 'name': cl['label'], 'kind': cl['kind'], 'n': cl['n'], 'desc': cl['note'], 'props': [{'id': p[0], 'type': p[1]} for p in cl['props']]})
rels_js = [{'s': x['s'], 't': x['t'], 'rel': x['rel'], 'card': x['card']} for x in R]
layer_js = [{'id': lid, 'label': label, 'note': note} for lid, label, note in LAYERS]
STD = [
    {'id': 'HR Open Standards', 'what': 'HR-XML-преемник: Recruiting & Staffing (PositionOpening, Candidate, Assessment, Interview, Offer), Onboarding.'},
    {'id': 'ESCO', 'what': 'Европейская классификация occupations / skills / qualifications (SKOS): роль → навык → квалификация.'},
    {'id': 'O*NET / SOC', 'what': 'Стандартизированные описания occupations, skills, abilities и work activities.'},
    {'id': 'ISO 30414', 'what': 'Метрики человеческого капитала: time-to-hire, cost-per-hire, quality of hire, текучесть.'},
    {'id': 'Schema.org', 'what': 'JobPosting, Person, Occupation, EducationalOccupationalCredential — лёгкая разметка вакансий.'},
    {'id': 'GDPR / 152-ФЗ', 'what': 'Согласие ПДн, сроки хранения, права субъекта данных.'},
    {'id': 'W3C OWL 2 / SHACL', 'what': 'Формальная онтология и валидация контрактов TBox и ABox.'},
    {'id': 'W3C PROV-O', 'what': 'Провенанс: кто, когда и из какого источника получил запись памяти.'},
]
TRIP = [
    ['Вакансия V-102', 'проходит этапы', '«Интервью»'], ['Кандидат C-400', 'отклик на', 'Вакансия V-103'],
    ['Кандидат C-400', 'навык', '«Аналитика данных»'], ['Интервью IV-300', 'с', 'Кандидат C-400'],
    ['Оффер O-7', 'кандидату', 'Кандидат C-400'], ['Вакансия V-102', 'владелец', 'Производство'],
    ['Источник hh', 'даёт', '168 откликов'], ['Память EV-1000', 'описывает', 'Скрининг'],
]
out = {
    'title': 'Онтология найма', 'note': 'Как устроено знание о найме: стандарты → организация → вакансия → кандидат → воронка → интервью → оффер → выход; источники, метрики и память. Полосы, классы, связи, TTL/SHACL/ABox.',
    'layers': layer_js, 'classes': classes_js, 'relations': rels_js, 'standards': STD, 'triples': TRIP,
    'validation': stats, 'source': 'ontology/hr.ttl · hr-shapes.ttl · hr-abox.ttl',
}
(ROOT / 'data-hr-onto.js').write_text('window.HR_ONTO = ' + json.dumps(out, ensure_ascii=False) + ';\n', encoding='utf-8')
print('written data-hr-onto.js', (ROOT / 'data-hr-onto.js').stat().st_size, 'bytes')
