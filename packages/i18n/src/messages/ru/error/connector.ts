  "error.connector.githubUnavailable": "В этой сборке OpenBot нет GitHub App.",
  "error.connector.githubOffline":
    "OpenBot не может связаться с GitHub. Проверьте подключение к интернету и настройки DNS компьютера или сервера, на котором работает OpenBot, затем повторите попытку.",
  "error.connector.onePasswordAppUnreachable":
    "OpenBot не может связаться с приложением 1Password. Откройте 1Password и разблокируйте его. В разделе «Настройки» > «Разработчик» проверьте, что параметр «Integrate with 1Password CLI» включён. Затем повторите попытку.",
  "error.connector.onePasswordCliForbidden":
    "Ваш аккаунт 1Password не позволяет вам создать общее хранилище или сервисный аккаунт. Попросите владельца или администратора аккаунта дать это разрешение или выдать токен сервисного аккаунта, затем нажмите «Использовать токен».",
  "error.connector.onePasswordUnreachable":
    "OpenBot не смог подключиться к 1Password. Проверьте подключение к интернету и повторите попытку.",
  "error.connector.onePasswordRateLimited":
    "1Password получил слишком много запросов. Подождите несколько минут и повторите попытку.",
  "error.connector.onePasswordReadFailed":
    "OpenBot не может прочитать ваши логины в 1Password. Отключите 1Password, затем подключите его снова.",
  "error.connector.bitwardenCliMissing":
    "OpenBot не находит Bitwarden CLI. Установите bw, проверьте, что он работает в новом терминале, и подключитесь снова.",
  "error.connector.bitwardenFolderMissing":
    "В Bitwarden должна быть ровно одна папка с именем Shared with OpenBot. Создайте её или удалите лишнюю, затем подключитесь снова.",
  "error.connector.bitwardenHostInput":
    "Введите адрес сервера HTTPS, client_id и client_secret ключа API и мастер-пароль.",
  "error.connector.bitwardenHostFailed":
    "Не удалось открыть Bitwarden на этом сервере. Проверьте адрес сервера, ключ API и мастер-пароль и убедитесь, что одна папка называется Shared with OpenBot. Затем подключитесь снова.",
  "error.connector.bitwardenHostSignInFailed":
    "Не удалось войти в Bitwarden на этом сервере. Проверьте адрес сервера и ключ API, затем подключитесь снова.",
  "error.connector.bitwardenHostUnlockFailed":
    "Не удалось разблокировать Bitwarden на этом сервере. Проверьте мастер-пароль, затем подключитесь снова.",
  "error.connector.bitwardenCliInstallFailed":
    "Не удалось установить Bitwarden CLI на этом сервере. Проверьте его сетевое подключение и подключитесь снова.",
  "error.connector.bitwardenFileUnreadable": "Файл подключения Bitwarden не читается.",
  "error.connector.passwordManagerUnknown": "OpenBot не знает этот менеджер паролей.",
  "error.connector.passwordManagerMethod": "Этот менеджер паролей нельзя подключить таким способом.",
  "error.connector.passwordManagerNoSignIn": "Страница входа не открыта. Подключитесь снова.",
  "error.connector.protonPassFailed": "Не удалось подключить Proton Pass. Подключитесь снова.",
  "error.connector.protonPassCliInstallFailed":
    "Не удалось установить Proton Pass CLI. Проверьте сетевое подключение и подключитесь снова.",
  "error.connector.protonPassPlan":
    "Ваш тариф Proton не разрешает Proton Pass CLI. Смените тариф и подключитесь снова.",
  "error.connector.protonPassPlanMissing":
    "Ваш тариф Proton не включает Proton Pass CLI. Нужен тариф Proton, который включает Pass Plus. Смените тариф и подключитесь снова.",
  "error.connector.protonPassExpired": "Доступ к Proton Pass закончился. Подключитесь снова.",
  "error.connector.protonPassKeyInvalid": "Введите ключ доступа Proton Pass, который начинается с pst_.",
  "error.connector.protonPassExtraPassword": "Дополнительный пароль неверен. Введите его снова.",
  "error.connector.protonPassExtraPasswordNotAsked": "Proton Pass не запрашивал дополнительный пароль.",
  "error.connector.protonPassFileUnreadable": "Не удалось прочитать файл подключения Proton Pass.",
  "error.connector.protonPassSignInTimeout": "Вход в Proton занял слишком много времени. Подключитесь снова.",
  "error.connector.protonPassSetupFailed":
    "Не удалось создать в Proton Pass хранилище Shared with OpenBot или его ключ доступа. Подключитесь снова.",
