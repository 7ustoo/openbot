import type { PartialTranslation } from "../../../message";
import type { messages as source } from "../../en/error/computerUse";

export const messages = {
  "error.computerUse.noAppToDrag": "Esta versão do OpenBot não tem nenhum aplicativo para arrastar.",
  "error.computerUse.helpWindowChanged": "A janela de ajuda de permissões mudou antes de o arrasto começar.",
  "error.computerUse.noAppToShow": "Esta versão do OpenBot não tem nenhum aplicativo para mostrar.",
  "error.computerUse.fastModel": "Use uma conta do Codex com GPT Terra ou do Claude com Haiku.",
  "error.computerUse.assistantFailed": "O assistente não conseguiu concluir esta etapa. Tente novamente.",
  "error.computerUse.findTarget":
    "Permita o acesso à tela para encontrar esse item. Você também pode mover o ponteiro até ele e dizer “Mark here”.",
  "error.computerUse.markPosition": "Escolha um ponto nesta tela, fora do painel.",
  "error.computerUse.permissionRequest":
    "Verifique a solicitação de permissão do sistema. O OpenBot parou e esvaziou a fila.",
  "error.computerUse.queueFull": "A fila está cheia. Aguarde a conclusão de um pedido.",
  "error.computerUse.enable":
    "Ative o controle do computador no OpenBot e permita o acesso à tela para controlar os aplicativos.",
  "error.computerUse.changed": "A janela de destino mudou. Diga o que fazer agora.",
  "error.computerUse.backgroundDrag": "Não posso arrastar nesta janela sem mover seu ponteiro. Interrompi a ação.",
  "error.computerUse.canvasChanged":
    "Não consegui verificar o desenho. Mantenha a tela de desenho visível e diga o que devo fazer agora.",
  "error.computerUse.limit": "Pausei esta tarefa. Peça para eu continuar.",
  "error.computerUse.noDriver": "Este computador não tem um driver do Uso do computador.",
  "error.computerUse.socketPathTooLong":
    "O caminho do socket do Uso do computador tem {length} caracteres, e este sistema permite {limit}.",
  "error.computerUse.socketDirectoryNotDirectory":
    "O diretório do socket do Uso do computador {path} não é um diretório.",
  "error.computerUse.socketDirectoryOtherOwner":
    "O diretório do socket do Uso do computador {path} pertence a outro usuário.",
  "error.computerUse.socketDirectoryShared":
    "O diretório do socket do Uso do computador {path} está aberto a outros usuários.",
  "error.computerUse.socketNotReady": "Ele não aceitou uma conexão em {seconds} segundos. {reason}",
  "error.computerUse.stoppedByUser":
    "O usuário parou o Uso do computador deste agente. Não use o Uso do computador de novo neste turno.",
} as const satisfies PartialTranslation<typeof source>;
