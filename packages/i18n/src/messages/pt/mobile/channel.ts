import type { PartialTranslation } from "../../../message";
import type { messages as source } from "../../en/mobile/channel";

export const messages = {
  "mobile.channel.avatar.more": "+{count}",
  "mobile.channel.task.cancel": "Cancelar tarefa",
    "Os canais excluídos estão disponíveis apenas para visualização. Restaure um canal para usá-lo novamente.",
  "mobile.channel.deleted.restore": "Restaurar",
  "mobile.channel.deleted.restoreNamed": "Restaurar {name}",
  "mobile.channel.deleted.restoreFailed": "Não foi possível restaurar o canal",
  "mobile.channel.deleted.restoreFailedBody": "Não foi possível restaurar este canal. Tente novamente.",
} as const satisfies PartialTranslation<typeof source>;
