import type { PartialTranslation } from "../../message";
import type { messages as source } from "../en/diagram";

// Not translated yet: the screen shows the English text.
export const messages = {} as const satisfies PartialTranslation<typeof source>;
  "diagram.node.paused": "Pausada",
  "diagram.inspector.notRun": "Este agente não foi executado na última execução.",
    one: "{count} agente é executado após esta rotina, em {steps} etapa.",
    other: "{count} agentes são executados após esta rotina, em {steps} etapas.",
  "diagram.routine.noHistory": "Esta rotina ainda não foi executada.",
  "diagram.flows.unsupported":
    "Este servidor não oferece suporte a fluxos de rotinas. Atualize o OpenBot no computador que o executa.",
  "diagram.flows.webhookAdminOnly":
    "Somente um proprietário ou administrador deste servidor pode alterar ou executar uma rotina de webhook.",
  "diagram.chat.failed": "Não foi possível acessar o agente.",
