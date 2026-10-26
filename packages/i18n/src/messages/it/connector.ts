  "connector.github.moreRepositories": { one: "E {count} altro repository", other: "E altri {count} repository" },
  "connector.github.statusExpired": "Scaduto",
  "connector.github.descriptionHost":
    "Ogni agente su {host} può usare i tuoi repository, issue e pull request GitHub, oltre a gh e git.",
  "connector.github.connectedSummaryHost": {
    one: "{count} repository · ogni agente su {host}",
    other: "{count} repository · ogni agente su {host}",
  },
  "connector.github.disconnectConfirmDescriptionHost": "«Disconnetti» rimuove l'accesso di @{login} da {host}.",
  "connector.github.disconnectEffectKeptHost": "Chat, file e memoria degli agenti restano su {host}.",
  "connector.statusUnknown": "Sconosciuto",
  "connector.readFailed": "OpenBot non è riuscito a leggere lo stato di questa connessione.",
  "connector.slack.workspaceTitle": "Workspace",
  "connector.slack.disconnectAllTitle": "Disconnetti Slack",
  "connector.slack.disconnectAllSummary":
    "Tutti i workspace vengono disconnessi. Nessuno potrà più raggiungere i tuoi agenti tramite @OpenBot.",
  "connector.slack.disconnectAllSummaryOrchestrator":
    "Tutti i workspace vengono disconnessi. Lo Slack Orchestrator e le sue conversazioni vengono eliminati da OpenBot.",
  "connector.slack.retryAt": "Slack ha chiesto a OpenBot di aspettare. Nuovo tentativo alle {time}.",
  "connector.slack.pause": "Pausa",
  "connector.slack.stepWorkspace": "Workspace",
  "connector.slack.disconnectDescriptionHost":
    "OpenBot smette di rispondere in {workspace} e rimuove da {host} il suo token Slack.",
  "connector.slack.removeEffectDeleted": "Lo Slack Orchestrator e le sue conversazioni vengono eliminati da OpenBot.",
  "connector.slack.addWorkspace": "Aggiungi workspace",
  "connector.slack.limitReached": {
    one: "Puoi connettere al massimo {count} workspace.",
    other: "Puoi connettere al massimo {count} workspace.",
  },
  "connector.slack.summaryMany": {
    one: "{count} workspace · Lo Slack Orchestrator risponde",
    other: "{count} workspace · Lo Slack Orchestrator risponde",
  },
  "connector.discord.disconnectAllTitle": "Disconnetti Discord",
  "connector.discord.disconnectAllSummary":
    "Tutti i server vengono disconnessi. Nessuno potrà più raggiungere i tuoi agenti tramite @OpenBot.",
  "connector.discord.disconnectAllSummaryOrchestrator":
    "Tutti i server vengono disconnessi. Il Discord Orchestrator e le sue conversazioni vengono eliminati da OpenBot.",
  "connector.discord.retryAt": "Discord ha chiesto a OpenBot di aspettare. Nuovo tentativo alle {time}.",
  "connector.discord.pause": "Pausa",
    "Questo agente riceve ogni richiesta da Discord. Risponde da solo a quelle brevi, passa il resto all'agente giusto e invia la risposta nel canale.",
  "connector.discord.disconnectDescriptionHost":
    "OpenBot smette di rispondere in {workspace} e rimuove da {host} la connessione a Discord.",
  "connector.discord.removeEffectDeleted":
    "Il Discord Orchestrator e le sue conversazioni vengono eliminati da OpenBot.",
  "connector.discord.addWorkspace": "Aggiungi server Discord",
  "connector.discord.limitReached": {
    one: "Puoi connettere al massimo {count} server Discord.",
    other: "Puoi connettere al massimo {count} server Discord.",
  },
  "connector.discord.summaryMany": {
    one: "{count} server Discord · Il Discord Orchestrator risponde",
    other: "{count} server Discord · Il Discord Orchestrator risponde",
  },
  "connector.discord.accessTitle": "Chi può usare OpenBot",
  "connector.discord.accessDescription": "OpenBot risponde solo a queste persone. Ignora le menzioni degli altri.",
  "connector.discord.accessEveryone": "Tutti nel server",
  "connector.discord.accessEveryoneDescription":
    "Chiunque possa scrivere in un canale che OpenBot vede può menzionarlo.",
  "connector.discord.accessRoles": "Membri con {roles}",
  "connector.discord.accessChoose": "Scegli ruoli",
  "connector.discord.accessDialogTitle": "Chi può usare OpenBot in {workspace}?",
  "connector.discord.accessDialogDescription": "Senza ruoli selezionati, tutti possono menzionare OpenBot.",
  "connector.discord.accessLoading": "Caricamento ruoli…",
  "connector.discord.accessLoadFailed": "I ruoli Discord non sono stati caricati",
  "connector.discord.accessNoRoles": "Questo server non ha ruoli da scegliere.",
  "connector.discord.accessRoleDeleted": "{role} (eliminato)",
  "connector.discord.accessSave": "Salva",
  "connector.discord.accessHostUpdate": "Aggiorna OpenBot su {host} per scegliere i ruoli.",
  "connector.telegram.helpRelayUnavailableHost":
    "OpenBot su {host} non può ricevere i messaggi di Telegram. Su {host}, accedi, dai un nome al server nelle impostazioni del server e tieni OpenBot aperto.",
  "connector.telegram.retryAt": "Telegram ha chiesto a OpenBot di aspettare. Nuovo tentativo alle {time}.",
  "connector.telegram.disconnectAllTitle": "Disconnetti Telegram",
  "connector.telegram.disconnectAllSummary":
    "Tutte le chat vengono disconnesse. Nessuno potrà più raggiungere i tuoi agenti tramite il bot OpenBot.",
  "connector.telegram.disconnectAllSummaryOrchestrator":
    "Tutte le chat vengono disconnesse. Il Telegram Orchestrator e le sue conversazioni vengono eliminati da OpenBot.",
  "connector.telegram.linkChat": "Collega una chat",
  "connector.telegram.leaveDescription": "Il bot OpenBot esce da {chat} e OpenBot smette di rispondere lì.",
  "connector.telegram.removeEffectDeleted":
    "È l’ultima chat, quindi il Telegram Orchestrator e le sue conversazioni vengono eliminati da OpenBot.",
  "connector.onePassword.openAppFailed": "OpenBot non è riuscito ad aprire 1Password.",
  "connector.onePassword.checkAgain": "Ricontrolla",
    "OpenBot crea il vault «Shared with OpenBot» e un account di servizio che può solo leggerlo. 1Password ti chiede di approvare.",
  "connector.onePassword.useTokenDescription":
    "Invece di questi passaggi, incolla un token dell'account di servizio da 1Password.com.",
  "connector.onePassword.useTokenAction": "Usa token",
  "connector.onePassword.descriptionHost":
    "Condividi con OpenBot su {host} un vault 1Password dedicato tramite un account di servizio, così gli agenti su {host} possono accedere ai siti nel suo browser.",
  "connector.onePassword.howItWorksHost":
    "{host} si connette con un token di account di servizio. Su 1Password.com, crea un account di servizio che può leggere solo il vault che condividi con OpenBot, poi incolla qui il suo token. {host} verifica il token e lo conserva; questo computer no. Gli agenti non vedono mai una password.",
  "connector.onePassword.disconnectSummaryHost":
    "{host} dimentica il token. Il vault e l'account di servizio restano in 1Password: rimuovili lì se non ti servono più.",
  "connector.bitwarden.disconnectAction": "Disconnetti",
  "connector.bitwarden.disconnectSummary":
    "OpenBot dimentica la chiave di sessione. Gli agenti non possono più compilare gli accessi da Bitwarden. Gli altri client Bitwarden restano sbloccati.",
  "connector.bitwarden.disconnectSummaryHost":
    "{host} rimuove la chiave API e la password principale. Gli agenti su {host} non possono più compilare gli accessi da Bitwarden.",
  "connector.bitwarden.actionFailed": "OpenBot non è riuscito a cambiare la connessione a Bitwarden.",
  "connector.bitwarden.descriptionHost": "Compila gli accessi del browser su {host} da Bitwarden o Vaultwarden.",
  "connector.bitwarden.setupHost":
    "{host} accede con la propria CLI di Bitwarden. Nella tua cassaforte, crea una cartella chiamata Shared with OpenBot e mettici solo gli accessi che gli agenti possono usare. Nella cassaforte web, apri Impostazioni › Sicurezza › Chiavi e mostra la tua chiave API. Inserisci qui sotto l’indirizzo del server, client_id, client_secret e la tua password principale.",
  "connector.bitwarden.scopeHost":
    "Tutti gli agenti su {host} possono usare gli accessi corrispondenti in Shared with OpenBot. OpenBot usa origini HTTPS esatte. Non usa elementi che chiedono la password principale o che hanno una regola di corrispondenza URI personalizzata.",
  "connector.bitwarden.sessionHost":
    "{host} conserva la chiave API e la password principale cifrate, così può sbloccare di nuovo dopo un riavvio. Questo computer non le conserva. Disconnetti le rimuove da {host}. {host} deve raggiungere l’indirizzo del server tramite HTTPS.",
  "connector.bitwarden.folderTitle": "Cartella condivisa",
  "connector.bitwarden.folderDescription":
    "Sposta un accesso in questa cartella in Bitwarden per permettere agli agenti di usarlo. Rimuovilo per smettere.",
  "connector.bitwarden.folderName": "Shared with OpenBot",
  "connector.bitwarden.folderKind": "Cartella in Bitwarden",
  "connector.bitwarden.clientId": "client_id della chiave API",
  "connector.bitwarden.clientSecret": "client_secret della chiave API",
  "connector.bitwarden.masterPassword": "Password principale",
  "connector.bitwarden.connecting": "Connessione",
