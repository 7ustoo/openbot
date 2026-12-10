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
    "Il bot è stato rimosso, o il gruppo è diventato un supergruppo. Collegalo di nuovo con “Collega una chat”.",
  "connector.telegram.helpRelayUnavailableHost":
    "OpenBot su {host} non può ricevere i messaggi di Telegram. Su {host}, accedi, dai un nome al server nelle impostazioni del server e tieni OpenBot aperto.",
  "connector.telegram.helpNotLinked":
    "Questa chat non è collegata a questo server. Seleziona Riconnetti per collegarla.",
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
  "connector.whatsapp.title": "WhatsApp",
  "connector.whatsapp.description":
    "Collega un numero WhatsApp a questo computer. Il WhatsApp Orchestrator interpella l'agente giusto e risponde.",
  "connector.whatsapp.descriptionHost":
    "Collega un numero WhatsApp a questo server. Il WhatsApp Orchestrator interpella l'agente giusto e risponde.",
  "connector.whatsapp.statusConnected": "Connesso",
  "connector.whatsapp.summaryConnected": {
    one: "{count} numero · Il WhatsApp Orchestrator risponde",
    other: "{count} numeri · Il WhatsApp Orchestrator risponde",
  },
  "connector.whatsapp.summaryNoAgent": {
    one: "{count} numero · Nessun agente risponde ancora",
    other: "{count} numeri · Nessun agente risponde ancora",
  },
  "connector.whatsapp.attentionTitle": {
    one: "{count} numero richiede attenzione",
    other: "{count} numeri richiedono attenzione",
  },
  "connector.whatsapp.connect": "Collega WhatsApp",
  "connector.whatsapp.actionFailed": "WhatsApp non ha accettato la modifica",
  "connector.whatsapp.numbersTitle": "Numeri",
  "connector.whatsapp.linkNumber": "Collega un numero",
  "connector.whatsapp.ownNumberNote":
    "La tua chat «Messaggio a te stesso» e le persone che autorizzi raggiungono OpenBot.",
  "connector.whatsapp.dedicatedNote":
    "La tua chat «Messaggio a te stesso» e le persone che autorizzi raggiungono OpenBot. Le altre ricevono un codice da darti.",
  "connector.whatsapp.helpLoggedOut":
    "WhatsApp ha rimosso questo computer dai dispositivi collegati. Collega di nuovo il numero.",
  "connector.whatsapp.helpLoggedOutHost":
    "WhatsApp ha rimosso questo server dai dispositivi collegati. Collega di nuovo il numero.",
  "connector.whatsapp.helpError":
    "OpenBot non riesce a raggiungere WhatsApp su questo numero. Riconnettiti, oppure disconnetti il numero.",
  "connector.whatsapp.helpKeysUnreadable":
    "OpenBot non riesce a leggere le chiavi salvate di questo numero. Collega di nuovo il numero.",
  "connector.whatsapp.retryAt": "WhatsApp ha chiesto a OpenBot di aspettare. Nuovo tentativo alle {time}.",
  "connector.whatsapp.pause": "Pausa",
  "connector.whatsapp.resume": "Riprendi",
  "connector.whatsapp.reconnect": "Riconnetti",
  "connector.whatsapp.linkAgain": "Ricollega",
  "connector.whatsapp.disconnect": "Disconnetti",
  "connector.whatsapp.disconnectAllTitle": "Disconnetti WhatsApp",
  "connector.whatsapp.disconnectAllSummary":
    "Tutti i numeri vengono disconnessi. Nessuno potrà più raggiungere i tuoi agenti tramite WhatsApp.",
  "connector.whatsapp.disconnectAllSummaryOrchestrator":
    "Tutti i numeri vengono disconnessi. Il WhatsApp Orchestrator e le sue conversazioni vengono eliminati da OpenBot.",
  "connector.whatsapp.rowAction": "{action}: {name}",
  "connector.whatsapp.ownNumber": "Numero personale",
  "connector.whatsapp.ownNumberDescription":
    "Possono scrivere solo la tua chat «Messaggio a te stesso» e le persone che autorizzi. Le altre non ricevono risposta. Quando è disattivato, OpenBot risponde alle persone sconosciute con un codice.",
  "connector.whatsapp.workingMessage": "Messaggio «Ci sto lavorando…»",
  "connector.whatsapp.workingMessageDescription":
    "OpenBot lo invia mentre l’agente lavora, poi lo sostituisce con la risposta. Una richiesta che attende una richiesta precedente riceve anche un messaggio di attesa. Solo la tua chat «Messaggio a te stesso» riceve questi messaggi, non le altre chat e i gruppi. Disattiva per inviare solo la risposta.",
  "connector.whatsapp.statusReactions": "Reazioni di stato",
  "connector.whatsapp.statusReactionsDescription":
    "OpenBot reagisce con 👀 quando arriva un messaggio e con ✅ quando la risposta è pronta. Disattiva per non inviare reazioni.",
  "connector.whatsapp.orchestratorTitle": "WhatsApp Orchestrator",
  "connector.whatsapp.orchestratorDescription":
    "Questo agente riceve i messaggi per OpenBot da tutti i tuoi numeri collegati. Risponde da solo a quelli brevi, passa il resto all'agente giusto e risponde su WhatsApp.",
  "connector.whatsapp.orchestratorNoneDescription":
    "Aggiungi il WhatsApp Orchestrator, altrimenti WhatsApp non riceve risposta.",
  "connector.whatsapp.note":
    "Sul tuo numero personale, scrivi nella chat «Messaggio a te stesso». Le persone che autorizzi scrivono al numero.",
  "connector.whatsapp.stepNumber": "Numero",
  "connector.whatsapp.stepAgent": "Agente",
  "connector.whatsapp.connectTitle": "Collega WhatsApp",
  "connector.whatsapp.connectDescription": "Seleziona il numero, poi collega questo computer da WhatsApp sul telefono.",
  "connector.whatsapp.connectDescriptionHost":
    "Seleziona il numero, poi collega questo server da WhatsApp sul telefono.",
  "connector.whatsapp.kindLabel": "Numero",
  "connector.whatsapp.kindPersonal": "Il mio numero personale",
  "connector.whatsapp.kindPersonalDescription":
    "OpenBot risponde solo alla tua chat «Messaggio a te stesso» e alle persone che autorizzi. Le altre persone non ricevono risposta.",
  "connector.whatsapp.kindDedicated": "Un numero solo per OpenBot",
  "connector.whatsapp.kindDedicatedDescription":
    "OpenBot risponde da questo numero a ogni persona sconosciuta con un codice da darti. Le approvi qui.",
  "connector.whatsapp.methodLabel": "Come collegare",
  "connector.whatsapp.methodQr": "Codice QR",
  "connector.whatsapp.methodCode": "Codice di abbinamento",
  "connector.whatsapp.phoneLabel": "Numero di telefono",
  "connector.whatsapp.phoneDescription": "Con il prefisso internazionale, ad esempio +44 7700 900123.",
  "connector.whatsapp.phoneInvalid": "Scrivi il numero di telefono con il prefisso internazionale.",
  "connector.whatsapp.showQr": "Mostra codice QR",
  "connector.whatsapp.getCode": "Ottieni codice",
  "connector.whatsapp.starting": "Richiesta di un codice a WhatsApp…",
  "connector.whatsapp.connectStepOpen": "Apri WhatsApp sul telefono",
  "connector.whatsapp.connectStepDevices": "Tocca Impostazioni, poi Dispositivi collegati, poi Collega un dispositivo",
  "connector.whatsapp.connectStepScan": "Inquadra questo codice con il telefono",
  "connector.whatsapp.connectWaiting": "In attesa del telefono. Il codice cambia circa ogni 20 secondi.",
  "connector.whatsapp.qrLabel": "Codice di collegamento WhatsApp",
  "connector.whatsapp.codeStepDevices": "In WhatsApp, apri Dispositivi collegati e tocca Collega un dispositivo",
  "connector.whatsapp.codeStepPhone": "Tocca Collega con il numero di telefono",
  "connector.whatsapp.codeStepType": "Digita questo codice sul telefono",
  "connector.whatsapp.codeLabel": "Codice di abbinamento {code}",
  "connector.whatsapp.copyCode": "Copia codice",
  "connector.whatsapp.codeWaiting": "In attesa del telefono.",
  "connector.whatsapp.failedTitle": "WhatsApp non si è collegato",
  "connector.whatsapp.failedTimeout": "Il codice è scaduto prima che il telefono lo usasse.",
  "connector.whatsapp.failedRefused": "WhatsApp ha rifiutato il collegamento. Aspetta qualche minuto, poi riprova.",
  "connector.whatsapp.failedBusy": "È in corso un altro collegamento. Aspetta che finisca, poi riprova.",
  "connector.whatsapp.failedUnavailable":
    "OpenBot non riesce a raggiungere WhatsApp. Controlla la connessione a Internet.",
  "connector.whatsapp.tryAgain": "Riprova",
  "connector.whatsapp.agentStepTitle": "Aggiungi il WhatsApp Orchestrator",
  "connector.whatsapp.agentStepDescription":
    "Questo nuovo agente risponde ai messaggi per OpenBot su {number} e su ogni numero che collegherai in seguito.",
  "connector.whatsapp.orchestratorName": "WhatsApp Orchestrator",
  "connector.whatsapp.orchestratorRole": "Risponde in WhatsApp e interpella il team",
  "connector.whatsapp.orchestratorDoesReceive": "Riceve per primo ogni messaggio WhatsApp per OpenBot",
  "connector.whatsapp.orchestratorDoesAnswer": "Risponde nella chat WhatsApp",
  "connector.whatsapp.orchestratorModel": "Modello",
  "connector.whatsapp.doneTitle": "OpenBot è collegato a {number}",
  "connector.whatsapp.done": "Fine",
  "connector.whatsapp.disconnectTitle": "Disconnettere {number}?",
  "connector.whatsapp.disconnectDescription":
    "OpenBot esce da WhatsApp su {number}. Se OpenBot era spento, rimuovi anche il dispositivo in WhatsApp > Dispositivi collegati.",
  "connector.whatsapp.disconnectEffect": "Nessuno può più raggiungere i tuoi agenti tramite {number}.",
  "connector.whatsapp.removeEffectKept": "Le conversazioni e il WhatsApp Orchestrator restano in OpenBot.",
  "connector.whatsapp.removeEffectDeleted":
    "È l'ultimo numero, quindi il WhatsApp Orchestrator e le sue conversazioni vengono eliminati da OpenBot.",
  "connector.whatsapp.keep": "Resta collegato",
  "connector.whatsapp.close": "Chiudi",
  "connector.whatsapp.sendersTitle": "Chi può scrivere a {number}",
  "connector.whatsapp.sendersDescription": "Questi contatti e gruppi possono affidare lavoro ai tuoi agenti.",
  "connector.whatsapp.sendersEmpty": "Solo tu puoi scrivere. Aggiungi un contatto o un gruppo.",
  "connector.whatsapp.sendersLimit": "Un numero può autorizzare al massimo {count} contatti e gruppi.",
  "connector.whatsapp.senderGroup": "Gruppo",
  "connector.whatsapp.removeSender": "Rimuovi",
  "connector.whatsapp.senderAccess": "Accesso di {name}",
  "connector.whatsapp.senderReplies": "Può dare compiti",
  "connector.whatsapp.senderReadOnly": "Sola lettura",
  "connector.whatsapp.senderMentions": "Solo menzioni",
  "connector.whatsapp.senderEveryMessage": "Ogni messaggio",
  "connector.whatsapp.addContact": "Aggiungi contatto",
  "connector.whatsapp.addGroup": "Aggiungi gruppo",
  "connector.whatsapp.contactTitle": "Aggiungi un contatto",
  "connector.whatsapp.contactDescription": "Questa persona può affidare lavoro ai tuoi agenti da WhatsApp.",
  "connector.whatsapp.contactName": "Nome",
  "connector.whatsapp.contactNameDescription": "Facoltativo. Se è vuoto, l'elenco mostra il numero di telefono.",
  "connector.whatsapp.add": "Aggiungi",
  "connector.whatsapp.groupTitle": "Aggiungi un gruppo",
  "connector.whatsapp.groupDescription":
    "Le persone in questo gruppo possono affidare lavoro ai tuoi agenti quando menzionano il numero o rispondono ai suoi messaggi.",
  "connector.whatsapp.groupSearch": "Cerca gruppi",
  "connector.whatsapp.groupsLoading": "Lettura dei gruppi…",
  "connector.whatsapp.groupsLoadFailed": "OpenBot non è riuscito a leggere i gruppi",
  "connector.whatsapp.groupsEmpty": "Questo numero non è in nessun gruppo.",
  "connector.whatsapp.groupsNoMatch": "Nessun gruppo ha questo nome.",
  "connector.whatsapp.groupAdded": "Aggiunto",
  "connector.whatsapp.requestsTitle": "Richieste per {number}",
  "connector.whatsapp.requestsDescription":
    "Queste persone hanno scritto al numero e hanno ricevuto un codice. Approva una persona solo se ti ha dato lo stesso codice.",
  "connector.whatsapp.requestsEmpty": "Nessuna richiesta.",
  "connector.whatsapp.requestDetail": "Codice {code} · {number}",
  "connector.whatsapp.approve": "Approva",
  "connector.whatsapp.deny": "Rifiuta",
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
  "connector.protonPass.title": "Proton Pass",
  "connector.protonPass.description":
    "Gli agenti accedono ai siti con le credenziali di una cassaforte Proton Pass condivisa.",
  "connector.protonPass.descriptionHost":
    "Gli agenti su {host} accedono ai siti con le credenziali di una cassaforte Proton Pass condivisa.",
  "connector.protonPass.connect": "Connetti",
  "connector.protonPass.moreWays": "Altri modi per connettere",
  "connector.protonPass.useKey": "Usa una chiave di accesso",
  "connector.protonPass.keyLabel": "Chiave di accesso",
  "connector.protonPass.keyPlaceholder": "pst_…",
  "connector.protonPass.setupTitle": "Configura",
  "connector.protonPass.setupDescription":
    "Connetti apre l’accesso a Proton nel browser. Poi OpenBot crea la cassaforte condivisa e conserva solo una chiave di sola lettura.",
  "connector.protonPass.setupDescriptionHost":
    "Connetti apre l’accesso a Proton nel browser. Poi {host} crea la cassaforte condivisa e conserva solo una chiave di sola lettura.",
  "connector.protonPass.vaultName": "Shared with OpenBot",
  "connector.protonPass.vaultSetup":
    "OpenBot crea questa cassaforte quando connetti. Spostaci le credenziali per condividerle.",
  "connector.protonPass.showSteps": "Mostra passaggi",
  "connector.protonPass.stepsLabel": "Passaggi di connessione",
  "connector.protonPass.stepSignIn": "Accedi",
  "connector.protonPass.stepVault": "Crea la cassaforte condivisa",
  "connector.protonPass.stepDone": "Fatto",
  "connector.protonPass.signInTitle": "Accedi a Proton",
  "connector.protonPass.signInStarting": "OpenBot avvia l’accesso. La pagina di Proton si apre nel browser.",
  "connector.protonPass.signInDescription":
    "L’accesso è aperto nel browser. Proton chiede la password e il secondo fattore.",
  "connector.protonPass.signInDescriptionHost":
    "L’accesso per {host} è aperto nel browser. Proton chiede la password e il secondo fattore.",
  "connector.protonPass.extraPasswordDescription": "Proton Pass chiede la tua password aggiuntiva.",
  "connector.protonPass.extraPasswordWrong": "La password aggiuntiva non è corretta. Inseriscila di nuovo.",
  "connector.protonPass.extraPasswordLabel": "Password aggiuntiva",
  "connector.protonPass.continue": "Continua",
  "connector.protonPass.setupStepTitle": "Creazione della cassaforte condivisa",
  "connector.protonPass.setupStepDescription":
    "OpenBot crea la cassaforte «{vault}» e una chiave di sola lettura. Poi chiude la tua sessione Proton.",
  "connector.protonPass.doneTitle": "Proton Pass è connesso",
  "connector.protonPass.doneDescription":
    "Sposta le credenziali in «{vault}» per permettere agli agenti di accedere con esse.",
  "connector.protonPass.failedTitle": "Proton Pass non si è connesso",
  "connector.protonPass.copyLink": "Copia link",
  "connector.protonPass.linkCopied": "Copiato",
  "connector.protonPass.openAgain": "Riapri",
  "connector.protonPass.done": "Fatto",
  "connector.protonPass.close": "Chiudi",
  "connector.protonPass.statusConnecting": "Connessione",
  "connector.protonPass.statusConnected": "Connesso",
  "connector.protonPass.statusExpired": "Chiave scaduta",
  "connector.protonPass.expiredTitle": "La chiave di Proton Pass è scaduta",
  "connector.protonPass.expiredDescription":
    "Gli agenti non possono accedere con le tue credenziali condivise finché non accedi di nuovo.",
  "connector.protonPass.reconnect": "Riconnetti",
  "connector.protonPass.planTitle": "Proton Pass richiede un piano con Pass Plus",
  "connector.protonPass.planDescription":
    "La CLI di Proton Pass richiede un piano Proton che includa Pass Plus. Altri piani a pagamento, come Mail Plus, non la includono. Cambia piano, poi connetti di nuovo.",
  "connector.protonPass.vaultTitle": "Cassaforte condivisa",
  "connector.protonPass.vaultDescription":
    "Gli agenti possono accedere con le credenziali di questa cassaforte. Spostaci una credenziale per condividerla.",
  "connector.protonPass.loginCount": { one: "{count} accesso", other: "{count} accessi" },
  "connector.protonPass.loginsLoading": "Conteggio delle credenziali…",
  "connector.protonPass.keyExpires": "Sola lettura. Scade il {date}.",
  "connector.protonPass.keyExpired": "Sola lettura. Scaduta il {date}.",
  "connector.protonPass.keyNoExpiry": "Sola lettura. Non scade.",
  "connector.protonPass.disconnectTitle": "Disconnetti Proton Pass",
  "connector.protonPass.disconnectSummary":
    "OpenBot elimina la sua chiave di accesso su questo computer. La cassaforte e le sue credenziali restano nel tuo account Proton.",
  "connector.protonPass.disconnectSummaryHost":
    "OpenBot elimina la sua chiave di accesso su {host}. La cassaforte e le sue credenziali restano nel tuo account Proton.",
  "connector.protonPass.disconnect": "Disconnetti",
  "connector.protonPass.actionFailed": "OpenBot non è riuscito a modificare la connessione a Proton Pass.",
