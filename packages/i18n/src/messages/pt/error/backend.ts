  "error.backend.databaseIntegrity": "O banco de dados do OpenBot falhou na verificação de integridade.",
  "error.backend.iceServerNoPort": "O servidor ICE da área de trabalho remota não recebeu uma porta.",
  "error.backend.channelsRetired":
    "Os canais não são mais compatíveis. Coloque os agentes em uma seção da barra lateral para que trabalhem juntos.",
  "error.backend.turnNotStarted": "O provedor não iniciou este turno.",
  "error.backend.routineResultConnectionOff":
    "Esta conexão de mensagens está desativada ou foi removida. Escolha outro lugar.",
  "error.backend.routineResultNoDelivery": "Esta execução não tem uma resposta para enviar de novo.",
  "error.backend.agentMemoryLimitReached":
    "Você tem {saved} de {limit} memórias. Para abrir espaço, atualize uma memória pelo memoryId com o texto combinado de duas memórias relacionadas e esqueça a outra, ou esqueça uma memória que não é mais verdadeira. Depois tente de novo.",
  "error.backend.agentMemoryLimitExceeded":
    "Você tem {saved} memórias, e o limite é {limit}. O usuário definiu o limite abaixo do número de memórias salvas. Não esqueça memórias para abrir espaço. Diga ao usuário que esta memória não foi salva.",
  "error.backend.recipientHidden": "Este agente está oculto. Restaure-o para enviar mensagens.",
  "error.backend.routineOncePassed": "O horário desta rotina única já passou. Escolha uma data ou hora posterior.",
  "error.backend.agentWaitLimit":
    "Este agente já tem {count} esperas abertas. Feche uma espera com openbot.close_wait antes de abrir outra.",
  "error.backend.agentWaitGone": "Esta espera não está aberta. O agente a fechou ou alguém a cancelou.",
  "error.backend.agentWaitNoRequest": "Uma espera precisa de uma mensagem para continuar. Este turno não tem mensagem.",
  "error.backend.agentWaitOwnChatOnly":
    "Abra uma espera apenas no seu próprio chat. Uma tarefa de canal ou de mensagens não pode esperar.",
  "error.backend.agentWaitNoteRequired": "Escreva uma nota curta que diga para que serve a espera.",
  "error.backend.agentWaitRoutineGone": "Este agente não tem nenhuma rotina com este id.",
  "error.backend.agentWaitNoRoutine":
    "Somente uma execução de uma das suas rotinas desperta uma espera, e você não tem nenhuma rotina. Crie uma com openbot.create_routine e depois abra a espera.",
  "error.backend.agentWaitRemoteUnsupported": "As esperas abertas só estão disponíveis para agentes neste computador.",
  "error.backend.mcpSignInRequired":
    "Este servidor pede que você se autentique. Escolha Entrar para continuar no navegador.",
  "error.backend.mcpSignInOnHost": "Este servidor pede autenticação. Entre nele pelo OpenBot no computador anfitrião.",
  "error.backend.mcpSignInNeedsHttps":
    "Este servidor pede autenticação, e o OpenBot só se autentica por https. Altere a URL para {url}.",
  "error.backend.mcpSignInCancelled": "A autenticação foi cancelada.",
  "error.backend.mcpSignInTimedOut": "A autenticação não foi concluída no navegador.",
  "error.backend.mcpSignInResponseTimedOut": "A resposta da autenticação não chegou a tempo.",
  "error.backend.mcpServerExited":
    "O servidor parou antes de responder. Execute o comando em um terminal para ver o erro.",
  "error.backend.mcpServerUnreachable": "O OpenBot não conseguiu acessar o servidor. Verifique a URL e sua rede.",
  "error.backend.mcpLocalServerOff":
    "Nenhum servidor responde em {address} neste computador. Inicie o servidor ou ative-o no app que o executa e tente novamente.",
  "error.backend.mcpServerBlocked":
    "Este computador bloqueou a conexão com o servidor. Verifique seu firewall ou software de segurança e tente novamente.",
  "error.backend.mcpServerIncompatible":
    "Algo respondeu neste endereço, mas não como um servidor MCP por Streamable HTTP. Verifique a URL e atualize o app que executa o servidor.",
  "error.backend.mcpRemoteBridge":
    "{reason} Este comando executa a ponte mcp-remote. Escolha Streamable HTTP com a URL {url} e o OpenBot faz a autenticação para você.",
  "error.backend.workspacePathNotDirectory": "O caminho do espaço de trabalho não é uma pasta.",
  "error.backend.workspacePathMissing": "Nada existe em {path} no espaço de trabalho do agente {root}.",
  "error.backend.workspacePathMissingForMember": "Nada existe em {path} no espaço de trabalho do agente.",
  "error.backend.mcpSignInAppUrl": "O app de autenticação precisa de uma URL de servidor válida.",
  "error.backend.mcpSignInAppClientId": "Digite o ID do cliente do app de autenticação.",
  "error.backend.mcpSignInAppIssuerChanged":
    "O servidor de autenticação deste servidor MCP mudou, então o OpenBot não enviou o app de autenticação a ele. Se a mudança estiver correta, remova o app de autenticação e adicione-o de novo.",
  "error.backend.mcpSignInAppNoServer":
    "Salve este servidor MCP como servidor de URL antes de adicionar um app de autenticação.",
  "error.backend.mcpSignInAppUnavailable": "Este computador não consegue guardar um app de autenticação.",
