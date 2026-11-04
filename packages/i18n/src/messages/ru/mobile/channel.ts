import type { PartialTranslation } from "../../../message";
import type { messages as source } from "../../en/mobile/channel";

export const messages = {
  "mobile.channel.avatar.more": "+{count}",
  },
  "mobile.channel.task.cancel": "Отменить задачу",
  "mobile.channel.deleted.note":
    "Удалённые каналы доступны только для просмотра. Восстановите канал, чтобы снова им пользоваться.",
  "mobile.channel.deleted.restore": "Восстановить",
  "mobile.channel.deleted.restoreNamed": "Восстановить {name}",
  "mobile.channel.deleted.restoreFailed": "Не удалось восстановить канал",
  "mobile.channel.deleted.restoreFailedBody": "Не удалось восстановить этот канал. Попробуйте ещё раз.",
} as const satisfies PartialTranslation<typeof source>;
