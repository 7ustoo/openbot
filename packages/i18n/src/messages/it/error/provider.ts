    "OpenBot non è riuscito a registrare il Controllo del computer nella configurazione di Codex. Controlla che il config.toml di Codex sia valido e scrivibile, poi riavvia OpenBot. Puoi disattivare il Controllo del computer nelle impostazioni dell'agente per continuare senza.",
  "error.provider.codexUnresponsive": "Codex ha smesso di rispondere, quindi OpenBot ha terminato il suo processo.",
  "error.provider.acpUnresponsive": "{provider} non ha risposto in tempo, quindi OpenBot ha terminato il suo processo.",
  "error.provider.acpSignInLost":
    "{provider} ha perso l’accesso, quindi OpenBot ha terminato il suo processo. Invia di nuovo il messaggio.",
  "error.provider.acpRefusedUntilRestart":
    "{provider} ha rifiutato un messaggio, quindi OpenBot ha terminato il suo processo. Invia di nuovo il messaggio.",
  "error.provider.acpServerLost": "{provider} ha perso la connessione. Invia di nuovo il messaggio.",
  "error.provider.acpServerLostEnded":
    "{provider} ha perso la connessione, quindi OpenBot ha terminato il suo processo.",
  "error.provider.acpSettingsTimedOut": "{provider} non ha risposto in tempo. Riprova tra un momento.",
  "error.provider.acpPlanUsedUp":
    "{provider} segnala che il tuo piano è esaurito. Scegli un altro modello o passa a un piano {provider} superiore.",
  "error.provider.acpMcpNotLoaded":
    "{provider} non ha caricato gli strumenti di OpenBot, quindi questo agente non può usarli né contattare i suoi compagni. Una policy del team {provider} può bloccare i server MCP locali. Chiedi all’amministratore del team di consentirli, poi riprova.",
  "error.provider.acpToolsNotLoaded":
    "{provider} ha eseguito questo messaggio senza gli strumenti di OpenBot, quindi l’agente non ha potuto contattare i compagni, usare il browser né allegare file. Riprova.",
  "error.provider.acpOwnMcpServerFailed":
    "{provider} non è riuscito ad avviare il server MCP {name}, quindi la risposta si è fermata. Questo server è nelle tue impostazioni di {provider}, non in OpenBot. Rimuovilo o riparalo lì, poi avvia una nuova chat.",
  "error.provider.environmentNameInvalid":
    "{name} non è un nome di variabile valido. Usa lettere, cifre e _, senza iniziare con una cifra.",
  "error.provider.environmentNameReserved": "OpenBot imposta {name} per questo provider. Rimuovi questa variabile.",
  "error.provider.environmentNameDuplicate": "{name} compare più di una volta nell’elenco.",
  "error.provider.environmentValueTooLong": "Il valore di {name} è troppo lungo.",
  "error.provider.environmentTooMany": "Un provider può avere al massimo {limit} variabili.",
  "error.provider.environmentSecretsTooLarge":
    "I valori sensibili sono troppo lunghi nel complesso. Salva valori più brevi o meno valori.",
  "error.provider.removeWhileOn": "Disattiva il provider prima di rimuoverne il download.",
  "error.provider.removeWhileDownloading": "Attendi la fine del download, poi rimuovilo.",
  "error.provider.removeIncomplete": "Un programma usa alcuni file di questa CLI. Chiudilo e riprova.",
  "error.provider.removeDownloadsFailed": "Impossibile rimuovere i download della CLI di {providers}.",
  "error.provider.downloadStalled":
    "Il download si è interrotto perché non sono arrivati dati per un minuto. Controlla la connessione a internet, poi riprova.",
  "error.provider.downloadUnreachable":
    "OpenBot non è riuscito a scaricare un file del runtime. Controlla la connessione a internet, poi riprova.",
  "error.provider.runtimeInstallFailed":
    "Il download è completo, ma OpenBot non è riuscito a installare i file. Un antivirus o un altro programma può bloccarli. Riprova.",
  "error.provider.runtimeSetupFailed": "OpenBot non è riuscito a completare la configurazione. Riprova.",
  "error.provider.contextWindowInvalid":
    "La finestra di contesto di un modello deve essere un numero intero di token tra {min} e {max}.",
  "error.provider.reasoningEffortsInvalid": "I livelli di impegno di un modello non sono validi.",
  "error.provider.inputsInvalid": "I tipi di input di un modello non sono validi.",
  "error.provider.keyInvalidCharacters":
    "La chiave del provider contiene uno spazio o un carattere che una chiave non può contenere.",
  "error.provider.acpModelsNotLoaded":
    "{provider} non è riuscito a caricare i suoi modelli. Invia di nuovo il messaggio.",
  "error.provider.codexManagedNotStarted":
    "ChatGPT è stato scaricato ma non è stato possibile avviarlo. Scaricalo di nuovo in OpenBot.",
  "error.provider.claudeManagedNotStarted":
    "Claude è stato scaricato ma non è stato possibile avviarlo. Scaricalo di nuovo in OpenBot.",
  "error.provider.stoppedBeforeStart":
    "{provider} si è fermato prima che questo messaggio iniziasse. Invia di nuovo il messaggio.",
  "error.provider.sessionStartTimedOut":
    "{provider} non ha aperto una nuova chat in tempo, quindi questo messaggio non è iniziato. Sul computer che esegue OpenBot, apri Provider, seleziona {provider} e fai clic su Riavvia. Poi riprova.",
  "error.provider.sessionResumeTimedOut":
    "{provider} non ha aperto questa chat in tempo, quindi questo messaggio non è iniziato. Sul computer che esegue OpenBot, apri Provider, seleziona {provider} e fai clic su Riavvia. Poi riprova.",
  "error.provider.acpSessionOpenTimedOut":
    "{provider} non ha aperto questa chat in tempo, quindi questo messaggio non è iniziato. Invia di nuovo il messaggio.",
  "error.provider.serviceUnreachable":
    "{provider} non riesce a connettersi al suo servizio. Controlla la connessione a internet. OpenBot riproverà.",
  "error.provider.serviceUnreachableRefresh":
    "{provider} non riesce a connettersi al suo servizio. Controlla la connessione a internet, poi aggiorna i provider.",
  "error.provider.serviceUnreachableTryAgain":
    "{provider} non riesce a connettersi al suo servizio. Controlla la connessione a internet, poi riprova.",
  "error.provider.acpStartTimedOut":
    "{provider} non ha finito di avviarsi entro {seconds} s. Il computer potrebbe essere occupato.",
  "error.provider.acpModelsTimedOut":
    "{provider} non ha elencato i suoi modelli entro {seconds} s. Il computer potrebbe essere occupato.",
  "error.provider.startStopped":
    "{provider} non si è avviato più volte di seguito, quindi OpenBot ha smesso di provare. Aggiorna i provider per riprovare.",
  "error.provider.startPaused":
    "{provider} non si è avviato più volte di seguito. OpenBot riproverà con il prossimo messaggio o la prossima routine. Per riprovare ora, aggiorna i provider.",
  "error.provider.tempDiskSpace":
    "{provider} ha bisogno di almeno 1 GB di spazio libero su disco per avviarsi. Libera spazio, poi aggiorna i provider.",
  "error.provider.hostSignInEnded": "{provider} non ha completato l'accesso. Riprova.",
  "error.provider.claudeLoginNotSaved":
    "Claude non è riuscito a salvare l’accesso sul Mac. Riavvia il Mac su cui è in esecuzione OpenBot, poi connetti di nuovo Claude.",
  "error.provider.codexModelProvider":
    "Su questo computer Codex usa un altro fornitore di modelli, e quel fornitore non usa un accesso a ChatGPT o una chiave API di OpenAI. Gli agenti ChatGPT possono già usare quel fornitore. Per usare il tuo account ChatGPT, reimposta OpenAI come fornitore di modelli di Codex.",
  "error.provider.signInExpired": "L'accesso a {provider} è scaduto. Accedi di nuovo per continuare.",
  "error.provider.noMainlandChinaSignIn": "{provider} non ha un accesso per la Cina continentale.",
  "error.provider.cliNewVersionNotStarted": "La nuova versione non si è avviata.",
    "La CLI di {provider} sta lavorando a un turno. Attendi che finisca, poi riconnetti.",
  "error.provider.cliBusySignOut": "La CLI {provider} sta elaborando un turno. Attendi che finisca, poi disconnetti.",
  "error.provider.opencodeAuthRequired":
    'OpenCode non ha un accesso per il provider del modello "{provider}". Scegli un modello con l\'etichetta Gratuito, oppure collega il provider: incolla una chiave OpenCode Go nelle impostazioni di OpenCode, oppure esegui `opencode auth login` in un terminale. Poi riprova.',
  "error.provider.opencodeAuthRequiredUnknown":
    "OpenCode non ha un accesso per il provider di questo modello. Scegli un modello con l'etichetta Gratuito, oppure collega il provider: incolla una chiave OpenCode Go nelle impostazioni di OpenCode, oppure esegui `opencode auth login` in un terminale. Poi riprova.",
  "error.provider.opencodeProviderRefused":
    "Il provider del modello \"{provider}\" ha rifiutato la richiesta. OpenCode ha una chiave per questo provider, quindi la causa può essere la tua rete: alcuni provider bloccano VPN, proxy o alcuni paesi. Disattiva la VPN o usa un'altra rete, poi riprova. Se l'errore continua, la chiave potrebbe essere errata: esegui `opencode auth login` in un terminale e inserisci di nuovo la chiave.",
  "error.provider.opencodeProviderKeyRefused":
    'Il provider del modello "{provider}" ha rifiutato la chiave API che OpenCode ha per lui. Esegui `opencode auth login` in un terminale e inserisci la chiave corretta per questo provider. Poi riprova.',
  "error.provider.opencodeFreeModelRefused":
    "OpenCode ha rifiutato questo modello gratuito. Alcuni modelli gratuiti non sono disponibili in tutti i paesi. Scegli un altro modello con l'etichetta Gratuito, oppure incolla una chiave OpenCode Go nelle impostazioni di OpenCode e scegli un modello OpenCode Go.",
  "error.provider.customEndpointKeyRefused":
    'L\'endpoint "{provider}" ha rifiutato la sua chiave API o le sue intestazioni. Inseriscile di nuovo in Impostazioni server → Provider, poi riprova.',
  "error.provider.customEndpointAccessRefused":
    'L\'endpoint "{provider}" ha rifiutato la richiesta. La sua chiave API o le sue intestazioni potrebbero essere errate, oppure il suo account non può usare questo modello. Controllale in Impostazioni server → Provider o scegli un altro modello. Poi riprova.',
  "error.provider.customEndpointKeyMissing":
    'L\'endpoint "{provider}" ha bisogno di una chiave API. Aggiungi la chiave in Impostazioni server → Provider, poi riprova.',
  "error.provider.customEndpointEffortRefused":
    'L\'endpoint "{provider}" ha rifiutato l\'impegno di ragionamento di questo modello. In Impostazioni server → Provider, modifica "{provider}". In Impegno, lascia solo i livelli che questo modello accetta, oppure seleziona Nessun ragionamento. Poi riprova.',
  "error.provider.customEndpointNotFound":
    "OpenBot non trova {host}, l'indirizzo dell'endpoint \"{provider}\". Controlla il suo URL di base in Impostazioni server → Provider. Se l'indirizzo è corretto, controlla la connessione di rete del computer su cui gira OpenBot. Poi riprova.\n{detail}",
  "error.provider.customEndpointRefused":
    "L'endpoint \"{provider}\" su {host} non ha accettato la connessione, o l'ha chiusa. Verifica che il suo server sia attivo e che nessun firewall o proxy lo blocchi. Poi riprova.\n{detail}",
  "error.provider.customEndpointCertificate":
    'Il computer su cui gira OpenBot non considera attendibile il certificato di sicurezza dell\'endpoint "{provider}" su {host}. In Impostazioni server → Provider, usa un indirizzo con un certificato attendibile, oppure aggiungi il certificato a quel computer. Poi riprova.\n{detail}',
  "error.provider.customEndpointUnreachable":
    'OpenBot non è riuscito a connettersi all\'endpoint "{provider}" su {host}. Controlla il suo URL di base in Impostazioni server → Provider e la connessione di rete del computer su cui gira OpenBot. Poi riprova.\n{detail}',
  "error.provider.opencodeKeyExpired":
    "La tua chiave API di OpenCode è scaduta. Crea una nuova chiave in OpenCode Console, incollala nelle impostazioni di OpenCode, poi riprova.",
  "error.provider.opencodeKeyRefused":
    "OpenCode Go ha rifiutato la tua chiave API salvata. La chiave potrebbe essere scaduta. Crea una nuova chiave in OpenCode Console, incollala nelle impostazioni di OpenCode, poi riprova.",
  "error.provider.opencodeOwnGoKeyRefused":
    "OpenCode non ha usato la chiave che hai salvato in OpenBot. Ha usato un’altra chiave OpenCode Go che OpenCode conserva da sé, e OpenCode Go ha rifiutato quella chiave. Per rimuovere quella chiave, esegui `opencode auth logout opencode-go` in un terminale sul computer che esegue l’agente e scegli la chiave. Poi riprova.",
  "error.provider.opencodeGoRequestRefused":
    "OpenCode Go ha rifiutato la richiesta. Una nuova chiave API non risolve il problema. Il tuo piano OpenCode Go potrebbe non essere attivo, oppure OpenCode Go potrebbe bloccare la tua rete: alcuni servizi bloccano VPN, proxy o alcuni paesi. Verifica che il piano sia attivo in OpenCode Console o disattiva la VPN, poi riprova. Puoi anche scegliere un altro modello.",
    "OpenCode non ha potuto completare questo turno perché il suo servizio locale è andato in errore. Riprova. Se l'errore continua, riconnetti OpenCode in Impostazioni.",
  "error.provider.opencodeStorageFailure":
    "OpenCode non ha potuto salvare questo turno nella propria memoria, quindi il turno si è fermato. Invia di nuovo il messaggio. Se succede spesso, fai lavorare meno agenti OpenCode contemporaneamente e verifica che il disco abbia spazio libero.",
  "error.provider.opencodeEventTooLarge":
    "OpenCode si è fermato perché un agente ha aperto un file troppo grande per lui. Questo ha fermato il lavoro di tutti gli agenti OpenCode nello stesso momento. Invia di nuovo il messaggio. Chiedi ai tuoi agenti di non aprire file più grandi di circa 7 MB.",
  "error.provider.opencodeStillStarting": "OpenCode non ha finito di caricarsi in tempo. OpenBot riproverà.",
  "error.provider.opencodeUnreadableContent":
    "Questo modello non può leggere un file o un'immagine in questa chat. OpenBot ha avviato una nuova sessione OpenCode con la cronologia della chat. Invia di nuovo il messaggio senza il file, oppure scegli un modello che legge i file. Se hai aggiunto questo modello a un provider personalizzato, deseleziona «Immagini» in «Accetta» nelle sue impostazioni.",
  "error.provider.opencodeOutOfMemory":
    "Il server del modello ha esaurito la memoria per questa chat. Avvia una nuova chat, oppure carica il modello con un contesto più corto e inserisci la stessa finestra nelle impostazioni del suo provider in OpenBot.",
  "error.provider.opencodeContextTooSmall":
    "Questa chat non entra nella finestra di contesto del modello. In Ollama o LM Studio, carica il modello con un contesto più lungo e inserisci la stessa finestra nelle impostazioni del suo provider in OpenBot. Oppure scegli un modello più grande.",
  "error.provider.opencodeTokensPerMinuteTooSmall":
    "Il piano del provider del modello accetta solo {limit} token al minuto. Questo messaggio richiede {requested} token, perché contiene anche le istruzioni e gli strumenti dell'agente. Aspettare o scrivere un messaggio più breve non risolve. Scegli un altro modello oppure un piano più grande nell'account del provider.",
  "error.provider.opencodeFreeLimit":
    "I modelli gratuiti di OpenCode hanno raggiunto il limite di utilizzo. Tutti i modelli gratuiti condividono questo limite. Per continuare, incolla una chiave OpenCode Go nelle impostazioni di OpenCode, oppure scegli un modello di un altro provider.",
  "error.provider.opencodeModelUnavailable":
    "Questo modello non è disponibile per te. Scegli un altro modello per questo agente.\n{detail}",
  "error.provider.opencodeIncompleteReply":
    "La risposta del modello si è interrotta o non era valida. Invia di nuovo il messaggio o scegli un altro modello.\n{detail}",
  "error.provider.opencodeOutputLimit":
    "La risposta del modello ha superato il suo limite di output tre volte, quindi il turno si è fermato. Scegli un impegno più basso o un altro modello, poi invia di nuovo il messaggio.",
  "error.provider.opencodeOutputLimitEndpoint":
    "La risposta del modello ha superato il suo limite di output tre volte, quindi il turno si è fermato. In Impostazioni, apri Provider personalizzato, fai clic su Modifica per questo endpoint e imposta un Output massimo più alto per questo modello. Oppure scegli un impegno più basso o un altro modello.",
  "error.provider.opencodeReasoningOverlap":
    "OpenCode non è riuscito a leggere il ragionamento di questo modello con questo impegno. Seleziona un impegno minore o un altro modello, poi invia di nuovo il messaggio.",
  "error.provider.opencodeModelNotServed":
    "Il provider del modello ora non offre questo modello al tuo account. Scegli un altro modello, poi invia di nuovo il messaggio.",
  "error.provider.opencodeSafetyBlocked":
    "Il provider del modello ha bloccato questo messaggio per le sue regole di sicurezza. Invia di nuovo la richiesta con parole diverse. Se blocca anche i tuoi prossimi messaggi, avvia una nuova chat o scegli un altro modello.",
  "error.provider.codexStateBusy":
    "ChatGPT sta ancora preparando la cronologia locale dopo un avvio precedente. Attendi qualche minuto, poi riprova.",
  "error.provider.codexWorkspaceMissing":
    "{provider} non ha accettato lo spazio di lavoro selezionato. Accedi di nuovo e scegli il tuo account personale o un altro spazio di lavoro.",
  "error.provider.codexThreadInUse":
    "Un'altra app Codex ha aperto questa chat, ad esempio l'app desktop di Codex, Codex CLI o un'estensione IDE. Solo un'app alla volta può scrivere in una chat di Codex. Chiudi la chat in quell'app, poi invia di nuovo il messaggio.",
  "error.provider.realtimeLimitZero":
    "Linux ha fermato il provider perché OpenBot ha un limite di CPU in tempo reale pari a 0. Il limite viene dal tuo sistema. Installa e avvia rtkit (`rtkit-daemon`), esegui `systemctl --user restart xdg-desktop-portal`, poi riavvia OpenBot. Riavviare solo xdg-desktop-portal non basta finché manca rtkit.",
  "error.provider.cpuUnsupported":
    "Il processore di questo computer non può eseguire questo provider. Usa un altro provider.",
  "error.provider.largeMemoryPages":
    "Questo provider non può funzionare su questo kernel Linux, perché il kernel usa pagine di memoria più grandi di 4 KiB, come su Raspberry Pi 5 o Asahi Linux. Usa un kernel con pagine da 4 KiB o un altro provider.",
  "error.provider.ipv6Missing":
    "Questo provider ha bisogno di IPv6, e IPv6 è disattivato su questo computer. Attiva IPv6, poi riprova. Su WSL, rimuovi ipv6.disable=1 da .wslconfig ed esegui wsl --shutdown.",
  "error.provider.windowsBlocked":
    "Le impostazioni di sicurezza di Windows, come Smart App Control, hanno impedito l'avvio di questo provider. Usa un altro provider.",
  "error.provider.opencodeDatabaseNewer":
    "OpenCode non è riuscito ad aprire il suo database perché una versione più recente di OpenCode lo ha modificato. Aggiorna OpenCode alla versione 2 o successiva, poi riprova.",
  "error.provider.grokDefaultModelNotAllowed":
    "Grok non si è avviato perché l'impostazione allowed_models nella sua configurazione non include il suo modello predefinito. Aggiungi il modello predefinito ad allowed_models, oppure rimuovi allowed_models, poi riprova.",
  "error.provider.opencodeNoAnswer":
    "Il modello OpenCode ha terminato il turno senza risposta. Riprova o scegli un altro modello.",
  "error.provider.opencodeReasoningWithoutAnswer":
    "Il modello OpenCode ha terminato il turno dopo il ragionamento, senza risposta. Riprova o scegli un altro modello.",
  "error.provider.opencodeToolCallsAsText":
    "Il modello OpenCode ha scritto le sue azioni come testo e non le ha eseguite. Riprova o scegli un altro modello.",
  "error.provider.acpNoAnswer":
    "{provider} ha terminato il turno senza risposta. Invia di nuovo il messaggio o avvia una nuova chat.",
  "error.provider.teammateResultsNoAnswer":
    "{provider} ha ricevuto i risultati dai compagni di squadra, poi ha terminato il turno senza risposta. Chiedi all'agente di continuare.",
  "error.provider.noAnswerAfterSteps":
    "{provider} ha eseguito alcuni passaggi, poi ha chiuso il turno senza risposta. Chiedi all'agente cosa ha fatto prima di inviare di nuovo la stessa richiesta.",
  "error.provider.stepsWithoutAnswer":
    "{provider} ha eseguito alcuni passaggi, ma non ha risposto. Chiedi all'agente cosa ha fatto prima di riprovare.",
  "error.provider.acpRefusedNoReason": "{provider} si è fermato senza risposta. Invia di nuovo il messaggio.",
  "error.provider.channelNoAnswer":
    "{provider} ha terminato il turno senza risposta. Nel canale, fai clic su Continua per eseguire di nuovo l'attività, o su Riassegna per darla a un altro membro.",
  "error.provider.acpProcessStopped": "{provider} si è fermato prima di rispondere. Invia di nuovo il messaggio.",
  "error.provider.lowMemoryStopped":
    "{provider} si è fermato mentre questo server aveva poca memoria. Fai lavorare meno agenti contemporaneamente, poi invia di nuovo il messaggio.",
  "error.provider.lowMemoryStoppedHosted":
    "{provider} si è fermato mentre questo server aveva poca memoria. Fai lavorare meno agenti contemporaneamente, poi invia di nuovo il messaggio. Un piano più grande dà più memoria al server.",
  "error.provider.antigravityOverrideInvalid":
    "Il server di Gemini in OPENBOT_ANTIGRAVITY_PATH non esiste o non è eseguibile. Correggi il percorso o rimuovi la variabile, poi riavvia OpenBot.",
  "error.provider.antigravityModelAtCapacity":
    "Google non ha capacità libera per questo modello Gemini in questo momento. La quota del piano non è la causa. Riprova tra qualche minuto o scegli un altro modello.\n{detail}",
  "error.provider.antigravityQuotaReached":
    "Google segnala che è stato raggiunto un limite di utilizzo di Gemini. Il limite può valere per un solo modello, quindi la pagina di utilizzo del piano può mostrare altro disponibile. Scegli un altro modello Gemini o attendi il ripristino.\n{detail}",
  "error.provider.antigravityQuotaLocked":
    "Google ha bloccato un gruppo di modelli del tuo piano fino al ripristino del limite. Un altro modello Gemini può avere lo stesso limite. Attendi il ripristino o scegli un modello di un altro provider.\n{detail}",
  "error.provider.antigravitySignInRefused":
    "Google non ha accettato l'accesso a Gemini per questa richiesta. Invia di nuovo il messaggio. Se l'errore continua, riconnetti Gemini in Impostazioni.\n{detail}",
  "error.provider.antigravityToolFormatRefused":
    "Gemini non riesce a leggere il formato di input di uno strumento di una delle tue app, quindi questo agente non ha risposto. In Marketplace, App, disattiva un'app alla volta e invia di nuovo il messaggio, oppure scegli un modello di un altro provider.",
  "error.provider.antigravityRequestRejected":
    "Gemini ha rifiutato questa richiesta. Scegli un altro modello, poi invia di nuovo il messaggio. Se non funziona ancora, inizia una nuova chat.\n{detail}",
  "error.provider.antigravityNetwork":
    "Gemini ha perso la connessione con Google. Invia di nuovo il messaggio. ({cause})",
  "error.provider.antigravitySessionRejected":
    "Gemini ha rifiutato questa richiesta senza indicarne la causa. Può dipendere da un elemento della cronologia della chat, come un’immagine aperta dall’agente. OpenBot ha avviato una nuova sessione Gemini con la cronologia della chat. Riprova. Se l’errore continua, scegli un altro modello.",
  "error.provider.antigravityHistoryUnreadable":
    "Gemini non è riuscito a leggere la cronologia salvata di questa chat. OpenBot ha avviato una nuova sessione Gemini con la cronologia della chat. Invia di nuovo il messaggio.",
  "error.provider.acpTurnStuck":
    "{provider} non ha terminato il turno precedente, quindi non ha accettato questo messaggio. OpenBot ha avviato una nuova sessione di {provider} con la cronologia della chat. Invia di nuovo il messaggio.",
  "error.provider.antigravityLicenseRefused":
    "Google indica che il tuo account non ha una licenza per usare questo modello. Scegli un altro modello, poi invia di nuovo il messaggio.\n{detail}",
  "error.provider.antigravityLocationUnsupported":
    "Google non consente a Gemini di funzionare dalla posizione di rete del computer che esegue questo agente. Usa Gemini su un altro computer oppure scegli un altro provider per questo agente.\n{detail}",
  "error.provider.antigravityTurnStopped":
    "Gemini si è fermato a causa di un errore. Invia di nuovo il messaggio. Se si ferma ancora, scegli un altro modello o un altro provider.",
  "error.provider.antigravityConnectionLost":
    "Gemini ha perso la connessione con il suo agente e si è fermato. Invia un messaggio per continuare.",
  "error.provider.grokServiceFailure":
    "Il servizio Grok è occupato o ha un errore. Riprova tra qualche minuto o scegli un altro modello.",
  "error.provider.grokConnectionFailed":
    "Grok non riesce a connettersi al suo servizio. Controlla la connessione a internet, poi invia di nuovo il messaggio.",
  "error.provider.grokRefused":
    "Il modello Grok ha rifiutato questa richiesta. Modifica la richiesta o scegli un altro modello per questo agente, poi riprova.\n{detail}",
  "error.provider.antigravityRemoteWindowsSignIn":
    "Su un host Windows, Gemini apre la pagina di Google sull’host stesso. Connetti Gemini sul computer host.",
  "error.provider.cursorSignInUnusable":
    "Cursor non è riuscito a connettersi al suo server con il tuo accesso. Controlla la connessione a Internet, poi accedi di nuovo a Cursor.",
  "error.provider.copilotAccountRefused":
    "GitHub non consente a questo account di usare la CLI di Copilot. Accedere di nuovo non risolve il problema. Chiedi all’amministratore della tua organizzazione GitHub di attivare il criterio della CLI di Copilot, oppure controlla il tuo piano Copilot.",
  "error.provider.cursorNoModels":
    "Cursor non ha inviato l’elenco dei modelli. Scegli «Connetti» per accedere di nuovo a Cursor. Se questo messaggio resta, controlla che il tuo piano Cursor includa dei modelli.",
  "error.provider.geminiNoModels":
    "Gemini non ha inviato l’elenco dei modelli. Scegli «Connetti» per accedere di nuovo con Google. Se questo messaggio resta, controlla che il tuo account Google possa usare Gemini.",
  "error.provider.kimiArchivePath": "L'archivio di Kimi ha un percorso inatteso.",
  "error.provider.kimiChecksum": "Checksum del runtime di Kimi non corrispondente.",
  "error.provider.kimiLicenseChecksum": "Checksum della licenza di Kimi non corrispondente.",
  "error.provider.kimiMissing": "Kimi non è scaricato. Scaricalo in OpenBot per continuare.",
  "error.provider.kimiOutdated":
    "La CLI di Kimi {version} è troppo vecchia. OpenBot richiede la versione 1.52.0 o successiva.",
  "error.provider.kimiNotStarted": "Impossibile avviare Kimi. Esegui `kimi --version` in un terminale.",
  "error.provider.kimiVersionUnreadable": "Impossibile leggere la versione della CLI di Kimi.",
  "error.provider.kimiSignIn": "Accedi con Kimi Code per usare Kimi.",
  "error.provider.devinSignIn": "Accedi con Devin per usare Devin.",
  "error.provider.copilotSignIn": "Accedi con GitHub o imposta COPILOT_GITHUB_TOKEN per usare GitHub Copilot.",
  "error.provider.mistralSignIn": "Accedi con Mistral o imposta MISTRAL_API_KEY per usare Mistral.",
  "error.provider.hermesMissing": "Hermes Agent non è installato. Installalo e riprova.",
  "error.provider.hermesNotStarted": "Impossibile avviare Hermes Agent. Esegui `hermes --version` in un terminale.",
  "error.provider.hermesVersionUnreadable": "Impossibile leggere la versione di Hermes Agent.",
  "error.provider.hermesSignIn": "Accedi con Nous Portal o esegui `hermes setup` in un terminale per usare Hermes.",
  "error.provider.hermesTurnFailed":
    "Hermes non è riuscito a completare questo turno. Se la risposta indica un motivo, segui le sue indicazioni. Altrimenti un server MCP di questo agente potrebbe non essere disponibile: controllalo in Marketplace, App, poi invia di nuovo il messaggio.",
  "error.provider.hermesProviderFailed":
    "Hermes non è riuscito a completare questo turno perché il provider del modello ha restituito un errore. Segui il messaggio del provider qui sotto, oppure scegli un altro modello per questo agente, poi invia di nuovo il messaggio.\n{detail}",
  "error.provider.hermesRefused":
    "Hermes ha rifiutato questo messaggio prima di iniziare. Invialo di nuovo. Se Hermes rifiuta ogni messaggio, riavvia OpenBot sul computer che esegue questo agente.",
  "error.provider.hermesConnectionLost":
    "Hermes ha perso la connessione durante questo messaggio, quindi non sa se il lavoro è finito. Controlla cosa ha fatto l'agente prima di inviare di nuovo il messaggio.",
  "error.provider.hermesModelSwitchFailed":
    "Hermes non è riuscito a passare a quel modello. Controlla i nomi del modello e del provider nel messaggio, oppure scegli un modello per questo agente nel selettore dei modelli.",
  "error.provider.copilotThinkingRejected":
    "GitHub Copilot non ha potuto usare questo modello: il modello non ha accettato la sua impostazione di ragionamento. Seleziona un altro modello per questo agente, poi invia di nuovo il messaggio.",
  "error.provider.copilotAnswerIncomplete":
    "Il modello si è fermato prima di completare la risposta. Invia di nuovo il messaggio o seleziona un altro modello per questo agente.",
  "error.provider.claudeContextFull":
    "Questa chat è diventata troppo lunga per Claude. OpenBot ha avviato una nuova sessione di Claude Code con la cronologia della chat. Riprova.",
  "error.provider.codexContextFull":
    "Questa chat è diventata troppo lunga per {provider}. OpenBot ha avviato una nuova sessione {provider} con la cronologia recente della chat. Invia di nuovo il messaggio. Se questo avviso ricompare, apri le impostazioni dell'agente e avvia una nuova chat.",
  "error.provider.codexContextRestarted":
    "Questa chat è diventata troppo lunga per {provider}. OpenBot ha avviato una nuova sessione {provider} con la cronologia recente della chat e ha inviato di nuovo il tuo messaggio.",
  "error.provider.claudeApiKeyNoCredit":
    "La chiave API di Anthropic non ha credito API. Un piano Claude non paga le richieste fatte con una chiave API. Aggiungi credito nella Anthropic Console, oppure accedi a Claude nelle Impostazioni e seleziona l'account Claude nel menu dei modelli dell'agente.",
  "error.provider.claudeAccountNoCredit":
    "Il saldo crediti del tuo account Claude è troppo basso. Alcune richieste, come la modalità veloce, usano crediti di utilizzo anche se il tuo piano Claude non è esaurito. Aggiungi crediti nel tuo account Claude, oppure scegli un altro modello nel menu dei modelli dell'agente.",
  "error.provider.claudeExternalApiKeyRefused":
    "Claude Code usa una chiave API di Anthropic non valida al posto del tuo piano Claude. Rimuovi la chiave dalle impostazioni di Claude Code o dalle variabili d'ambiente, poi riavvia OpenBot.",
  "error.provider.claudeCustomEndpointBilling":
    "Claude Code invia le richieste a {host}, non ad Anthropic: le impostazioni di Claude Code o le variabili d'ambiente definiscono questo indirizzo API. {host} ha rifiutato la richiesta per il saldo dell'account, non per il tuo piano Claude. Aggiungi fondi al tuo account {host}, oppure scegli un altro modello nel menu dei modelli dell'agente.\n{detail}",
  "error.provider.claudeServiceBlocked":
    "Il servizio di Claude ha bloccato questa richiesta. Di solito è un breve problema di Claude, non del tuo account. Invia di nuovo il messaggio tra qualche minuto.",
  "error.provider.blankHistoryText":
    "Il modello non ha accettato questa chat, perché la sua cronologia salvata contiene un messaggio vuoto. OpenBot ha avviato una nuova sessione di {provider} con la cronologia della chat. Riprova.",
  "error.provider.codexHistoryItemMissing":
    "Codex non ha potuto continuare questa chat, perché manca un elemento nella sua cronologia salvata. OpenBot ha avviato una nuova sessione di Codex con la cronologia della chat. Riprova.",
  "error.provider.codexRequestRefused":
    "{provider} ha rifiutato la richiesta di questa chat senza indicarne la causa. Può succedere in una chat lunga con molte immagini. OpenBot ha avviato una nuova sessione {provider} con la cronologia della chat. Riprova.",
  "error.provider.codexSafetyBlocked":
    "{provider} ha bloccato questo messaggio per le sue regole di sicurezza: {reason} L'agente non vede più questo messaggio, quindi non blocca i tuoi prossimi messaggi. Invia di nuovo la richiesta con parole diverse.",
  "error.provider.codexSafetyBlockedKept":
    "{provider} ha bloccato questo messaggio per le sue regole di sicurezza: {reason} Se {provider} blocca anche i tuoi prossimi messaggi, avvia una nuova chat.",
  "error.provider.claudeSafetyBlocked":
    "{provider} ha bloccato questo messaggio per le sue regole di sicurezza. L'agente non vede più questo messaggio, quindi non blocca i tuoi prossimi messaggi. Invia di nuovo la richiesta con parole diverse.",
  "error.provider.claudeSafetyBlockedKept":
    "{provider} ha bloccato questo messaggio per le sue regole di sicurezza. Se {provider} blocca anche i tuoi prossimi messaggi, avvia una nuova chat.",
  "error.provider.codexAudioRefused":
    "Questo modello non può ascoltare l'audio, quindi non ha accettato il suono di questa chat. OpenBot ha avviato una nuova sessione Codex con la cronologia della chat. Per continuare, invia di nuovo la richiesta e chiedi all'agente di lavorare senza il suono. Per controllare il suono, scegli nel menu dei modelli dell'agente un modello che può ascoltare l'audio.",
  "error.provider.codexAccountSettingsUnreadable":
    "Codex non è riuscito a caricare le impostazioni del tuo account ChatGPT, quindi l’agente si è fermato. Riprova. Se si ferma di nuovo, seleziona Riconnetti per ChatGPT in Impostazioni server → Provider.",
  "error.provider.imageTooSmall":
    "Il modello non ha accettato un'immagine in questa chat perché l'immagine è troppo piccola. OpenBot ha avviato una nuova sessione {provider} con la cronologia della chat. Riprova.",
  "error.provider.imageTooLarge":
    "Il modello non ha accettato un'immagine in questa chat perché l'immagine è troppo grande. OpenBot ha avviato una nuova sessione {provider} con la cronologia della chat. Riprova.",
  "error.provider.imageCountLimit":
    "Il modello non ha accettato questa chat perché contiene troppe immagini. OpenBot ha avviato una nuova sessione {provider} con la cronologia della chat. Riprova.",
  "error.provider.imageCountLimitRepeated":
    "Il modello di nuovo non ha accettato questa chat: contiene troppe immagini. Un'attività apre più immagini di quante questo modello ne accetti, e una nuova sessione non aiuta. Scegli Nuova chat e chiedi all'agente di aprire meno immagini per passaggio, oppure un modello che accetta più immagini.",
  "error.provider.imageUnreadable":
    "Il modello non è riuscito a leggere un'immagine in questa chat. OpenBot ha avviato una nuova sessione {provider} con la cronologia della chat. Riprova. Se hai inviato un'immagine, inviane un'altra.",
  "error.provider.requestTooLarge":
    "Questa chat è diventata troppo grande da inviare al modello. Spesso la causa sono le immagini nella chat. OpenBot ha avviato una nuova sessione {provider} con la cronologia della chat. Riprova.",
  "error.provider.opencodeSessionRejected":
    "OpenCode ha rifiutato la richiesta senza indicarne la causa. Può succedere in una chat lunga o dopo un cambio di modello. OpenBot ha avviato una nuova sessione OpenCode con la cronologia della chat. Riprova. Se l’errore continua, scegli un altro modello o un impegno minore.",
  "error.provider.opencodeInputRefused":
    "Il modello ha rifiutato il contenuto di questa chat senza indicarne la causa. Può dipendere da un file nella chat, come un PDF o un’immagine. OpenBot ha avviato una nuova sessione OpenCode con la cronologia della chat. Invia di nuovo il messaggio senza il file, oppure scegli un altro modello.",
  "error.provider.opencodeCompactionFailed":
    "Il modello non è riuscito a riassumere questa chat lunga per liberare spazio nella finestra di contesto. OpenBot ha avviato una nuova sessione OpenCode con la cronologia della chat. Riprova. Se l’errore continua, scegli un modello più potente.",
  "error.provider.museMcpStartupFault":
    "Muse non è riuscito ad avviare un server MCP e ha bloccato MCP in questa sessione. OpenBot ha avviato una nuova sessione Muse con la cronologia della chat. Riprova. Se l’errore continua, disattiva Controllo del computer o il server MCP non riuscito per questo agente.",
  "error.provider.claudeSessionMissing":
    "Claude Code non ha trovato la sessione salvata di questa chat. OpenBot ha avviato una nuova sessione di Claude Code con la cronologia della chat. Riprova.",
  "error.provider.claudeMcpHistoryRefused":
    "Il modello non è riuscito a leggere una chiamata a uno strumento precedente in questa chat. OpenBot ha avviato una nuova sessione di Claude Code con la cronologia della chat. Riprova. Se l'errore continua, seleziona un altro modello.",
  "error.provider.opencodeSessionMissing":
    "OpenCode non ha trovato la sessione salvata di questa chat. OpenBot ha avviato una nuova sessione di OpenCode con la cronologia della chat. Riprova.",
  "error.provider.sessionTurnLimit":
    "Il servizio del modello consente solo un numero fisso di turni per sessione, e questa chat lo ha raggiunto. OpenBot ha avviato una nuova sessione di {provider} con la cronologia della chat. Riprova.",
  "error.provider.acpSignInNoStart":
    "Il provider non si è avviato, quindi l’accesso non è potuto iniziare. Riprova o riavvia OpenBot.",
  "error.provider.geminiNoBrowserUseCode":
    "Questo computer non ha un browser per l’accesso a Google. Scegli «Accedi con un codice», apri il link su qualsiasi dispositivo, poi incolla il codice.",
    "Gemini non è riuscito ad aprire la pagina di accesso. Installa un browser e xdg-utils, poi connettiti da una sessione desktop su questo host. Un server senza desktop non può completare questo accesso.",
  "error.provider.geminiBrowserOpenFailed":
    "Gemini non è riuscito ad aprire la pagina di accesso nel browser. Controlla il browser predefinito, poi connettiti di nuovo.",
  "error.provider.acpSignInNetwork":
    "L'accesso non è riuscito a raggiungere il server del provider. Controlla la connessione di rete e le impostazioni DNS del computer che esegue OpenBot, poi riprova.",
  "error.provider.acpSignOutFailed": "La disconnessione non è stata completata.",
  "error.provider.acpSignOutFailedReason": "La disconnessione non è stata completata: {reason}",
  "error.provider.acpSignInMethodMissing":
    "Questo provider non offre questo metodo di accesso su questo computer. Aggiorna il provider, poi riprova.",
  "error.provider.httpsSignInLinkOnly": "Solo i link di accesso HTTPS possono aprirsi nel browser.",
  "error.provider.geminiKeyRefused":
    "Gemini ha rifiutato la chiave API salvata. Sostituisci o rimuovi la chiave nelle Impostazioni, poi connettiti di nuovo.",
  "error.provider.geminiKeyRateLimited":
    "Gemini ha rifiutato la richiesta perché la chiave API di Gemini salvata ha raggiunto un limite di richieste o la sua quota. La chiave viene usata al posto del tuo piano Google. Attendi qualche minuto o scegli un altro modello, poi riprova. Per usare il tuo piano Google, rimuovi la chiave nelle Impostazioni.\n{detail}",
  "error.provider.geminiKeyQuotaZero":
    "La chiave API di Gemini salvata non ha quota per questo modello. La chiave viene usata al posto del tuo piano Google. Scegli un altro modello, oppure rimuovi la chiave nelle Impostazioni per usare il tuo piano Google.\n{detail}",
  "error.provider.geminiAccountSettingsUnreadable":
    "Gemini non riesce ad aprire il file delle impostazioni di questo account, quindi non può accedere. Rimuovi questo account e aggiungilo di nuovo.",
  "error.provider.geminiSettingsUnreadable":
    "Gemini non riesce ad aprire il suo file delle impostazioni su questo computer, quindi non può accedere. Chiudi le altre app che usano Gemini, poi chiudi e riapri OpenBot.",
    "Google deve verificare il tuo account prima che Gemini possa rispondere. Verifica il tuo account Google in un browser, poi invia di nuovo il messaggio.",
  "error.provider.keyProviderRefused":
    "{provider} ha rifiutato la chiave API salvata. Sostituisci o rimuovi la chiave nelle Impostazioni, poi riprova.",
  "error.provider.keyProviderNoBalance":
    "L’account {provider} della chiave API salvata non ha credito. Aggiungi credito all’account, poi riprova.",
  "error.provider.keyProviderLowCredit":
    "L’account {provider} della chiave API salvata non ha credito sufficiente per una risposta di questo modello. Aggiungi credito all’account o scegli un altro modello, poi riprova.",
  "error.provider.modelServiceRefused":
    "Il servizio del modello ha rifiutato la richiesta. Scegli un altro modello o controlla il tuo accesso a questo modello presso il servizio.",
  "error.provider.modelServiceRefusedReason":
    "Il servizio del modello ha rifiutato la richiesta: {reason}. Scegli un altro modello o controlla il tuo accesso a questo modello presso il servizio.",
  "error.provider.customAgentUsagePromptInvalid":
    "Un comando di utilizzo deve essere una sola riga di massimo 256 caratteri.",
  "error.provider.customAgentWorkspaceOnly": "{reason}. «Solo workspace» lo blocca. Prova «Accesso completo».",
  "error.provider.customAgentModelsNotListed": "{agent} non ha elencato i suoi modelli. {reason}",
  "error.provider.accountsUnsupported": "{provider} può avere un solo account.",
  "error.provider.accountPoolUnsupported":
    "{provider} non può distribuire gli agenti tra più account. Scegli l’account di ogni agente.",
  "error.provider.accountNeedsConnection": "Connetti {provider} prima di aggiungere un altro account.",
  "error.provider.usageResetUnsupported": "{provider} non può azzerare i limiti di utilizzo.",
  "error.provider.signOutUnsupported": "OpenBot non può disconnettere l'accesso a {provider}.",
  "error.provider.usageResetNotConnected": "Accedi di nuovo a questo account {provider} prima di azzerarne l'utilizzo.",
  "error.provider.accountLimit": "{provider} può avere al massimo {limit} account.",
  "error.provider.accountNotFound": "Questo account {provider} non è su questo computer. Aggiorna e riprova.",
  "error.provider.accountAlreadyAdded": "Questo account {provider} è già connesso.",
  "error.provider.accountDefault": "Il primo account {provider} non può essere rimosso.",
  "error.provider.accountUsesKey":
    "Questo account {provider} usa la chiave API salvata e non ha un accesso. Cambia la chiave in Impostazioni server → Provider.",
  "error.provider.accountNeedsKey":
    "Un nuovo account {provider} ha bisogno di una chiave API. Aggiorna OpenBot su questo dispositivo, poi aggiungi di nuovo l'account.",
  "error.provider.accountKeyRefused":
    "{provider} non ha accettato questa chiave API. Controlla la chiave, poi riprova.",
  "error.provider.accountKeyUnreachable":
    "OpenBot non è riuscito a raggiungere {provider} per controllare la chiave API. Controlla la connessione a internet, poi riprova.",
  "error.provider.accountKeySignedOut":
    "{provider} non accetta più la chiave API di questo account. Dai all'account una nuova chiave.",
  "error.provider.accountInUse": "Un agente che usa questo account è al lavoro. Riprova quando l'agente si ferma.",
  "error.provider.accountsReadOnly":
    "Gli account salvati dei provider non sono leggibili. Aggiorna OpenBot prima di modificarli.",
  "error.provider.accountSignedOut": "Hai effettuato l'uscita da questo account {provider}. Accedi di nuovo.",
  "error.provider.sessionSettingsTimedOut": "La sessione dell'agente non ha risposto in tempo. Riprova.",
  "error.provider.nativeNotStarted":
    "OpenBot ha trovato il {provider} che hai installato, ma non si è avviato. Aggiorna o reinstalla {provider}, poi riprova.",
  "error.provider.nativeManagedNotStarted":
    "{provider} non si è avviato sul computer che esegue questo server. Riavvia OpenBot su quel computer. Se ancora non si avvia, scegli Aiuto > Segnala un problema.",
  "error.provider.acpSessionBusy": "{provider} sta ancora finendo un turno interrotto. Riprova tra un attimo.",
  "error.provider.acpSettingsConflict":
    "{provider} ha modificato questa chat mentre OpenBot applicava le sue impostazioni. Riprova.",
  "error.provider.acpSessionStale":
    "{provider} non è riuscito a caricare la versione più recente di questa chat. Invia di nuovo il messaggio.",
  "error.provider.acpModelNotOffered":
    "{provider} non offre {model} al momento. Scegli un altro modello per questo agente, poi riprova.",
  "error.provider.piStopped": "Pi non è in esecuzione. Connetti Pi e riprova.",
  "error.provider.piStartTimeout":
    "{provider} ha impiegato troppo tempo ad avviarsi. Riavvia {provider} per riprovare.",
  "error.provider.piExtensionFailed":
    "Pi si è fermato perché non è riuscito a caricare un'estensione. Rimuovi o aggiorna questa estensione, poi riprova. {detail}",
  "error.provider.piThreadStopped":
    "Pi si è fermato in modo imprevisto prima di finire questo turno. Invia un messaggio per continuare.",
  "error.provider.museModelUnavailable":
    "Muse non può usare questo modello. Muse potrebbe non essere disponibile nel paese in cui viene eseguito questo agente, oppure questo account non ha accesso al modello. Scegli un altro modello, poi riprova.\n{detail}",
  "error.provider.museSavedKeyFailed":
    "Muse non ha potuto completare questa richiesta. Muse usa la chiave API Meta salvata, non il tuo accesso. Sostituisci la chiave, o rimuovila nelle Impostazioni per usare il tuo accesso.\n{detail}",
    "L'autenticazione di Muse non è verificata. Connettiti sul computer host, oppure imposta una chiave API di Meta.",
  "error.provider.inceptionSignIn": "Per continuare, aggiungi una chiave API di Inception.",
  "error.provider.deepseekSignIn": "Aggiungi una chiave API di DeepSeek per continuare.",
  "error.provider.openrouterSignIn": "Aggiungi una chiave API di OpenRouter per continuare.",
  "error.provider.hermesInstallFailed":
    "Hermes Agent non è stato installato. Riprova o usa la guida all'installazione.",
  "error.provider.hermesNeedsGitCurl": "Hermes Agent richiede git e curl. Installali, poi riprova.",
