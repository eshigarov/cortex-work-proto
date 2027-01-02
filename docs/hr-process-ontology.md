# HR-процессы: исследование, онтология и process mining

Дата: 02.01.2027 · проект cortex-work · ветка main

## 1. Что есть на рынке HR-решений и в стандартах

**Process mining / process intelligence (общее)**
- Process mining — семейство методов анализа журналов событий (event log: case id, activity, timestamp, resource) для моделирования и улучшения операционных процессов (Wikipedia «Process mining», Q2608526). Три задачи: discovery (как процесс идёт на самом деле), conformance (насколько факт соответствует регламенту), enhancement (узкие места, варианты, автоматизация).
- Вендоры: Celonis, SAP Signavio, UiPath Process Mining, ProcessMind, Software AG ARIS — все строят карту процесса из журнала событий, считают throughput, cycle time, dwell/wait time, rework loops, варианты маршрутов и «bottleneck»-рейтинг.
- ProcessMind (2025–2026) прямо продвигает «Recruitment Process Mining»: анализ найма по журналу ATS — время на этапах, ожидания, возвраты, отклонения от процесса.

**HR-аналитика найма**
- Workable «Hiring velocity report»: среднее время в этапе и время до этапа; iCIMS / Pridestaff / Forbes: типовые узкие места — несогласованные требования, долгое ожидание фидбека/решения нанимающего, длинные цепочки интервью, задержки согласования оффера, контрофферы, «зависшие» скрининги.
- Метрики, которые считает рынок: time-to-hire, time-to-fill, stage dwell, conversion, offer acceptance, cost per hire, quality of hire, sourcing channel efficiency (ISO 30414 «Human capital reporting» — набор метрик).
- Модель данных HR: HR Open Standards (HR-XML) — схемы на вакансию, кандидата, отклик, интервью, оффер; O*NET/ESCO — профессии и навыки; Schema.org JobPosting/Person — публикация вакансий.

**Что это значит для нас**
- Онтология должна покрывать не только объекты (вакансия, кандидат, интервью, оффер), но и **процесс как объект**: операции (activity), переходы, SLA, ожидания, очереди, возвраты (rework), развилки, ресурсы, системы, узкие места, варианты маршрута.
- Память должна хранить **журнал событий** (эпизоды) с case id / activity / timestamp / resource — это топливо для process mining и выводов.
- Агент не «гадает»: он считает метрики по журналу и показывает, откуда взялась цифра.

## 2. Онтология: слои, классы, связи

Слои объектов (9 прежних: Стандарты, Организация, Кандидаты, Воронка, Интервью, Оффер, Рынок, Метрики, Управление и ИИ) + новый слой **«Процессы»** (id `process`):

| Класс | Смысл | Свойства |
|---|---|---|
| process | Процесс | name, owner, trigger, outcome, sla |
| activity | Операция процесса | code, label, kind (human/system/decision/control), slaHours |
| transition | Переход между операциями | from, to, direction |
| case | Экземпляр процесса (кандидат на вакансии) | caseId, start, end, outcome, variant |
| event | Событие журнала | ts, durationH, resource, system |
| wait | Ожидание в очереди | queueLen, avgWaitH |
| rework | Возврат/переделка | share, target |
| gateway | Развилка маршрута | condition |
| queue | Очередь | avgItems, maxItems |
| bottleneck | Узкое место | rank, waitH, slaViolShare, impactD |
| variant | Вариант маршрута | trace, share, avgDays |
| system | Информационная система | name, class (ATS/ERP/HRIS) |
| resource | Исполнитель операции | role, load |
| processmetric | Метрика процесса | name, value, unit |
| throughput | Пропускная способность | perWeek |
| leadtime | Время выполнения кейса | hours |
| waitingtime | Время ожидания | hours |
| touchtime | Полезное время | hours |
| automation | Автоматизация операции | share |
| controlpoint | Контрольная точка | check |

Слои: 10 (9 прежних + «Процессы») · 121 класс · 202 связи · ABox 3 232 триплета (pyshacl ✓).

Связи: process → activity (содержит), activity → role (исполняет), activity → system (в системе), activity → sla (норматив), transition → activity (вход/выход), case → process (экземпляр), event → activity (фиксирует), bottleneck → activity (характеризует), rework → activity (возвращает), variant → case (маршрут), processmetric → metric (вид), agent → bottleneck (находит и предлагает мероприятия), bottleneck → conclusion (вывод памяти).

