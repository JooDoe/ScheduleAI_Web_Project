# ScheduleAI — веб-панель AI-системы учебного планирования

**Дипломный проект** (РТУ МИРЭА, Институт искусственного интеллекта, 2026 — защищён на «отлично»).

Веб-панель для системы автоматического составления учебных расписаний. Пользователь управляет курсами, темами и расписанием из браузера; вся бизнес-логика (генерация и проверка расписаний, документы) выполняется в **n8n**-workflow, данные хранятся в **Google Sheets**. Приложение в репозитории — проект **`N8nWebhookApp`**.

**Стек:** ASP.NET Core 8 (C#) · JavaScript · Razor · n8n (webhooks) · Google Sheets

## Возможности

- **Курсы и темы** — добавление, удаление, редактирование; просмотр в HTML-таблицах.
- **Составление расписания** — генерация в n8n, вывод в редактируемую прямо в браузере таблицу (добавление и удаление строк, сброс правок).
- **Сохранение и дублирование** — выгрузка отредактированного расписания в Google Sheets, копирование на новый лист.
- **Проверка на ошибки** — валидация расписания с выводом результата.
- **Документы по строке таблицы** — индивидуальный план, ФОС (фонд оценочных средств), определение критической темы курса.

## Архитектура

```
Браузер (JS, редактируемые таблицы)
        │  кнопки панели
        ▼
ASP.NET Core 8 (N8nController: /api/n8n/...)
        │  POST на Production URL из appsettings.json
        ▼
n8n workflows (генерация, проверка, документы)
        │
        ▼
Google Sheets (хранение расписаний и планов)
```

Каждой кнопке панели соответствует свой webhook в n8n; ответ возвращается в обёртке `{ "success", "statusCode", "body" }` и отображается таблицей или текстом в блоке «Результат».

---

## Требования

- **.NET SDK 8** (или 6+). Скачать: https://aka.ms/dotnet-download

Проверка:

```bash
dotnet --list-sdks
```

## Настройка n8n

1. Откройте `N8nWebhookApp/appsettings.json`, секция **`N8n`**.
2. Вставьте **Production URL** из узла Webhook (не Test URL для постоянной работы).
3. Workflow в n8n должен быть **Active** (включён).
4. В узле Webhook метод **POST** (приложение всегда шлёт POST с телом `{}`).
5. На каждое действие — **свой** webhook (свой workflow или свой Path) → **свой** URL в конфиге.

Поля в `appsettings.json`:

| Поле | Кнопка |
|------|--------|
| `AddCourseWebhookUrl` | Добавить курс |
| `DeleteCourseWebhookUrl` | Удалить курс |
| `EditCourseWebhookUrl` | Редактировать курс |
| `OpenCoursesTableWebhookUrl` | Открыть таблицу с курсами |
| `AddTopicWebhookUrl` | Добавить тему |
| `DeleteTopicWebhookUrl` | Удалить тему |
| `EditTopicWebhookUrl` | Редактировать тему |
| `OpenTopicsTableWebhookUrl` | Открыть таблицу с темами |
| `BuildScheduleWebhookUrl` | Составить расписание |
| `SaveScheduleWebhookUrl` | Сохранить расписание в Google Sheets |
| `DuplicateScheduleWebhookUrl` | Дублировать расписание на новый лист |
| `IndividualPlanWebhookUrl` | Индивидуальный план по строке темы |
| `FosWebhookUrl` | ФОС по строке темы |
| `CriticalTopicWebhookUrl` | Критическая тема по строке курса |
| `ValidateWebhookUrl` | Проверить на ошибки |

Ответ n8n попадает в приложение в поле `body` обёртки `{ "success", "statusCode", "body" }`.

## Формат ответа для таблиц

Для таблиц (курсы, темы, расписание) webhook должен вернуть данные, из которых можно собрать строки:

**Массив объектов** (предпочтительно):

```json
[
  { "course_id": "C_ML_FULL", "topic_id": "PY_01", "lecture_number": 1, "allocated_hours": 2 }
]
```

**Один объект** — одна строка (удобно для «Составить расписание»):

```json
{
  "course_id": "C_ML_FULL",
  "lecture_number": 1,
  "topic_id": "PY_01",
  "allocated_hours": 2,
  "order_in_lecture": 1
}
```

**Обёртка с массивом:** `{ "rows": [...] }`, `{ "data": [...] }`, `{ "schedule": [...] }` и т.п.

Для остальных кнопок достаточно любого текста/JSON — он показывается в блоке **Результат**.

## Редактирование таблицы

После загрузки таблицы (курсы, темы, расписание) ячейки можно **править в браузере**:

- **Добавить строку** — новая пустая строка;
- **Сбросить изменения** — вернуть данные из последнего ответа n8n;
- **✕** в строке — удалить строку.

После **«Составить расписание»** над таблицей появляется **«Сохранить в Google Sheets»** — отправляет отредактированные строки в n8n (`POST /api/n8n/save-schedule`).

В `appsettings.json` укажите Production URL workflow сохранения:

```json
"SaveScheduleWebhookUrl": "https://ваш-n8n/webhook/..."
```

Тело запроса в n8n:

```json
{
  "rows": [
    { "course_id": "C_ML_FULL", "lecture_number": 1, "topic_id": "PY_01", "allocated_hours": 2, "order_in_lecture": 1 }
  ]
}
```

В workflow n8n используйте `$json.rows` (или `{{ $json.body.rows }}` в зависимости от узла). Webhook: **POST**, workflow **Active**, узел **Respond to Webhook** в конце.

## Дублировать таблицу на новый лист

Кнопка **«Дублировать таблицу»** (после составления расписания) → диалог **«Назовите новый лист»** → **Далее** → `POST /api/n8n/duplicate-schedule`.

В `appsettings.json`:

```json
"DuplicateScheduleWebhookUrl": "https://ваш-n8n/webhook/..."
```

Тело запроса в n8n:

```json
{
  "newSheetName": "Расписание_копия",
  "rows": [ { "course_id": "...", "topic_id": "...", "lecture_number": 1 } ]
}
```

Поля: `newSheetName` (название нового листа), `rows` (текущая таблица с экрана). Workflow создаёт лист в Google Sheets и в **Respond to Webhook** возвращает дублированное расписание (массив объектов или один объект — как при составлении). Приложение откроет редактируемую таблицу **«Расписание (копия: …)»**.

## Индивидуальный план (таблица «Темы»)

У каждой строки таблицы **«Темы»** — кнопка **«Индивидуальный план»** → диалог с названием → **Далее** → `POST /api/n8n/individual-plan`.

В `appsettings.json`:

```json
"IndividualPlanWebhookUrl": "https://ваш-n8n/webhook/..."
```

Тело запроса в n8n (данные строки берутся с экрана, включая правки в ячейках):

```json
{
  "planName": "План_Иванов",
  "row": { "id": 1, "title": "Пределы", "course": "Математика", "hours": 8 }
}
```

В **Respond to Webhook** верните таблицу плана (массив объектов или один объект). Приложение покажет JSON в блоке **Результат** и откроет редактируемую таблицу **«Индивидуальный план: …»**.

## ФОС (таблица «Темы»)

У каждой строки таблицы **«Темы»** — кнопка **«ФОС»** → сразу `POST /api/n8n/fos` (без диалога).

В `appsettings.json`:

```json
"FosWebhookUrl": "https://ваш-n8n/webhook/..."
```

Тело запроса в n8n:

```json
{
  "row": { "id": 1, "title": "Пределы", "course": "Математика", "hours": 8 }
}
```

В **Respond to Webhook** верните таблицу ФОС (массив объектов или один объект). Приложение покажет JSON и откроет редактируемую таблицу **«ФОС»**.

## Критическая тема (таблица «Курсы»)

У каждой строки таблицы **«Курсы»** — кнопка **«Критическая тема»** → `POST /api/n8n/critical-topic`.

В `appsettings.json`:

```json
"CriticalTopicWebhookUrl": "https://ваш-n8n/webhook/..."
```

Тело запроса в n8n:

```json
{
  "row": { "id": 1, "name": "Математика", "credits": 4 }
}
```

В **Respond to Webhook** верните таблицу (массив объектов или один объект). Показывается индикатор загрузки, JSON в **Результат** и редактируемая таблица **«Критическая тема»**.

## Запуск

```bash
cd N8nWebhookApp
dotnet run
```

`dotnet restore` отдельно обычно не нужен — `dotnet run` сам подтянет пакеты при первой сборке.

Адреса (из `launchSettings.json`):

- https://localhost:7087
- http://localhost:5087

Остановка: **Ctrl+C** в терминале.

Если при сборке ошибка, что **файл занят** (`N8nWebhookApp.exe` блокируется) — сначала остановите предыдущий `dotnet run` (Ctrl+C), затем запустите снова.

## Обновление после правок

| Что меняли | Действие |
|------------|----------|
| C#, `appsettings.json`, Razor | Перезапуск: Ctrl+C → `dotnet run` |
| `wwwroot/js`, `wwwroot/css` | Часто достаточно **Ctrl+F5** в браузере |

## Структура проекта

```
N8nWebhookApp/
  Controllers/     HomeController, N8nController (/api/n8n/...)
  Services/        N8nWebhookClient, настройки N8n
  Views/Home/      главная страница
  wwwroot/         site.js, site.css
  appsettings.json URL webhook n8n
```

## Частые проблемы n8n

- **404 / webhook not registered for POST** — в n8n выставьте метод **POST**, для Test URL нажмите **Listen for test event** перед вызовом.
- **Unused Respond to Webhook** — узел Respond должен быть в цепочке после Webhook или ответ настраивается в самом Webhook.
- **Один Test URL на все кнопки** — в конфиг вставлен один и тот же адрес; нужен отдельный webhook/URL на каждое действие.
- **`success: true`, `statusCode: 200`** — это успех; содержимое смотрите в `body`.
