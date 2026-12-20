# НЕЙРОСОЮЗ · Навыки для агента

Один плагин, три навыка. **Beszel** помогает отличить потерю метрик от отказа службы в переданной таблице. **Автор** превращает рабочий пример в черновик для [открытой библиотеки](https://github.com/neurosouz-org/library). **Рецензент** проверяет его до отправки и помогает понять, что сможет повторить другой человек.

## Подключить агента

Скопируй промпт в BB, Claude Code или Codex. Агент проверит установку и спросит разрешение перед изменениями.

```text
Подключи Нейросоюз в текущем клиенте по инструкции из JSON
https://raw.githubusercontent.com/neurosouz-org/plugins/main/install.json
Проверь текущую установку. Разрешён только плагин neurosouz из neurosouz-org/plugins.
Перед изменениями покажи команды и дождись моего согласия.
Проверь все навыки из JSON, покажи карту задач и предложи первый опыт. Ничего не публикуй.
```

[Установить вручную](#установка) · [Попробовать без установки](https://github.com/neurosouz-org/library/blob/main/map/trial.md) · [Карта задач](https://github.com/neurosouz-org/library/blob/main/map/start.md)

## Установка

Для ручной установки выбери один клиент. Нужны сам клиент и Git. Команды для чистого профиля закреплены за [v0.2.0](https://github.com/neurosouz-org/plugins/tree/v0.2.0). Если каталог уже есть, сначала сверь его источник и версию. Внутри BB выбери BB, даже если на сообщения отвечает Codex или Claude Code. Проверь источник перед подтверждением. После установки открой новый чат.

### BB

```sh
bb plugin install git:https://github.com/neurosouz-org/plugins.git@v0.2.0
```

Команда добавляет плагин на подключённый сервер BB. Пользователям этого сервера не нужно устанавливать его по отдельности. Для проверки открой список плагинов BB или выполни `bb skill list` и найди все три имени ниже.

### Claude Code

```sh
claude plugin install neurosouz --marketplace 'https://github.com/neurosouz-org/plugins.git#v0.2.0'
```

Команда добавляет каталог и плагин в пользовательский профиль Claude Code. Проверь через `claude plugin details neurosouz@neurosouz-org`. В разделе Skills должно быть три пункта.

Если клиент не знает параметр `--marketplace`, выполни в терминале эти две команды вместо первой.

```sh
claude plugin marketplace add 'https://github.com/neurosouz-org/plugins.git#v0.2.0'
claude plugin install neurosouz@neurosouz-org
```

### Codex

```sh
codex plugin marketplace add https://github.com/neurosouz-org/plugins.git --ref v0.2.0
codex plugin add neurosouz@neurosouz-org
```

Первая команда подключает каталог к текущему профилю Codex, вторая устанавливает плагин. Проверь через `codex plugin list --marketplace neurosouz-org`. В каталоге, который напечатала команда установки, проверь все три папки внутри `skills/`. Если подкоманда `plugin` недоступна, проверь версию Codex CLI.

## Первый запуск

[Карта задач](https://github.com/neurosouz-org/library/blob/main/map/start.md) · [Опыт на минуту](https://github.com/neurosouz-org/library/blob/main/map/trial.md) · [Как поделиться результатом](https://github.com/neurosouz-org/library/blob/main/CONTRIBUTING.md)

В новом чате отправь один из этих примеров. Доступ к твоим серверам и репозиториям не понадобится.

**[neurosouz-contribute](plugins/neurosouz/skills/neurosouz-contribute/SKILL.md) · Подготовить вклад**

> Подготовь черновик для Нейросоюза по вымышленному примеру. В версии 0.1.0 агент принял измерение возрастом 180 секунд, а через секунду попросил его обновить. Порог 180 секунд. Собери одну карточку OKF. Работай только с этим текстом, ничего не отправляй.

Ожидай готовый Markdown с условиями, наблюдением и границами применимости. Недостающие данные останутся открытыми.

**[neurosouz-proof](plugins/neurosouz/skills/neurosouz-proof/SKILL.md) · Проверить материал**

> Проверь карточку для библиотеки Нейросоюза. В ней написано «Отчёту 6 секунд, поэтому показание возрастом 181 секунда годится при пороге 180». Оцени только текст, ничего не запускай и не отправляй.

Рецензент должен заметить разницу между возрастом отчёта и измерения. В ответе будут отдельно разобраны допустимость публикации, основания для вывода и воспроизводимость.

**[beszel-signal-check](plugins/neurosouz/skills/beszel-signal-check/SKILL.md) · Что случилось с машиной**

> Используй beszel-signal-check. В минуты 1, 2 и 3 для машины demo нет свежих метрик. Наблюдатель проверял это каждую минуту. Состояние службы и питание неизвестны. Что подтверждено и что нужно проверить? Ничего не запускай.

Ожидаемый вывод — к минуте 3 подтверждена потеря метрик. Данных о выключении нет. [Полная таблица и проверка](https://github.com/neurosouz-org/library/blob/main/map/beszel.md) живут в библиотеке. Штатный навык работает с подготовленными наблюдениями, не разворачивает Beszel и не подключается к серверам.

[Как предложить свой навык](CONTRIBUTING.md) · [Как поделиться одной практикой](https://github.com/neurosouz-org/library/blob/main/CONTRIBUTING.md)

## Что устанавливается

Внутри три инструкции, манифесты клиентов и необязательный [локальный расчёт для Beszel](plugins/neurosouz/skills/beszel-signal-check/scripts/replay.mjs). Скрипт читает только указанный CSV при явном запуске на Node.js 22. BB требует серверную точку входа. Её [код](server.ts) не регистрирует инструментов или фоновых задач. В пакете нет MCP-серверов, ключей, подключений к аккаунтам и автоматической отправки материалов. Сам агент продолжает работать с доступами и ограничениями твоего клиента. Для внешних действий требуется отдельное разрешение.

[Карта и примеры](https://github.com/neurosouz-org/library) живут отдельно. Плагин можно использовать с текстом из чата или с разрешённой копией карты. При обновлении статей переустанавливать его не нужно. Если работаешь только в BB, достаточно установки в BB.

## Обновление и удаление

Команды обновления ниже относятся к отслеживаемой ветке или диапазону версий. Закреплённый тег остаётся на выбранной версии. Для перехода на другой выпуск отдельно сверь его источник и инструкцию.

| Клиент | Обновить | Удалить плагин |
|---|---|---|
| BB | `bb plugin update neurosouz` | `bb plugin remove neurosouz` |
| Claude Code | `claude plugin marketplace update neurosouz-org`, затем `claude plugin update neurosouz@neurosouz-org` | `claude plugin uninstall neurosouz@neurosouz-org` |
| Codex | `codex plugin marketplace upgrade neurosouz-org`, затем `codex plugin add neurosouz@neurosouz-org` | `codex plugin remove neurosouz@neurosouz-org` |

Чтобы отключить и каталог, после удаления плагина выполни `claude plugin marketplace remove neurosouz-org` или `codex plugin marketplace remove neurosouz-org` в соответствующем клиенте.

[Условия использования](LICENSE.md) · [Плагины BB](https://getbb.app/plugin-guide) · [Claude Code](https://code.claude.com/docs/en/plugins/install) · [Плагины OpenAI](https://developers.openai.com/plugins/build/plugins)
