import type { PartialTranslation } from "../../message";
import type { messages as source } from "../en/diagram";

// Not translated yet: the screen shows the English text.
export const messages = {} as const satisfies PartialTranslation<typeof source>;
  "diagram.board.emptyLead": "Desenhe-a uma vez.",
  "diagram.board.emptyTitle": "Depois veja-a {run}.",
  "diagram.board.emptyRun": "rodar",
  "diagram.board.emptyStart": "Uma rotina inicia o trabalho.",
  "diagram.board.emptyHandoff": "Cada agente passa sua resposta para o próximo.",
  "diagram.board.sample.routine": "Resumo da manhã",
  "diagram.board.sample.instruction":
    "Reúna o que mudou desde ontem no mercado e no funil de vendas, e transforme isso nas prioridades de hoje.",
  "diagram.board.sample.researchName": "Pesquisa",
  "diagram.board.sample.researchTitle": "Parceiro de pesquisa",
  "diagram.board.sample.researchTask":
    "Reúna as notícias de mercado e de produto desde ontem, com uma fonte para cada item.",
  "diagram.board.sample.researchOutput":
    "1. A Northwind cortou 20% dos preços da API.\n2. A orientação da UE para modelos de uso geral é final.\n3. Dois concorrentes lançaram canvas de agentes esta semana.",
  "diagram.board.sample.salesName": "Vendas",
  "diagram.board.sample.salesTitle": "Especialista em prospecção",
  "diagram.board.sample.salesTask": "Liste os negócios que mudaram de etapa desde ontem e o próximo passo de cada um.",
  "diagram.board.sample.salesOutput":
    "- A Contoso passou para Negociação. Próximo passo: enviar a revisão de segurança.\n- A Fabrikam está parada há 9 dias. Próximo passo: ligar para o patrocinador.",
  "diagram.board.sample.writerName": "Redator",
  "diagram.board.sample.writerTitle": "Redator do resumo",
  "diagram.board.sample.writerTask": "Escreva um resumo a partir da pesquisa e do funil. Menos de 200 palavras.",
  "diagram.board.sample.writerOutput":
    "A Northwind cortou os preços da API, a orientação da UE é final e a Contoso está perto de fechar. A Fabrikam precisa de uma ligação hoje.",
  "diagram.board.sample.chiefName": "Chefe",
  "diagram.board.sample.chiefTitle": "Chefe de gabinete",
  "diagram.board.sample.chiefTask": "Leia o resumo, decida as três prioridades de hoje e publique-as para a equipe.",
  "diagram.board.sample.chiefOutput":
    "Prioridades de hoje:\n1. Enviar a revisão de segurança para a Contoso.\n2. Responder ao corte de preços da Northwind.\n3. Ligar para a Fabrikam.",
  "diagram.node.paused": "Pausada",
  "diagram.run.stop": "Parar",
  "diagram.run.stopping": "Parando…",
  "diagram.inspector.notRun": "Este agente não foi executado na última execução.",
    one: "{count} agente é executado após esta rotina, em {steps} etapa.",
    other: "{count} agentes são executados após esta rotina, em {steps} etapas.",
  "diagram.routine.noHistory": "Esta rotina ainda não foi executada.",
  "diagram.flows.unsupported":
    "Este servidor não oferece suporte a fluxos de rotinas. Atualize o OpenBot no computador que o executa.",
  "diagram.flows.webhookAdminOnly":
    "Somente um proprietário ou administrador deste servidor pode alterar ou executar uma rotina de webhook.",
  "diagram.flows.stopFailed": "Não foi possível parar esta execução.",
  "diagram.chat.failed": "Não foi possível acessar o agente.",
