import type { PartialTranslation } from "../../../message";
import type { messages as source } from "../../en/mobile/channel";

export const messages = {
  "mobile.channel.avatar.more": "+{count}",
  },
  "mobile.channel.task.cancel": "Görevi iptal et",
    "Silinen kanallar yalnızca önizleme için kullanılabilir. Yeniden kullanmak için bir kanalı geri yükleyin.",
  "mobile.channel.deleted.restore": "Geri yükle",
  "mobile.channel.deleted.restoreNamed": "Geri yükle: {name}",
  "mobile.channel.deleted.restoreFailed": "Kanal geri yüklenemedi",
  "mobile.channel.deleted.restoreFailedBody": "Bu kanal geri yüklenemedi. Tekrar deneyin.",
} as const satisfies PartialTranslation<typeof source>;
