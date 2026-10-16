  // The same text for the connection of a joined server. {host} is the server name, such as Studio.
  "connector.github.descriptionHost":
    "Каждый агент на сервере {host} может работать с вашими репозиториями, задачами и пул-реквестами GitHub, а также с gh и git.",
  "connector.github.connectedSummaryHost": {
    one: "{count} репозиторий · все агенты на сервере {host}",
    few: "{count} репозитория · все агенты на сервере {host}",
    many: "{count} репозиториев · все агенты на сервере {host}",
    other: "{count} репозитория · все агенты на сервере {host}",
  },
  "connector.github.disconnectConfirmDescriptionHost": "При отключении вход @{login} будет удалён с сервера {host}.",
  "connector.github.disconnectEffectKeptHost": "Чаты, файлы и память агентов останутся на сервере {host}.",
  "connector.hub.onHost": "На {host}",
  "connector.hub.localOnly": "Только ваш компьютер",
  "connector.slack.disconnectDescriptionHost":
    "OpenBot перестанет отвечать в {workspace} и удалит свой токен Slack с {host}.",
  "connector.slack.removeEffectDeleted": "Оркестратор Slack и его диалоги будут удалены из OpenBot.",
  "connector.discord.disconnectDescriptionHost":
    "OpenBot перестанет отвечать в {workspace} и удалит подключение к Discord с {host}.",
  "connector.discord.removeEffectDeleted": "Оркестратор Discord и его диалоги будут удалены из OpenBot.",
  "connector.telegram.title": "Telegram",
  "connector.telegram.description":
    "Добавьте бота OpenBot в группу Telegram или откройте с ним личный чат. Оркестратор Telegram спрашивает нужного агента и отвечает.",
  "connector.telegram.statusNotSetUp": "Не настроено",
  "connector.telegram.statusConnected": "Подключено",
  "connector.telegram.summaryConnected": {
    one: "{count} чат · отвечает Оркестратор Telegram",
    few: "{count} чата · отвечает Оркестратор Telegram",
    many: "{count} чатов · отвечает Оркестратор Telegram",
    other: "{count} чата · отвечает Оркестратор Telegram",
  },
  "connector.telegram.summaryNoAgent": {
    one: "{count} чат · пока никто не отвечает",
    few: "{count} чата · пока никто не отвечает",
    many: "{count} чатов · пока никто не отвечает",
    other: "{count} чата · пока никто не отвечает",
  },
  "connector.telegram.attentionTitle": {
    one: "{count} чату нужно внимание",
    few: "{count} чатам нужно внимание",
    many: "{count} чатам нужно внимание",
    other: "{count} чата требуют внимания",
  },
  "connector.telegram.connect": "Подключить Telegram",
  "connector.telegram.actionFailed": "Telegram не принял изменение",
  "connector.telegram.chatsTitle": "Чаты",
  "connector.telegram.groupDescription": "Люди упоминают бота или отвечают на его сообщения.",
  "connector.telegram.directDescription": "Каждое сообщение в этом чате получает Оркестратор Telegram.",
  "connector.telegram.helpRemoved": "Бота OpenBot больше нет в этом чате. Отключите чат, затем снова добавьте бота.",
  "connector.telegram.helpRelayUnavailable":
    "OpenBot не может получать сообщения Telegram на этом компьютере. Войдите в аккаунт, задайте компьютеру имя в настройках сервера и не закрывайте OpenBot.",
  "connector.telegram.helpRelayUnavailableHost":
    "OpenBot на {host} не может получать сообщения Telegram. На {host} войдите в аккаунт, задайте серверу имя в настройках сервера и не закрывайте OpenBot.",
  "connector.telegram.helpError": "OpenBot не может связаться с этим чатом. Подключите его заново или отключите чат.",
  "connector.telegram.retryAt": "Telegram попросил OpenBot подождать. Следующая попытка в {time}.",
  "connector.telegram.pause": "Приостановить",
  "connector.telegram.resume": "Возобновить",
  "connector.telegram.disconnectChat": "Отключить",
  "connector.telegram.rowAction": "{action}: {name}",
  "connector.telegram.linkTitle": "Привязать ещё один чат",
  "connector.telegram.linkDescription": "Telegram откроется в браузере. Чат появится здесь, когда будет привязан.",
  "connector.telegram.linkWaiting": "Ожидание Telegram. Выберите чат в Telegram.",
  "connector.telegram.addToGroup": "Добавить в группу",
  "connector.telegram.openDirectChat": "Открыть личный чат",
  "connector.telegram.orchestratorTitle": "Оркестратор Telegram",
  "connector.telegram.orchestratorDescription":
    "Этот агент получает сообщения для OpenBot из всех ваших чатов Telegram. Короткие он обрабатывает сам, остальную работу передаёт нужному агенту и публикует ответ в чате.",
  "connector.telegram.orchestratorNoneDescription": "Добавьте Оркестратора Telegram, иначе Telegram не получит ответа.",
  "connector.telegram.mentionNote":
    "В группе упомяните бота или ответьте на его сообщение. В личном чате каждое сообщение получает бот.",
  "connector.telegram.stepChat": "Чат",
  "connector.telegram.stepAgent": "Агент",
  "connector.telegram.connectTitle": "Привязка чата Telegram",
  "connector.telegram.connectDescription":
    "Добавьте бота OpenBot в группу или откройте с ним личный чат. Один бот обслуживает все ваши чаты.",
  "connector.telegram.connectStepBrowser": "Telegram откроется в браузере",
  "connector.telegram.connectStepPick": "Выберите группу или нажмите «Старт» в личном чате",
  "connector.telegram.connectStepReturn": "Это окно продолжит работу, когда чат будет привязан",
  "connector.telegram.connectWaiting": "Ожидание Telegram. Выберите чат в Telegram.",
  "connector.telegram.agentStepTitle": "Добавьте Оркестратора Telegram",
  "connector.telegram.agentStepDescription":
    "Этот новый агент отвечает на сообщения для OpenBot в {chat} и в каждом чате, который вы привяжете позже.",
  "connector.telegram.orchestratorName": "Оркестратор Telegram",
  "connector.telegram.orchestratorRole": "Отвечает в Telegram и обращается к команде",
  "connector.telegram.orchestratorDoesReceive": "Первым получает каждое сообщение Telegram для OpenBot",
  "connector.telegram.orchestratorDoesAnswer": "Публикует ответ в чате Telegram",
  "connector.telegram.orchestratorModel": "Модель",
  "connector.telegram.done": "Готово",
  "connector.telegram.disconnectTitle": "Отключить {chat}?",
  "connector.telegram.leaveDescription": "Бот OpenBot покинет {chat}, и OpenBot перестанет там отвечать.",
  "connector.telegram.disconnectEffect":
    "Люди из {chat} больше не смогут обращаться к вашим агентам через бота OpenBot.",
  "connector.telegram.removeEffectKept": "Диалоги и Оркестратор Telegram останутся в OpenBot.",
  "connector.telegram.removeEffectDeleted":
    "Это последний чат, поэтому Оркестратор Telegram и его диалоги будут удалены из OpenBot.",
  "connector.telegram.close": "Закрыть",
  "connector.onePassword.descriptionHost":
    "Предоставьте OpenBot на {host} доступ к отдельному сейфу 1Password через сервисный аккаунт, чтобы агенты на {host} могли входить на сайты в его браузере.",
  "connector.onePassword.howItWorksHost":
    "{host} подключается по токену сервисного аккаунта. На 1Password.com создайте сервисный аккаунт, который может читать только сейф, открытый для OpenBot, и вставьте сюда его токен. {host} проверяет токен и хранит его; этот компьютер его не хранит. Агенты никогда не видят пароль.",
  "connector.onePassword.disconnectSummaryHost":
    "{host} забывает токен. Сейф и сервисный аккаунт остаются в 1Password; удалите их там, если они больше не нужны.",
  "connector.bitwarden.actionFailed": "OpenBot не удалось изменить подключение к Bitwarden.",
