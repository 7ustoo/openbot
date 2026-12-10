  "error.backend.databaseIntegrity": "База данных OpenBot не прошла проверку целостности.",
  "error.backend.creditsHoldAdminOnly":
    "Только владелец или администратор этого сервера может разрешить агентам использовать кредиты.",
  "error.backend.creditsHoldShort": "Кредитов пока недостаточно.",
  "error.backend.creditsHoldAgentsOff":
    "Агенты на этом сервере не могут использовать кредиты. Попросите владельца или администратора сервера включить это.",
  "error.backend.webhookSenderSecretInvalid":
    "Вставьте полный секрет подписи отправителя. В нём от 16 до 1024 символов и нет пробелов.",
  "error.backend.browserViewRemoteOnly": "Просмотр браузера в реальном времени доступен только для удалённого хоста.",
  "error.backend.browserViewUnsupported": "Этот удалённый хост не поддерживает просмотр браузера в реальном времени.",
  "error.backend.browserViewEnded": "Показ этой страницы в реальном времени завершён.",
  "error.backend.browserViewFailed": "Не удалось показать эту страницу в реальном времени.",
  "error.backend.browserUserControlBusy": "Эта вкладка браузера ждёт секрет. Сначала ответьте на запрос секрета.",
  "error.backend.browserTeachBusy":
    "Этой вкладкой браузера управляет другой человек. Повторите попытку, когда он закончит.",
  "error.backend.browserTeachUnavailable": "У этой вкладки браузера нет агента, который может изучить задачу.",
  "error.backend.browserTeachUnsupported": "Этот удалённый хост не поддерживает запись задачи.",
  "error.backend.browserUserControlUnsupported": "Этот удалённый хост не поддерживает управление вкладкой браузера.",
  "error.backend.browserSignInUnsupported": "Этот удалённый хост не может принять вход с этого компьютера.",
  "error.backend.browserSignInOpenFailed": "OpenBot не удалось открыть окно входа.",
  "error.backend.browserSignInLoadFailed":
    "OpenBot не удалось загрузить страницу в окне входа. Проверьте подключение к интернету, затем снова откройте окно входа.",
  "error.backend.browserSignInReadFailed": "OpenBot не удалось прочитать вход из окна.",
  "error.backend.browserSignInSitePrompt":
    "Этот сайт запрашивает собственное имя пользователя и пароль. OpenBot не может отправить такой вход с этого компьютера.",
  "error.backend.browserStopUnsupported": "Этот удалённый хост не может остановить загрузку страницы.",
  "error.backend.browserLocationFailed": "Не удалось задать местоположение для страницы.",
  "error.backend.browserPermissionsUnsupported": "Этот удаленный хост не может отвечать на запросы местоположения.",
  "error.backend.browserLocationRequired": "Отправьте местоположение устройства, чтобы разрешить запрос.",
  "error.backend.browserHttpSignInInactive":
    "Этот сайт больше не запрашивает вход. Перезагрузите страницу, чтобы попробовать снова.",
  "error.backend.browserHttpSignInUnsupported": "Этот удалённый хост не может принять вход на сайт.",
  "error.backend.browserElementNotesUnavailable":
    "Заметки к элементам страницы недоступны на этой вкладке или этом хосте.",
  "error.backend.contextCompactionIneffective":
    "Сжатие не уменьшает этот чат: после двух сжатий он всё ещё занимает {percent}% окна контекста модели, поэтому OpenBot перестаёт его сжимать. Большую часть окна занимают инструменты и инструкции. Отключите MCP-серверы или управление компьютером, которые не нужны этому агенту, или выберите модель с большим окном. Затем начните новый чат.",
  "error.backend.contextCompactionStopped":
    "Два сжатия этого чата подряд не удались, поэтому OpenBot больше не сжимает его автоматически. Каждая попытка отправляет весь чат модели и расходует лимит тарифа. Выберите «Сжать сейчас», чтобы попробовать снова, или начните новый чат.",
  "error.backend.contextCompactionRetrying":
    "Провайдер не смог сжать этот чат и пробует снова. Новые сообщения в этом чате ждут, пока сжатие не закончится. Если оно скоро не закончится, OpenBot остановит его и отправит ваши сообщения.",
  "error.backend.contextCompactionFailed":
    "Не удалось сжать этот чат. Чат не изменился. Ожидающие сообщения теперь отправляются агенту.",
  "error.backend.contextCompactionTimedOut":
    "Сжатие этого чата заняло слишком много времени, поэтому OpenBot остановил его. Чат не изменился. Ожидающие сообщения теперь отправляются агенту.",
  "error.backend.providerModelAtCapacity":
    "Модель перегружена. Провайдер повторит попытку через несколько минут. Чтобы продолжить сейчас, остановите ход и выберите другую модель.",
  "error.backend.providerRetrying":
    "Провайдер не выполнил этот запрос {attempts} раза и пробует снова. Если агент не продолжит, остановите ход.",
  "error.backend.providerRetryingLargeContext":
    "Провайдер не выполнил этот запрос {attempts} раза и пробует снова. Этот чат занимает {percent}% окна контекста модели. Если агент не продолжит, остановите ход: тогда OpenBot сожмёт чат перед следующим сообщением.",
  "error.backend.channelInstructionsTooLong":
    "Сократите инструкции до 2000 символов. Более длинные инструкции не сохраняются.",
  "error.backend.channelWaitBeforeNewConversation":
    "Дождитесь окончания работы в этом канале, затем начните новый разговор.",
  "error.backend.channelWaitBeforeCompact": "Дождитесь окончания работы в этом канале, затем сожмите его.",
  "error.backend.channelWaitBeforeDeleteHistory":
    "Дождитесь окончания работы в этом канале, затем удалите его историю.",
  "error.backend.channelCompactUnavailable":
    "Сейчас ни один участник этого канала не может сжать контекст. Сначала участник должен ответить в канале, а его провайдер должен поддерживать сжатие.",
  "error.backend.channelCompactNoSession":
    "У участников этого канала ещё нет разговора для сжатия. Сожмите его после того, как участник ответит в канале.",
  "error.backend.channelCompactNotSupported":
    "Ни один участник этого канала не может сжимать по запросу. Участники, которые это поддерживают, сжимают контекст автоматически, когда он почти заполнен.",
  "error.backend.channelCompactProviderUnavailable":
    "Провайдер участников канала сейчас не работает. Обновите провайдеров, затем снова сожмите канал.",
  "error.backend.channelArchiveRunning": "Остановите текущую работу в этом канале, затем удалите его.",
  "error.backend.channelTaskNotStopped": "Отменить можно только остановленную или неудавшуюся задачу.",
  "error.backend.channelTaskStopped": "Остановлено. Продолжите или переназначьте эту задачу.",
  "error.backend.channelSteerUnconfirmed":
    "Агент не подтвердил, что получил ваше новое сообщение. Проверьте его последний ответ, затем продолжите или переназначьте эту задачу.",
  "error.backend.channelRoutingUnreadable": "Ведущий не смог распределить это сообщение. Назначьте его участнику.",
  "error.backend.channelRoutingFailed": "Не удалось выполнить маршрутизацию. Выберите участника или повторите попытку.",
  "error.backend.channelLeadTimedOut": "Ведущий канала не ответил вовремя. Выберите участника или повторите попытку.",
  "error.backend.channelLeadFailed":
    "Ведущему канала не удалось направить это сообщение. Выберите участника или повторите попытку.",
  "error.backend.channelLeadBusy":
    "Модель ведущего канала сейчас занята. Повторите попытку через несколько минут или выберите участника.",
  "error.backend.channelLeadOffline":
    "Модель ведущего канала потеряла соединение. Повторите попытку или выберите участника.",
  "error.backend.channelLeadSignIn":
    "Срок входа у провайдера ведущего канала истёк. Войдите снова или выберите участника.",
  "error.backend.channelLeadModelGone":
    "Модель ведущего канала недоступна. Выберите для ведущего другую модель или выберите участника.",
  "error.backend.channelLeadRefused":
    "Модель ведущего канала отклонила этот запрос. Выберите участника или другую модель для ведущего.",
  "error.backend.channelLeadNotPermitted":
    "Провайдер ведущего канала отказал в доступе этому аккаунту. Проверьте аккаунт или выберите участника.",
  "error.backend.channelLeadBilling":
    "На аккаунте ведущего канала нет средств, или его тариф не включает эту модель. Проверьте тариф или выберите участника.",
  "error.backend.channelLeadUsageLimit":
    "Модель ведущего канала достигла лимита использования. Выберите участника или другую модель для ведущего.",
  "error.backend.channelLeadBlocked":
    "Провайдер ведущего канала заблокировал этот запрос. Измените запрос или выберите участника.",
  "error.backend.channelLeadNoAnswer":
    "Модель ведущего канала не дала ответа. Повторите попытку или выберите участника.",
  "error.backend.channelLeadProviderError":
    "У провайдера ведущего канала произошла ошибка. Повторите попытку через несколько минут или выберите участника.",
  "error.backend.channelLeadStopped":
    "Модель ведущего канала остановилась до ответа. Повторите попытку или выберите участника.",
  "error.backend.channelAssigneeRemoved": "Назначенный участник удалён.",
  "error.backend.channelAssigneeReassign": "Назначенный участник недоступен. Переназначьте эту задачу.",
  "error.backend.memoryEssentialBudget":
    "Важные записи памяти превышают лимит промпта. Переведите какую-либо запись в режим «Искать при необходимости» и повторите попытку.",
  "error.backend.memorySelectionConflict": "Память изменилась. Перезагрузите её и повторите попытку.",
  "error.backend.memorySelectionUserControlled": "Этот выбор памяти задаёт пользователь. Сохраните выбор пользователя.",
  "error.backend.memorySearchQuery": "Введите одно или несколько слов для поиска, не более 256 символов.",
  "error.backend.memoryOperationFailed": "Операция с памятью не удалась. Повторите попытку.",
  "error.backend.routineCheckScriptInvalid": "Скрипт проверки должен быть именем файла в папке скриптов агента.",
  "error.backend.routineRunGone": "Этого запуска регулярной задачи больше нет.",
  "error.backend.routineRunFailedNoReason":
    "Запуск остановился с ошибкой, но причина не пришла. Откройте запуск, чтобы увидеть, что сделал агент.",
  "error.backend.turnNotStarted": "Провайдер не начал этот ход.",
  "error.backend.turnStartUnconfirmed":
    "{provider} не подтвердил вовремя, что начал обрабатывать это сообщение. OpenBot не отправляет его снова, чтобы работа не выполнилась дважды. OpenBot ждёт до 5 минут, пока агент начнёт.",
  "error.backend.turnStartAbandoned":
    "Агент не начал обрабатывать это сообщение за 5 минут. Отправьте сообщение снова.",
  "error.backend.routineResultConnectionOff":
    "Это подключение к мессенджеру выключено или удалено. Выберите другое место.",
  "error.backend.routineResultNoDelivery": "У этого запуска нет ответа для повторной отправки.",
  "error.backend.agentMemoryLimitReached":
    "У вас {saved} из {limit} записей памяти. Чтобы освободить место, обновите одну запись по её memoryId объединённым текстом двух связанных записей и забудьте другую или забудьте запись, которая больше не верна. Затем повторите попытку.",
  "error.backend.agentMemoryLimitExceeded":
    "У вас {saved} записей памяти, а лимит — {limit}. Пользователь установил лимит ниже числа сохранённых записей. Не забывайте записи, чтобы освободить место. Сообщите пользователю, что эта запись не сохранена.",
  "error.backend.attachmentDraftGone": "Прикреплённый файл больше недоступен. Удалите его и прикрепите снова.",
  "error.backend.messageBeingSaved": "Это сообщение сохраняется. Повторите попытку после завершения.",
  "error.backend.recipientDeleting": "Получатель удаляется. Повторите попытку, когда удаление завершится.",
  "error.backend.recipientHidden": "Этот агент скрыт. Восстановите его, чтобы отправлять сообщения.",
  "error.backend.agentIdUnknown": "Нет агента с ID {id}. Получите ID через openbot.list_agents и повторите попытку.",
  "error.backend.agentIdNear":
    "Нет агента с ID {id}. У агента {name} почти такой же ID: {nearId}. Если вы имели в виду этого агента, повторите попытку с его ID.",
  "error.backend.generatedVideoTooLarge": "Созданное видео превышает лимит 100 МБ.",
  "error.backend.videoGenerationFailed": "Не удалось создать видео.",
  "error.backend.videoGenerationNoVideo": "Создание видео не вернуло видео.",
  "error.backend.videoGenerationInterrupted": "Создание видео прервано.",
  "error.backend.grokVideoNoQuota": "Ваш аккаунт Grok не может создавать видео. Создайте видео за кредиты.",
  "error.backend.routineOncePassed":
    "Время этой однократной регулярной задачи уже прошло. Выберите более позднюю дату или время.",
  "error.backend.routineRunStarting":
    "Этот запуск регулярной задачи ещё начинается. Повторите попытку, когда начнётся его ход.",
  "error.backend.interruptSharedWork":
    "Ход этого агента обрабатывает ваше сообщение, а также сообщение пользователя или другого агента. Остановить его может только пользователь кнопкой «Остановить агента» в чате этого агента.",
  "error.backend.interruptStarting": "Этот агент ещё начинает ход. Повторите попытку, когда ход начнётся.",
  "error.backend.routineFlowNotOnPath":
    "Этот агент ещё не участвует в регулярной задаче. Сначала подключите его к ней.",
  "error.backend.routineFlowDuplicate": "Эти агенты уже связаны в этой регулярной задаче.",
  "error.backend.agentWaitLimit":
    "У этого агента уже открыто максимальное число ожиданий: {count}. Закройте ожидание с помощью openbot.close_wait, прежде чем открывать новое.",
  "error.backend.agentWaitGone": "Это ожидание не открыто. Агент закрыл его, или кто-то его отменил.",
  "error.backend.agentWaitNoRequest": "Для продолжения ожиданию нужно сообщение. В этом ходе нет сообщения.",
  "error.backend.agentWaitOwnChatOnly":
    "Открывайте ожидание в своём чате или в боковой ветке. Разговор канала или мессенджера не может ждать.",
  "error.backend.agentWaitNoteRequired": "Кратко укажите, для чего это ожидание.",
  "error.backend.agentWaitRoutineGone": "У этого агента нет регулярной задачи с таким id.",
  "error.backend.agentWaitNoRoutine":
    "Ожидание пробуждает только запуск одной из ваших регулярных задач, а у вас их нет. Создайте регулярную задачу с помощью openbot.create_routine, затем откройте ожидание.",
  "error.backend.markUnreadRemoteUnsupported":
    "Отметить сообщение непрочитанным можно только для агентов на этом компьютере.",
  "error.backend.messageDeleteUnsupported": "Этот сервер не поддерживает удаление сообщений.",
  "error.backend.messageDeleteNotFound": "Этого сообщения нет в чате.",
  "error.backend.messageDeleteBusy": "Это сообщение входит в выполняемый ход. Удалите его, когда ход закончится.",
  "error.backend.messageDeleteForbidden": "Вы можете удалять только отправленные вами сообщения.",
  "error.backend.messagePinNotFound": "Этого сообщения нет в чате.",
  "error.backend.messagePinLimit":
    "В этом чате 50 закреплённых сообщений. Открепите одно, прежде чем закрепить другое.",
  "error.backend.routineFlowHandoffFailed": "Регулярной задаче не удалось передать работу этому агенту.",
  "error.backend.mcpServerInvalid": "OpenBot не может сохранить эту конфигурацию сервера MCP.",
  "error.backend.mcpHeaderNameInvalid":
    "Имена заголовков не могут содержать пробелы и символы вроде : ( ) /. Используйте имя вроде Authorization, а ключ или токен укажите в поле «Значение».",
  "error.backend.mcpSignInGrantRefused":
    "Сервер не принял вход. Войдите снова. Если проблема повторится, убедитесь, что ваш аккаунт находится на том же сайте или в том же регионе, что и это приложение.",
  "error.backend.mcpSignInAccountRefused":
    "Сервер отклонил аккаунт, с которым вы вошли. Проверьте, что у этого аккаунта есть доступ к сервису. Чтобы использовать другой аккаунт, выйдите и войдите снова.",
  "error.backend.mcpSignInClientRefused":
    "Сервер входа не принял OpenBot при завершении входа. Войдите снова: OpenBot заново зарегистрируется на сервере.",
  "error.backend.googleSignInNeedsAccount":
    "Сначала войдите в учётную запись OpenBot. Она нужна OpenBot, чтобы завершить вход в Google.",
  "error.backend.googleSignInUnavailable": "OpenBot не удалось завершить вход в Google. Повторите попытку позже.",
  "error.backend.googleMcpDailyLimit":
    "{service} достиг сегодняшнего лимита OpenBot для этого аккаунта Google. Сервис снова заработает завтра.",
  "error.backend.googleMcpLimited": "Google временно ограничил использование {service}. Повторите попытку позже.",
  "error.backend.googleAppsLimitReached":
    "{service} остановлен: этот сервер использовал месячный лимит кредитов на приложения Google. Владелец или администратор может изменить лимит в разделе Настройки сервера > Приложения Google.",
  "error.backend.googleAppsNoCredits":
    "{service} остановлен: у этого сервера недостаточно кредитов для новых вызовов приложений Google. Владелец или администратор может купить кредиты в разделе Настройки сервера > Приложения Google.",
  "error.backend.googleAppsCreditsUnavailable":
    "OpenBot сейчас не может получить кредиты для вызовов {service}. Повторите попытку позже.",
  "error.backend.googleAppsMonthlyLimit":
    "У этого сервера в этом месяце не осталось оплаченных вызовов приложений Google. Добавьте кредиты и повторите попытку.",
  "error.backend.mcpSignInAppRefused":
    "Сервер входа не принял приложение входа этого сервера. Проверьте ID клиента и секрет клиента приложения входа, затем войдите снова.",
  "error.backend.mcpSignInAppSecretMissing":
    "Серверу входа нужен секрет клиента. Введите секрет клиента в приложении входа этого сервера, затем войдите снова.",
  "error.backend.mcpProviderLimit":
    "Этот агент может использовать только ограниченное число серверов MCP. Чтобы использовать этот сервер, выключите сервер MCP, который агенту не нужен.",
  "error.backend.mcpRegistrationUnavailable":
    "Сервер входа не может зарегистрировать OpenBot как приложение. Дело не в вашем аккаунте. Чтобы подключиться, сохраните этот сервер в разделе Каталог, Приложения, затем добавьте к нему приложение входа.",
  "error.backend.mcpSignInAppNeeded":
    "Сервер входа не может зарегистрировать OpenBot как приложение. Дело не в вашем аккаунте. Чтобы подключиться, откройте этот сервер в разделе Каталог, Приложения, нажмите Проверить подключение, затем добавьте приложение входа.",
  "error.backend.mcpSignInRequired": "Этот сервер просит войти. Нажмите «Войти», чтобы продолжить в браузере.",
  "error.backend.mcpSignInOnHost": "Этот сервер просит войти. Войдите в него в OpenBot на компьютере-хосте.",
  "error.backend.mcpSignInNeedsHttps":
    "Этот сервер просит войти, а OpenBot входит только по https. Измените URL на {url}.",
  "error.backend.mcpSignInOtherAddress":
    "Этот сервер выполняет вход только по адресу {url}. Измените URL на этот адрес, затем войдите снова.",
  "error.backend.mcpSignInCancelled": "Вход отменён.",
  "error.backend.mcpSignInTimedOut": "Вход в браузере не был завершён.",
  "error.backend.mcpSignInRefused": "Страница входа отказала в доступе. Войдите снова.",
  "error.backend.mcpSignInResponseTimedOut": "Ответ на вход не пришёл вовремя.",
  "error.backend.mcpSignInAnswerUnreadable":
    "Сервер входа прислал ответ, который OpenBot не может прочитать. Если сервис выдаёт API-ключ или токен, добавьте его в настройки этого сервера и снова проверьте подключение.",
  "error.backend.mcpServerExited":
    "Сервер остановился, не ответив. Запустите команду в терминале, чтобы увидеть ошибку.",
  "error.backend.mcpServerExitedWithOutput": "Сервер остановился, не ответив. Он написал: {detail}",
  "error.backend.mcpServerDownloadFailed":
    "Сервер не запустился, потому что его загрузка не удалась. Проверьте подключение к интернету и попробуйте снова.",
  "error.backend.mcpServerFailedToStart": "Сервер не запустился: {reason}",
  "error.backend.mcpServerProgramMissing":
    "OpenBot не может запустить MCP-сервер {name}, потому что его программа не установлена на компьютере, где работает OpenBot. Установите на этот компьютер приложение, которое даёт {name}, или выключите {name} в разделе Каталог, Приложения.",
  "error.backend.mcpServerToolSchemaUnsupported":
    "{provider} не может использовать MCP-сервер {name}, потому что у его инструмента {tool} формат входных данных, который {provider} не поддерживает. Агенты {provider} работают без {name}. Агенты с другими провайдерами могут по-прежнему его использовать.",
  "error.backend.mcpServerToolCheckPending":
    "Агенты {provider} не используют MCP-сервер {name} в этом чате, потому что {name} не отправил список инструментов вовремя. Следующие чаты смогут использовать {name}, когда OpenBot проверит его инструменты.",
  "error.backend.mcpServerStartAbandoned":
    "{provider} перестал ждать до запуска сервера, поэтому его агенты не получают инструменты этого сервера.",
  "error.backend.mcpServerStoppedDuringCall": "MCP-сервер остановился, не ответив на этот вызов.",
  "error.backend.mcpToolSchemaRefused":
    "Его инструмент {tool} использует формат входных данных, который этот провайдер не может прочитать. Агенты других провайдеров по-прежнему получают сервер.",
  "error.backend.mcpServerSignInForProvider":
    "{provider} не может использовать MCP-сервер {name}: сервер требует входа. Откройте {name} в разделе Каталог, Приложения и выберите «Войти».",
  "error.backend.mcpServerKeyForProvider":
    "{provider} не может использовать MCP-сервер {name}: сервер требует ключ. Откройте {name} в разделе Каталог, Приложения, выберите «Изменить» и введите правильный ключ в разделе «Заголовки».",
  "error.backend.mcpServerFailedForProvider":
    "{provider} не может запустить MCP-сервер {name}. Откройте {name} в разделе Каталог, Приложения и выберите «Проверить подключение», чтобы увидеть причину.",
  "error.backend.mcpServerFailedInProvider":
    "{provider} не может запустить MCP-сервер {name}. Его инструменты недоступны для {provider}. {provider} запускает сервер сам, поэтому проверка подключения в OpenBot может пройти успешно. Начните новый чат, чтобы попробовать снова.",
  "error.backend.mcpServerTimedOutInProvider":
    "{provider} не может запустить MCP-сервер {name}, потому что сервер не ответил вовремя. Начните новый чат, чтобы попробовать снова.",
  "error.backend.mcpServerUnavailableInProvider":
    "{provider} не может запустить MCP-сервер {name}, потому что сервер сейчас недоступен. Подождите несколько минут, затем начните новый чат, чтобы попробовать снова.",
  "error.backend.mcpServerUnreachableInProvider":
    "{provider} не может подключиться к MCP-серверу {name}. Откройте {name} в разделе Каталог, Приложения и проверьте, что адрес указан верно и сервер запущен. Затем начните новый чат, чтобы попробовать снова.",
  "error.backend.githubToolsNotStarted":
    "{provider} не может получить инструменты GitHub, потому что GitHub не ответил. Откройте GitHub в разделе Каталог, Приложения и подключите его снова, если он попросит. Затем начните новый чат, чтобы попробовать снова.",
  "error.backend.computerUseNotStarted":
    "{provider} не может запустить управление ПК, поэтому агенты сейчас не могут использовать другие приложения. Начните новый чат, чтобы попробовать снова. Если снова не получится, перезапустите OpenBot и проверьте настройку в разделе Настройки, Управление ПК.",
  "error.backend.mcpOAuthProxyUnavailable":
    "OpenBot не смог запустить локальное подключение для входа на этот сервер. Перезапустите OpenBot и повторите попытку.",
  "error.backend.mcpOAuthSignInNeeded":
    "Вход на этот MCP-сервер завершён. Пользователю нужно снова войти на него в OpenBot.",
  "error.backend.mcpServerUnreachable": "OpenBot не смог связаться с сервером. Проверьте URL и сеть.",
  "error.backend.mcpServerCertificateUntrusted":
    "OpenBot не доверяет сертификату безопасности этого сервера. Убедитесь, что компьютер, на котором работает OpenBot, доверяет ему. Если вы сделали его доверенным после запуска OpenBot, закройте OpenBot на этом компьютере и откройте снова.",
  "error.backend.mcpLocalServerOff":
    "На этом компьютере по адресу {address} не отвечает ни один сервер. Запустите сервер или включите его в приложении, которое его запускает, и повторите попытку.",
  "error.backend.mcpServerBlocked":
    "Этот компьютер заблокировал подключение к серверу. Проверьте брандмауэр или защитное ПО и повторите попытку.",
  "error.backend.mcpServerIncompatible":
    "По этому адресу что-то ответило, но не как сервер MCP через Streamable HTTP. Проверьте URL и обновите приложение, которое запускает сервер.",
  "error.backend.mcpServerKeyNotAccepted": "Сервер не принял ключ API. Проверьте ключ и попробуйте ещё раз.",
  "error.backend.mcpRemoteBridge":
    "{reason} Эта команда запускает мост mcp-remote. Выберите вместо него Streamable HTTP с URL {url}, и OpenBot выполнит вход.",
  "error.backend.oauthTimedOut": "Эндпоинт OAuth {origin} не ответил вовремя.",
  "error.backend.oauthResponseTooLarge": "Эндпоинт OAuth {origin} отправил слишком большой ответ.",
  "error.backend.oauthResponseUnreadable": "Не удалось прочитать ответ эндпоинта OAuth {origin}.",
  "error.backend.mcpOAuthPrivateEndpoint":
    "Эндпоинт OAuth {origin} находится в частной сети, а MCP-сервер публичный, поэтому учётные данные не отправлены.",
  "error.backend.sidebarFolderTooDeep": "Папки могут иметь только три уровня вложенности.",
  "error.backend.sidebarFolderMoveInvalid": "Эту папку нельзя туда переместить.",
  "error.backend.libraryFolderName": "Название папки должно содержать от 1 до {limit} символов.",
  "error.backend.libraryFolderLimit": "На сервере может быть не более {limit} папок Библиотеки.",
  "error.backend.libraryFolderFileLimit": "В папках Библиотеки слишком много файлов.",
  "error.backend.libraryFolderTooDeep": "У папок Библиотеки может быть не более {limit} уровней.",
  "error.backend.libraryFolderGone": "Папка не существует или уже удалена.",
  "error.backend.libraryFolderOtherAgent": "Файл можно поместить только в папку его агента.",
  "error.backend.libraryFolderMoveInvalid": "Эту папку нельзя туда переместить.",
  "error.backend.dashboardCardLimit": "На Панели может быть только {limit} карточек.",
  "error.backend.dashboardCardGone": "Карточка не существует или уже удалена.",
  "error.backend.dashboardCardSize": "Карточка не может быть такого размера.",
  "error.backend.dashboardChart": "Диаграмма на карточке недопустима.",
  "error.backend.dashboardContent": "Заголовок или содержимое карточки пустые или слишком длинные.",
  "error.backend.dashboardRefresh": "Для автоматического обновления нужны команда и интервал от 10 секунд до 1 дня.",
  "error.backend.workflowFolderLimit": "На сервере может быть не более {limit} папок рабочих процессов.",
  "error.backend.workflowFolderPlacementLimit": "В папках слишком много рабочих процессов.",
  "error.backend.sharedPathIsFolder": "Общий путь — это папка, а не файл.",
  "error.backend.pathIsFolder":
    "Эта ссылка ведёт на папку, а не на файл. Попросите агента дать ссылку на файл в этой папке.",
  "error.backend.steerUnsupported":
    "Этот провайдер не умеет направлять выполняемый ход. Ваше сообщение остаётся в очереди.",
  "error.backend.steerRoutineRun":
    "Сейчас выполняется регулярная задача. Ваше сообщение остаётся в очереди и начнётся после неё.",
  "error.backend.feedbackNeedsPhone":
    "Этот отчёт может отправить только приложение OpenBot на телефоне: оно добавляет версию и журнал поддержки телефона. Откройте этот чат на телефоне. Если вы видите это сообщение там, обновите приложение на телефоне.",
  "error.backend.apiKeyListFailed": "OpenBot не удалось прочитать сохранённые ключи API.",
  "error.backend.apiKeySaveFailed": "OpenBot не удалось сохранить ключ API. Повторите попытку.",
  "error.backend.apiKeySaving": "Ключ API уже сохраняется.",
  "error.backend.apiKeyAnswerUnreadable":
    "OpenBot не смог прочитать ключ API. Введите ключ длиной не более 8000 символов и выберите, кто может его использовать.",
  "error.backend.browserProfileMissing":
    "Профиль браузера этого агента больше не существует. Выберите другой профиль в настройках агента.",
  "error.backend.browserProfileNotFound": "Этот профиль браузера больше не существует.",
  "error.backend.browserProfileNameTaken": "Профиль браузера с таким названием уже существует.",
  "error.backend.browserSessionInUse": "Вкладка всё ещё использует этот сеанс браузера. Повторите попытку.",
  "error.backend.browserProfileLimit": "Можно создать не более {limit} профилей браузера.",
  "error.backend.browserProxyNotFound": "Этот прокси больше не существует.",
  "error.backend.browserProxyAddressInvalid":
    "Введите адрес прокси, например socks5://host:1080 или http://user:password@host:3128.",
  "error.backend.browserProxyLimit": "Можно создать не более {limit} прокси.",
  "error.backend.browserProxyTaken": "Прокси с этим адресом уже существует.",
  "error.backend.browserProxyChanged":
    "Этот прокси изменился после того, как вы его открыли. Проверьте его ещё раз и повторите попытку.",
  "error.backend.browserProxyUnreachable": "Прокси {name} не отвечает, поэтому страница не открылась.",
  "error.backend.browserProxySignInRefused": "Прокси {name} отклонил вход, поэтому страница не открылась.",
  "error.backend.browserSystemProxyFailed":
    "Прокси в настройках компьютера, на котором работает OpenBot, не отвечает или отклонил подключение, поэтому страница не открылась. Проверьте настройки прокси этого компьютера.",
  "error.backend.browserSystemProxyOrSiteClosed":
    "Сайт или прокси в настройках компьютера, на котором работает OpenBot, закрыл подключение без ответа, поэтому страница не открылась. Если не открывается ни один сайт, проверьте настройки прокси этого компьютера.",
  "error.backend.browserProfileProxyOrSiteClosed":
    "Сайт или прокси этого профиля браузера закрыл подключение без ответа, поэтому страница не открылась. Если не открывается ни один сайт, проверьте прокси профиля.",
  "error.backend.browserProxyComputerUnreachable":
    "Компьютер этого профиля не отвечает, поэтому страница не открылась.",
  "error.backend.browserProxyMemberComputerOffline":
    "Компьютер пользователя {name} не в сети, поэтому страница не открылась. Откройте OpenBot на этом компьютере. Владелец или администратор также может переключить прокси этого профиля браузера на «Автоматически».",
  "error.backend.browserProxyComputerOffline":
    "Компьютер этого профиля не в сети, поэтому страница не открылась. Откройте OpenBot на этом компьютере. Владелец или администратор также может переключить прокси этого профиля браузера на «Автоматически».",
  "error.backend.browserProxyComputerSiteNotFound":
    "Компьютер этого профиля не может найти этот сайт, поэтому страница не открылась. Проверьте адрес. Если не открывается ни один сайт, проверьте подключение этого компьютера к интернету.",
  "error.backend.browserProxyComputerSiteNoAnswer":
    "Этот сайт не отвечает компьютеру этого профиля, поэтому страница не открылась. Попробуйте позже. Если не открывается ни один сайт, проверьте подключение этого компьютера к интернету.",
  "error.backend.browserProxyComputerLocalAddress":
    "Компьютер, который использует этот профиль, открывает только общедоступные сайты. Он не открывает адреса в локальной сети, поэтому страница не открылась.",
  "error.backend.browserCertificateUntrusted":
    "Сертификат безопасности этого сайта не является доверенным, поэтому страница не открылась.",
  "error.backend.browserNoMemory":
    "На этом сервере почти закончилась память, поэтому браузер сейчас не может открыть вкладку. Дождитесь завершения работы других агентов и повторите попытку.",
  "error.backend.mcpServerTemporaryFailure": "У {host} сейчас проблема. Повторите попытку через несколько минут.",
  "error.backend.mcpServerBlocksNetwork":
    "{host} блокирует подключения из сети компьютера, на котором работает OpenBot. Повторный вход не поможет. Повторите попытку позже или используйте другую сеть.",
  "error.backend.mcpServerBearerKey":
    "Этот сервер использует ключ API, а не вход. В разделе «Заголовки» укажите ключ Authorization, а в значении — Bearer, пробел и ваш ключ API.",
  "error.backend.mcpSignInAppUrl": "Для приложения входа нужен правильный URL сервера.",
  "error.backend.mcpSignInAppClientId": "Введите ID клиента приложения входа.",
  "error.backend.mcpSignInAppIssuerChanged":
    "Сервер входа этого MCP-сервера изменился, поэтому OpenBot не отправил ему приложение входа. Если это изменение верно, удалите приложение входа и добавьте его снова.",
  "error.backend.mcpSignInAppNoServer":
    "Сохраните этот MCP-сервер как URL-сервер, прежде чем добавлять приложение входа.",
  "error.backend.mcpSignInAppUnavailable": "Этот компьютер не может хранить приложение входа.",
  "error.backend.taskMoveRefused":
    "Задачей можно запустить только сообщение, которое вы отправили одному этому агенту.",
  "error.backend.taskNotFound": "Эта задача недоступна.",
  "error.backend.taskClosed": "Эта задача закрыта. Откройте её снова, чтобы отправить сообщение.",
  "error.backend.taskStillRunning": "Эта задача ещё выполняется. Дождитесь её остановки, затем закройте её.",
  "error.backend.threadNotFound": "Эта ветка недоступна.",
  "error.backend.threadStillRunning": "Эта ветка ещё выполняется. Остановите её и повторите попытку.",
  "error.backend.threadArchived": "Эта ветка в архиве. Восстановите её, чтобы отправить сообщение.",
  "error.backend.threadTitleRequired": "Дайте ветке короткое название.",
  "error.backend.threadOpenLimitReached":
    "У этого агента открыто веток: {count}. Архивируйте ветку, затем начните или восстановите другую.",
  "error.backend.threadRemoteUnsupported": "Ветки доступны только для агентов на этом компьютере.",
  "error.backend.branchSourceBusy": "Остановите текущий ход, прежде чем создать ответвление этого чата.",
  "error.backend.branchMessageNotFound": "Ответвление можно создать только от завершённого ответа агента.",
  "error.backend.branchRemoteUnsupported": "Ответвления доступны только для агентов на этом компьютере.",
  "error.backend.feedbackWithdrawRemoteUnsupported": "Чтобы удалить этот отчёт, попросите агента удалить его.",
  "error.backend.threadMoveRefused":
    "В новой ветке можно запустить только сообщение, которое вы отправили одному этому агенту.",
  "error.backend.taskTitleRequired": "Дайте задаче короткое название.",
  "error.backend.taskToolInvalid": "Дайте задаче название не длиннее 120 символов и описание того, что нужно сделать.",
  "error.backend.taskControlInvalid": "Укажите taskId задачи, которую вы запустили. Сообщению также нужен текст.",
  "error.backend.taskOwnChatOnly":
    "Задачу можно начать только из своего чата. Канал, диалог в мессенджере или другая задача не может её начать.",
  "error.backend.taskUnfinishedLimit":
    "У этого агента уже есть незавершённые задачи: {count}. Начните новую задачу, когда одна из них завершится.",
  "error.backend.taskOpenLimitReached":
    "У этого агента открыто задач: {count}. Закройте задачу, затем начните или откройте другую.",
  "error.backend.taskRemoteUnsupported": "Задачи доступны только для агентов на этом компьютере.",
  "error.backend.taskMessageFailed": "OpenBot не удалось отправить сообщение задаче. Повторите попытку позже.",
  "error.backend.taskStartFailed": "OpenBot не удалось запустить задачу. Выполните работу в этом ходе.",
  "error.backend.uiBlockActionRunning": "OpenBot ещё выполняет это действие. Дождитесь окончания.",
  "error.backend.gmailDraftChanged":
    "Черновик изменился после того, как OpenBot его показал, поэтому он не отправлен. Попросите агента показать его снова.",
  "error.backend.gmailSendFailed": "Gmail не отправил черновик: {reason}",
  "error.backend.memorySourceSignedOut":
    "Для этого агента не выполнен вход в {name}. Попросите пользователя снова войти в ваших настройках.",
  "error.backend.webhookDomainInvalid": "Введите имя домена, например hooks.example.com.",
  "error.backend.webhookDomainUnreachable":
    "OpenBot не удалось подключиться к https://{domain}. Проверьте DNS-запись и сертификат TLS, затем повторите попытку.",
  "error.backend.webhookDomainNotForwarded":
    "{domain} не отправляет запросы вебхуков без изменений на hooks.openbot.run. Проверьте прокси, затем повторите попытку.",
