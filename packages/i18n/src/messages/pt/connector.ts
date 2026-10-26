  "connector.github.statusExpired": "Expirado",
  "connector.github.disconnectConfirmDescription": "Desconectar remove o login de @{login} deste computador.",
  // The same text for the connection of a joined server. {host} is the server name, such as Studio.
  "connector.github.descriptionHost":
    "Todos os agentes em {host} podem usar seus repositórios, issues e pull requests do GitHub, além de gh e git.",
  "connector.github.connectedSummaryHost": {
    one: "{count} repositório · todos os agentes em {host}",
    other: "{count} repositórios · todos os agentes em {host}",
  },
  "connector.github.disconnectConfirmDescriptionHost": "Desconectar remove o login de @{login} de {host}.",
  "connector.github.disconnectEffectKeptHost": "Os chats, arquivos e a memória dos agentes continuam em {host}.",
  "connector.statusUnknown": "Desconhecido",
  "connector.readFailed": "O OpenBot não conseguiu ler o estado desta conexão.",
  "connector.slack.workspaceTitle": "Espaços de trabalho",
  "connector.slack.disconnectAllTitle": "Desconectar Slack",
  "connector.slack.disconnectAllSummary":
    "Todos os workspaces são desconectados. Ninguém poderá falar com seus agentes pelo @OpenBot.",
  "connector.slack.disconnectAllSummaryOrchestrator":
    "Todos os workspaces são desconectados. O Orquestrador do Slack e as conversas dele são excluídos do OpenBot.",
  "connector.slack.pause": "Pausar",
    "Este agente recebe todas as solicitações do Slack. Ele mesmo responde às curtas, encaminha o restante do trabalho ao agente certo e publica a resposta na conversa.",
  "connector.slack.disconnectDescriptionHost":
    "O OpenBot para de responder em {workspace} e remove o token do Slack de {host}.",
  "connector.slack.removeEffectDeleted": "O Orquestrador do Slack e as conversas dele são excluídos do OpenBot.",
  "connector.slack.addWorkspace": "Adicionar espaço de trabalho",
  "connector.slack.limitReached": {
    one: "Você pode conectar no máximo {count} espaço de trabalho.",
    other: "Você pode conectar no máximo {count} espaços de trabalho.",
  },
  "connector.slack.summaryMany": {
    one: "{count} espaço de trabalho · O Orquestrador do Slack responde",
    other: "{count} espaços de trabalho · O Orquestrador do Slack responde",
  },
  "connector.discord.title": "Discord",
  "connector.discord.description":
    "As pessoas mencionam @OpenBot em um canal de um servidor do Discord. O Orquestrador do Discord consulta o agente certo e responde.",
  "connector.discord.statusConnected": "Conectado",
  "connector.discord.summaryConnected": "{workspace} · O Orquestrador do Discord responde",
  "connector.discord.attentionTitle": {
    one: "{count} servidor do Discord precisa de atenção",
    other: "{count} servidores do Discord precisam de atenção",
  },
  "connector.discord.connect": "Conectar Discord",
  "connector.discord.actionFailed": "O Discord não aceitou a alteração",
  "connector.discord.workspaceTitle": "Servidores do Discord",
  "connector.discord.workspaceDescription": "Mencione @OpenBot em um canal. Responda ao OpenBot para continuar.",
  "connector.discord.disconnectWorkspace": "Desconectar",
  "connector.discord.disconnectAllTitle": "Desconectar Discord",
  "connector.discord.disconnectAllSummary":
    "Todos os servidores são desconectados. Ninguém poderá falar com seus agentes pelo @OpenBot.",
  "connector.discord.disconnectAllSummaryOrchestrator":
    "Todos os servidores são desconectados. O Orquestrador do Discord e as conversas dele são excluídos do OpenBot.",
  "connector.discord.missingScopes":
    "O OpenBot não tem estas permissões no Discord: {scopes}. Desconecte o servidor do Discord e conecte-o novamente.",
  "connector.discord.retryAt": "O Discord pediu para o OpenBot aguardar. Ele tentará novamente às {time}.",
  "connector.discord.reconnect": "Reconectar",
  "connector.discord.pause": "Pausar",
  "connector.discord.resume": "Retomar",
  "connector.discord.rowAction": "{action}: {name}",
  "connector.discord.orchestratorTitle": "Orquestrador do Discord",
  "connector.discord.orchestratorDescription":
    "Este agente recebe todas as solicitações do Discord. Ele mesmo responde às curtas, encaminha o restante do trabalho ao agente certo e responde no canal.",
  "connector.discord.orchestratorNoneDescription":
    "Adicione o Orquestrador do Discord para que o Discord receba respostas.",
  "connector.discord.channelsNote": "O OpenBot vê os canais que a função dele pode visualizar.",
  "connector.discord.stepWorkspace": "Servidor do Discord",
  "connector.discord.stepAgent": "Agente",
  "connector.discord.connectTitle": "Conectar um servidor do Discord",
  "connector.discord.connectDescription": "O OpenBot adiciona um bot chamado OpenBot ao servidor do Discord.",
  "connector.discord.connectStepBrowser": "O Discord abre no seu navegador",
  "connector.discord.connectStepAllow": "Selecione o servidor e depois Autorizar",
  "connector.discord.connectStepReturn": "Esta janela continua quando o Discord terminar",
  "connector.discord.connectInDiscord": "Conectar no Discord",
  "connector.discord.connectWaiting": "Aguardando o Discord. Conclua a autorização no seu navegador.",
  "connector.discord.agentStepTitle": "Adicionar o Orquestrador do Discord",
  "connector.discord.orchestratorName": "Orquestrador do Discord",
  "connector.discord.orchestratorRole": "Responde no Discord e consulta a equipe",
  "connector.discord.orchestratorDoesReceive": "Recebe primeiro todas as solicitações do Discord",
  "connector.discord.orchestratorDoesAnswer": "Responde no canal do Discord",
  "connector.discord.orchestratorModel": "Modelo",
  "connector.discord.doneDescription": "Mencione @OpenBot em um canal. Responda ao OpenBot para continuar.",
  "connector.discord.done": "Concluir",
  "connector.discord.disconnectTitle": "Desconectar {workspace}?",
  "connector.discord.disconnectDescription":
    "O OpenBot para de responder em {workspace} e remove a conexão do Discord deste computador.",
  "connector.discord.disconnectDescriptionHost":
    "O OpenBot para de responder em {workspace} e remove a conexão do Discord de {host}.",
  "connector.discord.removeEffectKept": "As conversas e o Orquestrador do Discord continuam no OpenBot.",
  "connector.discord.removeEffectDeleted": "O Orquestrador do Discord e as conversas dele são excluídos do OpenBot.",
  "connector.discord.close": "Fechar",
  "connector.discord.addWorkspace": "Adicionar servidor do Discord",
  "connector.discord.limitReached": {
    one: "Você pode conectar no máximo {count} servidor do Discord.",
    other: "Você pode conectar no máximo {count} servidores do Discord.",
  },
  "connector.discord.summaryMany": {
    one: "{count} servidor do Discord · O Orquestrador do Discord responde",
    other: "{count} servidores do Discord · O Orquestrador do Discord responde",
  },
  "connector.discord.accessTitle": "Quem pode usar o OpenBot",
  "connector.discord.accessDescription": "O OpenBot responde só a essas pessoas. Ele ignora menções de outras pessoas.",
  "connector.discord.accessEveryone": "Todos no servidor",
  "connector.discord.accessEveryoneDescription":
    "Qualquer pessoa que pode postar em um canal que o OpenBot vê pode mencioná-lo.",
  "connector.discord.accessRoles": "Membros com {roles}",
  "connector.discord.accessChoose": "Escolher funções",
  "connector.discord.accessDialogTitle": "Quem pode usar o OpenBot em {workspace}?",
  "connector.discord.accessDialogDescription": "Sem nenhuma função selecionada, todos podem mencionar o OpenBot.",
  "connector.discord.accessLoading": "Carregando funções…",
  "connector.discord.accessLoadFailed": "As funções do Discord não carregaram",
  "connector.discord.accessNoRoles": "Este servidor não tem funções para escolher.",
  "connector.discord.accessRoleDeleted": "{role} (excluída)",
  "connector.discord.accessSave": "Salvar",
  "connector.discord.accessHostUpdate": "Atualize o OpenBot em {host} para escolher funções.",
  "connector.telegram.title": "Telegram",
  "connector.telegram.description":
    "Adicione o bot do OpenBot a um grupo do Telegram ou abra um chat direto com ele. O Orquestrador do Telegram consulta o agente certo e responde.",
  "connector.telegram.statusConnected": "Conectado",
  "connector.telegram.summaryConnected": {
    one: "{count} chat · O Orquestrador do Telegram responde",
    other: "{count} chats · O Orquestrador do Telegram responde",
  },
  "connector.telegram.summaryNoAgent": {
    one: "{count} chat · Nenhum agente responde ainda",
    other: "{count} chats · Nenhum agente responde ainda",
  },
  "connector.telegram.attentionTitle": {
    one: "{count} chat precisa de atenção",
    other: "{count} chats precisam de atenção",
  },
  "connector.telegram.connect": "Conectar Telegram",
  "connector.telegram.actionFailed": "O Telegram não aceitou a alteração",
  "connector.telegram.chatsTitle": "Chats",
  "connector.telegram.groupDescription": "As pessoas mencionam o bot ou respondem às mensagens dele.",
  "connector.telegram.directDescription": "Todas as mensagens deste chat vão para o Orquestrador do Telegram.",
  "connector.telegram.helpRemoved":
    "O bot do OpenBot não está mais neste chat. Desconecte o chat e adicione o bot novamente.",
  "connector.telegram.helpRelayUnavailable":
    "O OpenBot não consegue receber mensagens do Telegram neste computador. Entre na sua conta, dê um nome a este computador nas Configurações do servidor e mantenha o OpenBot aberto.",
  "connector.telegram.helpRelayUnavailableHost":
    "O OpenBot em {host} não consegue receber mensagens do Telegram. Em {host}, entre na sua conta, dê um nome ao servidor nas Configurações do servidor e mantenha o OpenBot aberto.",
  "connector.telegram.helpError": "O OpenBot não consegue acessar este chat. Reconecte ou desconecte o chat.",
  "connector.telegram.retryAt": "O Telegram pediu para o OpenBot aguardar. Ele tentará novamente às {time}.",
  "connector.telegram.pause": "Pausar",
  "connector.telegram.resume": "Retomar",
  "connector.telegram.reconnect": "Reconectar",
  "connector.telegram.disconnectChat": "Desconectar",
  "connector.telegram.disconnectAllTitle": "Desconectar Telegram",
  "connector.telegram.disconnectAllSummary":
    "Todos os chats são desconectados. Ninguém poderá falar com seus agentes pelo bot do OpenBot.",
  "connector.telegram.disconnectAllSummaryOrchestrator":
    "Todos os chats são desconectados. O Orquestrador do Telegram e as conversas dele são excluídos do OpenBot.",
  "connector.telegram.rowAction": "{action}: {name}",
  "connector.telegram.linkChat": "Vincular um chat",
  "connector.telegram.addToGroup": "Adicionar a um grupo",
  "connector.telegram.openDirectChat": "Abrir um chat direto",
  "connector.telegram.orchestratorTitle": "Orquestrador do Telegram",
  "connector.telegram.orchestratorDescription":
    "Este agente recebe as mensagens para o OpenBot de todos os seus chats do Telegram. Ele mesmo responde às curtas, encaminha o restante do trabalho ao agente certo e publica a resposta no chat.",
  "connector.telegram.orchestratorNoneDescription":
    "Adicione o Orquestrador do Telegram para que o Telegram receba respostas.",
  "connector.telegram.mentionNote":
    "Em um grupo, mencione o bot ou responda às mensagens dele. Em um chat direto, todas as mensagens vão para o bot.",
  "connector.telegram.stepChat": "Chat",
  "connector.telegram.stepAgent": "Agente",
  "connector.telegram.connectTitle": "Vincular um chat do Telegram",
  "connector.telegram.connectDescription":
    "Adicione o bot do OpenBot a um grupo ou abra um chat direto com ele. Um único bot atende todos os seus chats.",
  "connector.telegram.connectStepBrowser": "O Telegram abre no seu navegador",
  "connector.telegram.connectStepPick": "Selecione o grupo ou clique em Iniciar no chat direto",
  "connector.telegram.connectStepReturn": "Esta janela continua quando o chat estiver vinculado",
  "connector.telegram.connectWaiting": "Aguardando o Telegram. Selecione o chat no Telegram.",
  "connector.telegram.agentStepTitle": "Adicionar o Orquestrador do Telegram",
  "connector.telegram.agentStepDescription":
    "Este novo agente responde às mensagens para o OpenBot em {chat} e em cada chat que você vincular depois.",
  "connector.telegram.orchestratorName": "Orquestrador do Telegram",
  "connector.telegram.orchestratorRole": "Responde no Telegram e consulta a equipe",
  "connector.telegram.orchestratorDoesReceive": "Recebe primeiro todas as mensagens do Telegram para o OpenBot",
  "connector.telegram.orchestratorDoesAnswer": "Publica a resposta no chat do Telegram",
  "connector.telegram.orchestratorModel": "Modelo",
  "connector.telegram.done": "Concluir",
  "connector.telegram.disconnectTitle": "Desconectar {chat}?",
  "connector.telegram.leaveDescription": "O bot do OpenBot sai de {chat} e o OpenBot para de responder lá.",
  "connector.telegram.disconnectEffect":
    "As pessoas em {chat} não poderão mais acessar seus agentes por meio do bot do OpenBot.",
  "connector.telegram.removeEffectKept": "As conversas e o Orquestrador do Telegram continuam no OpenBot.",
  "connector.telegram.removeEffectDeleted":
    "Este é o último chat, então o Orquestrador do Telegram e as conversas dele são excluídos do OpenBot.",
  "connector.telegram.close": "Fechar",
  "connector.onePassword.title": "1Password",
  "connector.onePassword.description":
    "Compartilhe um cofre dedicado do 1Password com o OpenBot por meio de uma conta de serviço, para que os agentes possam entrar em sites no navegador do OpenBot.",
  "connector.onePassword.howItWorks":
    "A conexão cria um cofre “Shared with OpenBot” na sua conta do 1Password e uma conta de serviço que só consegue ler esse cofre. O OpenBot preenche os logins salvos no navegador deste computador, então só os itens que você mover para esse cofre são compartilhados. Os agentes nunca veem uma senha.",
  "connector.onePassword.connect": "Conectar o 1Password",
  "connector.onePassword.setupTitle": "Configuração",
  "connector.onePassword.stepCliTitle": "Instalar a CLI do 1Password",
  "connector.onePassword.stepCliChecking": "Procurando a CLI do 1Password neste computador",
  "connector.onePassword.stepCliInstalling": "Baixando a CLI do 1Password do 1Password",
  "connector.onePassword.stepCliReady": "A versão {version} está instalada.",
  "connector.onePassword.stepCliMissing":
    "O OpenBot baixa a CLI do 1Password para uma pasta própria. Não é preciso senha de administrador.",
  "connector.onePassword.stepCliManual":
    "O OpenBot não consegue instalá-la neste computador. Instale-a pelo 1Password e volte a esta página.",
  "connector.onePassword.installCli": "Instalar",
  "connector.onePassword.stepAppTitle": "Ativar a integração com a CLI",
  "connector.onePassword.stepAppDescription":
    "No app do 1Password, abra Ajustes > Desenvolvedor e ative “Integrar com a CLI do 1Password”.",
  "connector.onePassword.stepAppReady": "O app do 1Password permite que a CLI crie o cofre compartilhado.",
  "connector.onePassword.openApp": "Abrir o 1Password",
  "connector.onePassword.openAppFailed": "O OpenBot não conseguiu abrir o 1Password.",
  "connector.onePassword.checkAgain": "Verificar de novo",
  "connector.onePassword.stepVaultTitle": "Criar o cofre compartilhado",
  "connector.onePassword.stepVaultDescription":
    "O OpenBot cria o cofre “Shared with OpenBot” e uma conta de serviço que só consegue lê-lo. O 1Password pede sua aprovação.",
  "connector.onePassword.useTokenDescription":
    "Em vez destes passos, cole um token de conta de serviço do 1Password.com.",
  "connector.onePassword.useTokenAction": "Usar token",
  "connector.onePassword.tokenLabel": "Token da conta de serviço",
  "connector.onePassword.tokenPlaceholder": "ops_…",
  "connector.onePassword.connectWithToken": "Conectar",
  "connector.onePassword.approveInApp": "Aprove o pedido no app do 1Password",
  "connector.onePassword.cancel": "Cancelar",
  "connector.onePassword.chooseAccountTitle": "Escolha uma conta",
  "connector.onePassword.chooseAccountDescription": "O OpenBot cria o cofre compartilhado na conta que você escolher.",
  "connector.onePassword.useAccount": "Usar esta conta",
  "connector.onePassword.vaultTitle": "Cofre compartilhado",
  "connector.onePassword.vaultDescription":
    "Mova um login para este cofre no 1Password para que os agentes possam usá-lo. Remova-o para parar.",
  "connector.onePassword.loginsLoading": "Lendo os logins do 1Password",
  "connector.onePassword.loginCount": { one: "{count} login", other: "{count} logins" },
  "connector.onePassword.disconnect": "Desconectar",
  "connector.onePassword.disconnectTitle": "Desconectar o 1Password",
  "connector.onePassword.disconnectSummary":
    "O OpenBot esquece o token. O cofre e a conta de serviço continuam no 1Password; remova-os lá se não precisar mais deles.",
  "connector.onePassword.actionFailed": "O OpenBot não conseguiu alterar a conexão com o 1Password.",
  "connector.onePassword.statusConnected": "Conectado",
  "connector.onePassword.statusConnecting": "Conectando",
  "connector.onePassword.descriptionHost":
    "Compartilhe um cofre dedicado do 1Password com o OpenBot em {host} por meio de uma conta de serviço, para que os agentes em {host} possam entrar em sites no navegador dele.",
  "connector.onePassword.howItWorksHost":
    "{host} se conecta com um token de conta de serviço. No 1Password.com, crie uma conta de serviço que possa ler apenas o cofre que você compartilha com o OpenBot e cole o token dela aqui. {host} verifica o token e o guarda; este computador não. Os agentes nunca veem uma senha.",
  "connector.onePassword.disconnectSummaryHost":
    "{host} esquece o token. O cofre e a conta de serviço continuam no 1Password; remova-os lá se não precisar mais deles.",
  "connector.bitwarden.disconnectAction": "Desconectar",
  "connector.bitwarden.disconnectSummary":
    "O OpenBot esquece a chave de sessão. Os agentes não podem mais preencher logins do Bitwarden. Os outros clientes do Bitwarden continuam desbloqueados.",
  "connector.bitwarden.disconnectSummaryHost":
    "{host} remove a chave de API e a senha mestra. Os agentes em {host} não podem mais preencher logins do Bitwarden.",
  "connector.bitwarden.actionFailed": "O OpenBot não conseguiu alterar a conexão com o Bitwarden.",
  "connector.bitwarden.descriptionHost":
    "Preencha logins do navegador em {host} a partir do Bitwarden ou do Vaultwarden.",
  "connector.bitwarden.setupHost":
    "{host} entra com a própria CLI do Bitwarden. No seu cofre, crie uma pasta chamada Shared with OpenBot e coloque nela apenas os logins que os agentes podem usar. No cofre web, abra Configurações › Segurança › Chaves e veja sua chave de API. Informe abaixo o endereço do servidor, client_id, client_secret e sua senha mestra.",
  "connector.bitwarden.scopeHost":
    "Todos os agentes em {host} podem usar os logins correspondentes em Shared with OpenBot. O OpenBot usa origens HTTPS exatas. Ele não usa itens que pedem a senha mestra nem itens com uma regra personalizada de correspondência de URI.",
  "connector.bitwarden.sessionHost":
    "{host} guarda a chave de API e a senha mestra criptografadas, para desbloquear de novo depois de reiniciar. Este computador não as guarda. Desconectar as remove de {host}. {host} precisa acessar o endereço do servidor por HTTPS.",
  "connector.bitwarden.folderTitle": "Pasta compartilhada",
  "connector.bitwarden.folderDescription":
    "Mova um login para esta pasta no Bitwarden para que os agentes possam usá-lo. Remova-o para parar.",
  "connector.bitwarden.folderName": "Shared with OpenBot",
  "connector.bitwarden.folderKind": "Pasta no Bitwarden",
  "connector.bitwarden.clientId": "client_id da chave de API",
  "connector.bitwarden.clientSecret": "client_secret da chave de API",
  "connector.bitwarden.masterPassword": "Senha mestra",
  "connector.bitwarden.connecting": "Conectando",
