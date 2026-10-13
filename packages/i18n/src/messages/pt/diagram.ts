import type { PartialTranslation } from "../../message";
import type { messages as source } from "../en/diagram";

// Not translated yet: the screen shows the English text.
export const messages = {} as const satisfies PartialTranslation<typeof source>;
  "diagram.flows.unsupported":
    "Este servidor não oferece suporte a fluxos de rotinas. Atualize o OpenBot no computador que o executa.",
  "diagram.flows.webhookAdminOnly":
    "Somente um proprietário ou administrador deste servidor pode alterar ou executar uma rotina de webhook.",
