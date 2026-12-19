import type { PartialTranslation } from "../../../message";
import type { messages as source } from "../../en/error/computerUse";

export const messages = {
  "error.computerUse.noAppToDrag": "В этой сборке OpenBot нет приложения, которое можно перетащить.",
  "error.computerUse.helpWindowChanged": "Окно справки по разрешениям изменилось до начала перетаскивания.",
  "error.computerUse.noAppToShow": "В этой сборке OpenBot нет приложения, которое можно показать.",
  "error.computerUse.fastModel": "Используйте аккаунт Codex с GPT Terra или аккаунт Claude с Haiku.",
  "error.computerUse.assistantFailed": "Ассистенту не удалось выполнить этот шаг. Повторите попытку.",
  "error.computerUse.findTarget":
    "Разрешите доступ к экрану, чтобы найти этот элемент. Можно также навести на него указатель и сказать «Mark here».",
  "error.computerUse.markPosition": "Выберите точку на этом экране за пределами панели.",
  "error.computerUse.permissionRequest":
    "Проверьте системный запрос разрешений. OpenBot остановил задачу и очистил очередь.",
  "error.computerUse.queueFull": "Очередь заполнена. Дождитесь завершения одного из запросов.",
  "error.computerUse.enable":
    "Включите управление компьютером в OpenBot и разрешите доступ к экрану, чтобы управлять приложениями.",
  "error.computerUse.changed": "Целевое окно изменилось. Скажите, что делать дальше.",
  "error.computerUse.backgroundDrag":
    "Чтобы перетащить объект в этом окне, нужно переместить ваш указатель. Я остановил действие.",
  "error.computerUse.canvasChanged":
    "Мне не удалось проверить рисунок. Оставьте холст на экране и скажите, что делать дальше.",
  "error.computerUse.limit": "Задача приостановлена. Попросите меня продолжить.",
  "error.computerUse.noDriver": "Драйвера управления компьютером на этом компьютере нет.",
  "error.computerUse.socketPathTooLong":
    "Путь к сокету управления компьютером содержит {length} символов, а эта система допускает {limit}.",
  "error.computerUse.socketDirectoryNotDirectory": "Путь {path} к сокету управления компьютером ведёт не в каталог.",
  "error.computerUse.socketDirectoryOtherOwner":
    "Каталог сокета управления компьютером {path} принадлежит другой учётной записи.",
  "error.computerUse.socketDirectoryShared":
    "Каталог сокета управления компьютером {path} доступен другим пользователям.",
  "error.computerUse.socketNotReady": "Подключение не принято за {seconds} с. {reason}",
  "error.computerUse.stoppedByUser":
    "Пользователь остановил управление компьютером для этого агента. Не используйте управление компьютером снова в этом ходе.",
} as const satisfies PartialTranslation<typeof source>;