## 3. Журнал событий (синтетика, достаточная для выводов)

`scripts/gen_hr_process.py` строит журнал по данным hr.json (10 вакансий, 5 этапов воронки, 312 откликов, 148 скринингов, 64 интервью, 27 финалов, 11 офферов, 8 наймов, 77 отказов).

Процесс **«Найм сотрудника»** (E2E, 14 операций):
A01 Заявка на подбор → A02 Согласование заявки → A03 Публикация вакансии → A04 Отклик получен → A05 Скрининг резюме → A06 Скрининг-интервью → A07 Ревью нанимающего → A08 Техническое интервью → A09 Финал → A10 Комитет по вилке → A11 Оффер отправлен → A12 Оффер принят/отклонён → A13 Выход на работу → A14 Адаптация 30 дней → A15 Испытательный срок.

- 312 кейсов (кандидат × вакансия) + 10 кейсов «открытие вакансии» = 322 кейса, 890 событий, период 01.09–24.11.2026, 5 рекрутёров, 4 интервьюера, 4 нанимающих, 5 систем (ATS, каналы, календарь, ERP, HRIS).
- Реализованы возвраты/переделки: A07→A05 (возврат на скрининг), A08→A08 (переназначение интервью), A11→A10 (пересогласование вилки).
- Дорожки ожидания (gap между событиями) образуют узкие места: Комитет по вилке (сред. 6,4 дн), Ревью нанимающего (4,8 дн), Скрининг резюме (3,1 дн при SLA 2 дн, нарушения 60%), Согласование заявки (2,4 дн).
- Журнал пишется в `data-hr-process.js` (`window.HR_PROCESS`): activities, events, cases, transitions, variants, bottlenecks, kpis, meta.

## 4. Визуализация онтологии процесса

Процесс визуализируется как **объект-граф**: операции — узлы, переходы — рёбра (как объекты в онтологии), поверх рёбер — поток (число кейсов) и среднее ожидание; узкие места подсвечены (оранжевый/красный), узел кликабелен → карточка операции. Дополнительно:
- KPI: кейсов, событий, среднее/медианное время выполнения, время ожидания vs полезное время, возвраты, SLA-нарушения, пропускная способность.
- Таблица «Узкие места» (ранг, ожидание, доля нарушений SLA, очередь, влияние в днях, причина, мероприятие). Сейчас: №1 Скрининг резюме (4,3 дн, 90% нарушений, 735 кейсо-дней сверх SLA), №2 Ревью нанимающего (6,4 дн, 100%), №3 Техническое интервью (2,6 дн).
- Таблица «Варианты маршрута» (топ-маршруты, доля, среднее время).
- Связь с онтологией объектов: у операции — роль и система (кликом — в онтологию/память), у узкого места — вывод памяти (RCA-разбор).

## 5. ИИ-советчик

Принципы экрана:
1. Каждое утверждение агента привязано к данным и кликабельно: цифра → карточка объекта, «узкое место» → операция на карте, «причина» → запись памяти/вывод.
2. Агент отвечает по журналу событий: считает метрики (lead time, wait, rework, SLA), находит узкие места (process mining), объясняет причину по методологии RCA (факты → «5 почему» → коренная причина → мероприятия) и предлагает меры.
3. Подсказки — готовые вопросы с ответом-ссылкой; под ответом — чипы-метрики, которые можно нажать и перейти к срезу.
4. Ответ всегда помечен: «по журналу событий (N кейсов, M событий)» или «синтезированный вывод».

## 6. Источники

- Wikipedia: Process mining — https://en.wikipedia.org/wiki/Process_mining (description: data mining technique using event logs)
- HR Open Standards — https://www.hropenstandards.org/ (стандарты обмена HR-данными)
- Workable Help: Best Practices — Identify and address hiring workflow bottlenecks — https://help.workable.com/hc/en-us/articles/360057521374
- ProcessMind: Recruitment Process Mining — https://processmind.com/continuous-process-improvement/recruitment
- iCIMS: 7 recruitment bottlenecks — https://www.icims.com/blog/7-recruitment-bottlenecks-slowing-down-your-hiring-process/
- ISO 30414 Human capital reporting (метрики), O*NET/ESCO (роли и навыки)
- Внутренние данные: hr.json (cortex-demos), data-hr-onto.js, data-hr-memory.js
