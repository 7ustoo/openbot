  "marketplace.plugin.cobrain.tagline": "Общая память для ваших ИИ-агентов",
  "marketplace.plugin.cobrain.description":
    "Cobrain — это память в формате Markdown, которую может читать и дополнять любой подключённый ИИ. Перед работой агенты загружают контекст клиента или проекта, ищут прошлые заметки и решения и сохраняют то, что узнали, чтобы следующий диалог начинался там, где закончился предыдущий. Каждый пользователь входит в свой аккаунт Cobrain.",
  "marketplace.plugin.cobrain.app": "Чтение, поиск и запись заметок в вашем Cobrain через один сервер MCP.",
  "marketplace.plugin.cobrain.prompt.startSession":
    "Загрузите мой контекст Cobrain для этого проекта, прежде чем мы начнём.",
  "marketplace.plugin.cobrain.prompt.searchDecision": "Найдите в моих заметках Cobrain, что мы решили насчёт цен.",
  "marketplace.plugin.cobrain.prompt.saveNote":
    "Сохраните в Cobrain заметку о том, что мы сделали сегодня и что осталось.",
  "marketplace.plugin.appleApps.tagline": "Почта, Календарь и другое на вашем Mac",
  "marketplace.plugin.appleApps.description":
    "Apple apps позволяет агентам работать с приложениями Почта, Календарь, Контакты, Напоминания, Заметки, Сообщения и Safari на этом Mac. Работает только в macOS. OpenBot запускает mcp-icloud — сервер сообщества, который не создан Apple или OpenBot. Сервер управляет приложениями через AppleScript на этом компьютере, и ему не нужны аккаунт или ключ. Когда агент впервые использует приложение, macOS спрашивает, может ли OpenBot им управлять. Чтобы изменить это позже, откройте Системные настройки › Конфиденциальность и безопасность › Автоматизация. Агенты могут отправлять письма и iMessage, а также изменять или удалять события, контакты и напоминания, поэтому проверяйте каждую запись перед подтверждением. То, что читают инструменты, например текст писем, передаётся провайдеру модели агента.",
  "marketplace.plugin.appleApps.app":
    "Почта, Календарь, Контакты, Напоминания, Заметки, Сообщения и Safari через локальный сервер mcp-icloud. Нужны macOS и доступ в разделе «Автоматизация».",
  "marketplace.plugin.appleApps.prompt.unread": "Кратко перескажите мои непрочитанные письма за сегодня в Apple Почте.",
  "marketplace.plugin.appleApps.prompt.today": "Что у меня в Календаре Apple сегодня и завтра?",
  "marketplace.plugin.appleApps.prompt.schedule":
    "Найдите последнее письмо о встрече по проекту и добавьте эту встречу в мой календарь.",
  "marketplace.plugin.vercel.tagline": "Деплои, логи сборки и проекты",
  "marketplace.plugin.vercel.description":
    "Vercel позволяет агентам просматривать проекты и последние деплои, читать логи сборки и выполнения и выяснять, почему сборка не удалась. Каждый пользователь входит в свой аккаунт Vercel через браузер и выбирает команды, которые могут использовать агенты. В этих командах у агентов те же права, что и у аккаунта пользователя. Они также могут изменять переменные окружения, домены, DNS-записи и деплои, а также покупать домены.",
  "marketplace.plugin.vercel.app":
    "Проекты, деплои, логи сборки и выполнения через сервер MCP Vercel со входом через браузер.",
  "marketplace.plugin.vercel.prompt.failedBuild": "Почему не удался последний продакшен-деплой?",
  "marketplace.plugin.vercel.prompt.recentDeployments": "Покажите сегодняшние деплои и их статус.",
  "marketplace.plugin.vercel.prompt.runtimeErrors": "На каких маршрутах были ошибки выполнения за последний час?",
  "marketplace.plugin.supabase.tagline": "Базы данных, логи и edge functions",
  "marketplace.plugin.supabase.description":
    "Supabase позволяет агентам просматривать проекты, выполнять SQL, читать схемы таблиц и логи, проверять рекомендации advisors по безопасности и производительности, управлять edge functions и ветками и искать в документации Supabase. Каждый пользователь входит в свой аккаунт Supabase через браузер и выбирает организацию. Агенты получают полный доступ: они могут выполнять SQL, который меняет или удаляет данные, применять миграции, развёртывать edge functions, создавать и приостанавливать проекты.",
  "marketplace.plugin.supabase.app":
    "Базы данных, логи и edge functions через MCP-сервер Supabase со входом в браузере.",
  "marketplace.plugin.supabase.prompt.projects": "Какие проекты есть в моей организации Supabase?",
  "marketplace.plugin.supabase.prompt.tables": "Покажите таблицы и столбцы моей базы данных Supabase.",
  "marketplace.plugin.supabase.prompt.errors": "Какие ошибки записал мой проект Supabase за последний час?",
  "marketplace.plugin.obsidian.tagline": "Заметки в вашем хранилище",
  "marketplace.plugin.obsidian.description":
    "Obsidian позволяет агентам искать, читать и записывать заметки в вашем хранилище, и хранилище становится их памятью. Локальный сервер подключается к плагину Local REST API в приложении Obsidian на этом компьютере. API-ключ плагина передаётся локальному серверу в одной переменной окружения. Не закрывайте Obsidian, пока агенты с ним работают.",
  "marketplace.plugin.obsidian.app":
    "Поиск, чтение и правка заметок через локальный MCP-сервер с ключом плагина Local REST API.",
  "marketplace.plugin.obsidian.prompt.recall": "Что сказано в моих заметках о решениях по этому проекту?",
  "marketplace.plugin.obsidian.prompt.save": "Сохраните это решение как новую заметку в моём хранилище.",
  "marketplace.plugin.obsidian.prompt.log": "Добавьте сводку сегодняшней работы в мою заметку «Журнал работы».",
  "marketplace.plugin.obsidian.hint.apiKey":
    'В Obsidian откройте Settings > Local REST API. Скопируйте API-ключ и включите "Enable non-encrypted (HTTP) server".',
    "Composio подключает агентов к Gmail, Slack, GitHub и сотням других приложений через один сервер MCP. Подключите нужные приложения в своём аккаунте Composio и вставьте сюда его URL MCP и ключ API.",
  "marketplace.plugin.composio.hint.url": "URL сервера MCP в вашем аккаунте Composio",
  "marketplace.plugin.composio.hint.apiKey":
    "Он находится в аккаунте Composio, в разделе Settings > Sessions & API Key.",
  "marketplace.auth.apiKey": "API-ключ",
  "marketplace.auth.personalApiKey": "Личный API-ключ",
  "marketplace.auth.mcpUrl": "URL MCP",
  "marketplace.auth.createKey": "Создать ключ",
