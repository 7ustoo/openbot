  "error.import.tooManyFiles": "В экспорте должно быть не более {limit} файлов.",
  "error.import.diskSpace":
    "{name}: файлам нужно {size} ГБ свободного места на диске, а свободно {free} ГБ. Освободите место и импортируйте агента снова.",
  "error.import.remoteExpandedTooLarge":
  "error.import.entryDamaged": "Файл в экспорте повреждён.",
  "error.import.foldersSkipped":
    "Файлы в папках .git и node_modules не импортируются: {number}. Инструмент может создать их снова.",
  "error.import.hostBusy": "Сервер читает другие экспорты. Повторите попытку через несколько минут.",
  "error.import.uploadDiskSpace":
    "Для экспорта нужно {size} ГБ свободного места на сервере, а свободно {free} ГБ. Освободите место на сервере и выберите экспорт снова.",
  "error.import.remoteZipTooLargeOldHost":
    "Этот сервер принимает экспорт размером до 100 МБ. Обновите OpenBot на сервере, чтобы импортировать экспорт большего размера.",
  "error.import.skillRenamed":
    "{name}: имя навыка «{skill}» слишком похоже на имя другого навыка, поэтому он сохранён как «{renamed}».",
  "error.import.transferRemoteTooLarge":
    "Файл переноса для присоединённого сервера должен быть меньше 100 МБ. Выключите файлы рабочих пространств или экспортируйте меньше агентов.",
  "error.import.transferNotFile": "Это не файл переноса OpenBot.",
  "error.import.transferNewer": "Этот файл создан более новой версией OpenBot. Обновите OpenBot и повторите попытку.",
  "error.import.transferEmpty": "В файле нет ни агентов, ни настроек.",
  "error.import.transferTooLarge":
    "Файл переноса должен быть меньше 2 ГБ и содержать меньше 50 000 файлов. Выключите файлы рабочих пространств или экспортируйте меньше агентов.",
  "error.import.transferAgentInvalid": "Агент {number} в файле некорректен, поэтому он пропущен.",
  "error.import.transferSettingsInvalid": "Настройки приложения в файле некорректны, поэтому они не импортированы.",
  "error.import.transferModelMissing":
    "{name}: модель «{model}» здесь пока недоступна, поэтому агент использует модель по умолчанию. Выберите модель снова, когда её провайдер будет готов.",
  "error.import.transferRunsSkipped": "{name}: история запусков регулярной задачи «{routine}» не импортирована.",
  "error.import.transferSharedSkillsSkipped": "Не удалось прочитать общие навыки, поэтому их нет в файле.",
  "error.import.transferSharedSkillsNotAdded": "Не удалось добавить на этот сервер общие навыки из файла.",
  "error.import.transferMemberPreferencesSkipped": {
    one: "Не удалось сохранить выбор {count} участника.",
    few: "Не удалось сохранить выбор {count} участников.",
    many: "Не удалось сохранить выбор {count} участников.",
    other: "Не удалось сохранить выбор {count} участника.",
  },
  "error.import.transferSharedSkillExists": "На этом сервере уже есть общий навык с таким названием и другими файлами.",
  "error.import.transferServerPreferencesSkipped": {
    one: "{count} параметр сервера в файле здесь недопустим, поэтому он не импортируется.",
    few: "{count} параметра сервера в файле здесь недопустимы, поэтому они не импортируются.",
    many: "{count} параметров сервера в файле здесь недопустимы, поэтому они не импортируются.",
    other: "{count} параметра сервера в файле здесь недопустимы, поэтому они не импортируются.",
  },
  "error.import.transferRoutineFlowSkipped": "Схема регулярной задачи не импортирована. {reason}",
  "error.import.transferCustomAgentCommand":
    "{name}: собственные агенты не импортируются, потому что они запускают команду. Проверьте команду «{command}» и снова добавьте агента в настройках.",
  "error.import.transferSkillLimit":
    "{name}: в файле только первые {limit} из {total} навыков, потому что у агента может быть не больше {limit} навыков.",
  "error.import.transferFilesGone": "Файлы ({number}) были удалены во время экспорта, поэтому их нет в файле.",
  "error.import.transferProviderKey": "{name}: снова введите API-ключ в настройках.",
  "error.import.transferAgentEnv": "{name}: снова введите значения {names} в настройках.",
  "error.import.transferMcpValues":
    "{name}: сервер MCP добавлен выключенным. Проверьте его команду, снова введите значения и полный адрес и включите его в разделе Каталог, Приложения.",
  "error.import.transferMcpSignIn":
    "{name}: приложение добавлено выключенным. Подключите его снова и включите в разделе Каталог, Приложения.",
  "error.import.transferValuesCleared":
    "{name}: значения, которые могут содержать секрет, удалены из аргументов или адреса. Снова введите их в настройках.",
  "error.import.transferSharedKept":
    "Файлы в общей папке ({number}) уже есть здесь, поэтому они оставлены без изменений.",
  "error.import.transferPartSkipped":
    "Некоторые части файла не удалось импортировать. Остальные части уже на этом сервере, поэтому не импортируйте файл повторно.",
