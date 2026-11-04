import type { PartialTranslation } from "../../../message";
import type { messages as source } from "../../en/mobile/channel";

export const messages = {
  "mobile.channel.avatar.more": "+{count}",
  "mobile.channel.task.cancel": "Annulla attività",
  "mobile.channel.deleted.note":
    "I canali eliminati sono disponibili solo per l'anteprima. Ripristina un canale per usarlo di nuovo.",
  "mobile.channel.deleted.restore": "Ripristina",
  "mobile.channel.deleted.restoreNamed": "Ripristina {name}",
  "mobile.channel.deleted.restoreFailed": "Impossibile ripristinare il canale",
  "mobile.channel.deleted.restoreFailedBody": "Impossibile ripristinare questo canale. Riprova.",
} as const satisfies PartialTranslation<typeof source>;
