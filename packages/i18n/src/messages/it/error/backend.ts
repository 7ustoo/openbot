  "error.backend.databaseIntegrity": "Il database di OpenBot non ha superato il controllo di integrità.",
  "error.backend.creditsHoldAdminOnly":
    "Solo un proprietario o un amministratore di questo server può consentire agli agenti di usare i crediti.",
  "error.backend.creditsHoldShort": "Non ci sono ancora abbastanza crediti.",
  "error.backend.creditsHoldAgentsOff":
    "Gli agenti di questo server non possono usare i crediti. Chiedi a un proprietario o a un amministratore del server di attivarlo.",
  "error.backend.webhookSenderSecretInvalid":
    "Incolla il segreto di firma completo del mittente. Ha da 16 a 1024 caratteri e nessuno spazio.",
  "error.backend.browserViewRemoteOnly": "La vista in diretta del browser è disponibile solo per un host remoto.",
  "error.backend.browserViewUnsupported": "Questo host remoto non supporta la vista in diretta del browser.",
  "error.backend.browserViewEnded": "La vista in diretta di questa pagina è terminata.",
  "error.backend.browserViewFailed": "La vista in diretta di questa pagina non è riuscita.",
  "error.backend.browserUserControlBusy":
    "Questa scheda del browser attende un segreto. Rispondi prima alla richiesta del segreto.",
  "error.backend.browserTeachBusy": "Un’altra persona controlla questa scheda del browser. Riprova quando ha finito.",
  "error.backend.browserTeachUnavailable": "Questa scheda del browser non ha un agente che può imparare un’attività.",
  "error.backend.browserTeachUnsupported": "Questo host remoto non supporta la registrazione di un’attività.",
  "error.backend.browserUserControlUnsupported":
    "Questo host remoto non supporta il controllo di una scheda del browser.",
  "error.backend.browserSignInUnsupported": "Questo host remoto non può ricevere un accesso da questo computer.",
  "error.backend.browserSignInOpenFailed": "OpenBot non è riuscito ad aprire la finestra di accesso.",
  "error.backend.browserSignInLoadFailed":
    "OpenBot non è riuscito a caricare la pagina nella finestra di accesso. Controlla la connessione a internet, poi apri di nuovo la finestra di accesso.",
  "error.backend.browserSignInReadFailed": "OpenBot non è riuscito a leggere l’accesso dalla finestra.",
  "error.backend.browserSignInSitePrompt":
    "Questo sito chiede il proprio nome utente e la propria password. OpenBot non può inviare questo tipo di accesso da questo computer.",
  "error.backend.browserStopUnsupported": "Questo host remoto non può interrompere il caricamento di una pagina.",
  "error.backend.browserLocationFailed": "Impossibile impostare la posizione per la pagina.",
  "error.backend.browserPermissionsUnsupported": "Questo host remoto non può rispondere alle richieste di posizione.",
  "error.backend.browserLocationRequired": "Invia la posizione del dispositivo per consentire la richiesta.",
  "error.backend.browserHttpSignInInactive": "Questo sito non chiede più l’accesso. Ricarica la pagina per riprovare.",
  "error.backend.browserHttpSignInUnsupported": "Questo host remoto non può ricevere un accesso a un sito.",
  "error.backend.browserElementNotesUnavailable":
    "Le note sugli elementi della pagina non sono disponibili su questa scheda o questo host.",
  "error.backend.contextCompactionIneffective":
    "La compattazione non riduce questa chat: dopo due compattazioni usa ancora il {percent}% della finestra di contesto del modello, quindi OpenBot smette di compattarla. Strumenti e istruzioni usano la maggior parte della finestra. Disattiva i server MCP o l'uso del computer che questo agente non usa, oppure scegli un modello con una finestra più grande. Poi avvia una nuova chat.",
  "error.backend.contextCompactionStopped":
    "Due compattazioni di fila di questa chat non sono riuscite, quindi OpenBot smette di compattarla automaticamente. Ogni tentativo invia l'intera chat al modello e consuma il limite del tuo piano. Seleziona «Compatta ora» per riprovare, oppure avvia una nuova chat.",
  "error.backend.contextCompactionRetrying":
    "Il provider non è riuscito a compattare questa chat e riprova. I nuovi messaggi di questa chat attendono la fine della compattazione. Se non termina presto, OpenBot la interrompe e invia i tuoi messaggi.",
  "error.backend.contextCompactionFailed":
    "La compattazione di questa chat non è riuscita. La chat non è cambiata. I messaggi in attesa vanno ora all’agente.",
  "error.backend.contextCompactionTimedOut":
    "La compattazione di questa chat ha richiesto troppo tempo, quindi OpenBot l’ha interrotta. La chat non è cambiata. I messaggi in attesa vanno ora all’agente.",
  "error.backend.providerModelAtCapacity":
    "Il modello è al limite della capacità. Il provider riproverà tra qualche minuto. Per continuare ora, interrompi il turno e scegli un altro modello.",
  "error.backend.providerRetrying":
    "Il provider non è riuscito a completare questa richiesta {attempts} volte e riprova. Se l'agente non continua, interrompi il turno.",
  "error.backend.providerRetryingLargeContext":
    "Il provider non è riuscito a completare questa richiesta {attempts} volte e riprova. Questa chat usa il {percent}% della finestra di contesto del modello. Se l'agente non continua, interrompi il turno: OpenBot compatterà la chat prima del prossimo messaggio.",
  "error.backend.channelInstructionsTooLong":
    "Riduci le istruzioni a 2.000 caratteri. Le istruzioni più lunghe non vengono salvate.",
  "error.backend.channelWaitBeforeNewConversation":
    "Attendi che il lavoro in questo canale finisca, poi avvia una nuova conversazione.",
  "error.backend.channelWaitBeforeCompact": "Attendi che il lavoro in questo canale finisca, poi compattalo.",
  "error.backend.channelWaitBeforeDeleteHistory":
    "Attendi che il lavoro in questo canale finisca, poi elimina la sua cronologia.",
  "error.backend.channelCompactUnavailable":
    "Nessun membro di questo canale può compattare il contesto ora. Un membro deve prima rispondere nel canale e il suo provider deve supportare la compattazione.",
  "error.backend.channelCompactNoSession":
    "I membri di questo canale non hanno ancora una conversazione da compattare. Compattalo dopo che un membro ha risposto nel canale.",
  "error.backend.channelCompactNotSupported":
    "Nessun membro di questo canale può compattare su richiesta. I membri che lo supportano compattano il contesto automaticamente quando è quasi pieno.",
  "error.backend.channelCompactProviderUnavailable":
    "Il provider dei membri del canale non funziona ora. Aggiorna i provider, poi compatta di nuovo il canale.",
  "error.backend.channelArchiveRunning": "Interrompi il lavoro in corso in questo canale, poi eliminalo.",
  "error.backend.channelTaskNotStopped": "Si può annullare solo un'attività interrotta o non riuscita.",
  "error.backend.channelTaskStopped": "Interrotta. Continua o riassegna questa attività.",
  "error.backend.channelSteerUnconfirmed":
    "L’agente non ha confermato di aver ricevuto il tuo nuovo messaggio. Controlla la sua ultima risposta, poi continua o riassegna questa attività.",
  "error.backend.channelRoutingUnreadable":
    "Il responsabile non ha potuto instradare questo messaggio. Riassegnalo a un membro.",
  "error.backend.channelRoutingFailed": "L'instradamento non è riuscito. Scegli un membro o riprova.",
  "error.backend.channelLeadTimedOut":
    "Il responsabile del canale non ha risposto in tempo. Scegli un membro o riprova.",
  "error.backend.channelLeadFailed":
    "Il responsabile del canale non è riuscito a instradare questo messaggio. Scegli un membro o riprova.",
  "error.backend.channelLeadBusy":
    "Il modello del responsabile è occupato. Riprova tra qualche minuto o scegli un membro.",
  "error.backend.channelLeadOffline":
    "Il modello del responsabile ha perso la connessione. Riprova o scegli un membro.",
  "error.backend.channelLeadSignIn":
    "L'accesso al provider del responsabile è scaduto. Accedi di nuovo o scegli un membro.",
  "error.backend.channelLeadModelGone":
    "Il modello del responsabile non è disponibile. Scegli un altro modello per il responsabile o un membro.",
  "error.backend.channelLeadRefused":
    "Il modello del responsabile ha rifiutato questa richiesta. Scegli un membro o un altro modello per il responsabile.",
  "error.backend.channelLeadNotPermitted":
    "Il provider del responsabile ha negato l'accesso a questo account. Controlla l'account o scegli un membro.",
  "error.backend.channelLeadBilling":
    "L'account del responsabile non ha credito, o il suo piano non include questo modello. Controlla il piano o scegli un membro.",
  "error.backend.channelLeadUsageLimit":
    "Il modello del responsabile ha raggiunto il limite di utilizzo. Scegli un membro o un altro modello per il responsabile.",
  "error.backend.channelLeadBlocked":
    "Il provider del responsabile ha bloccato questa richiesta. Modifica la richiesta o scegli un membro.",
  "error.backend.channelLeadNoAnswer":
    "Il modello del responsabile non ha dato una risposta. Riprova o scegli un membro.",
  "error.backend.channelLeadProviderError":
    "Il provider del responsabile ha avuto un errore. Riprova tra qualche minuto o scegli un membro.",
  "error.backend.channelLeadStopped":
    "Il modello del responsabile si è fermato prima di rispondere. Riprova o scegli un membro.",
  "error.backend.channelAssigneeRemoved": "Il membro assegnato è stato rimosso.",
  "error.backend.channelAssigneeReassign": "Il membro assegnato non è disponibile. Riassegna questa attività.",
  "error.backend.routineCheckScriptInvalid":
    "Lo script di controllo deve essere il nome di un file nella cartella degli script dell'agente.",
  "error.backend.routineRunGone": "Questa esecuzione della routine non esiste più.",
  "error.backend.routineRunFailedNoReason":
    "L’esecuzione si è fermata con un errore, ma senza un motivo. Apri l’esecuzione per vedere cosa ha fatto l’agente.",
  "error.backend.turnNotStarted": "Il provider non ha avviato questo turno.",
  "error.backend.turnStartUnconfirmed":
    "{provider} non ha confermato in tempo di aver avviato questo messaggio. OpenBot non lo invia di nuovo, così il lavoro non viene eseguito due volte. OpenBot attende fino a 5 minuti che l’agente inizi.",
  "error.backend.turnStartAbandoned":
    "L’agente non ha avviato questo messaggio entro 5 minuti. Invia di nuovo il messaggio.",
  "error.backend.routineResultConnectionOff":
    "Questa connessione di messaggistica è disattivata o rimossa. Scegli un altro luogo.",
  "error.backend.routineResultNoDelivery": "Questa esecuzione non ha una risposta da inviare di nuovo.",
  "error.backend.attachmentDraftGone": "Un file allegato non è più disponibile. Rimuovilo e allegalo di nuovo.",
    "Lo stato della casella è danneggiato o proviene da una versione più recente di OpenBot; non viene sovrascritto.",
  "error.backend.recipientHidden": "Questo agente è nascosto. Ripristinalo per inviare messaggi.",
  "error.backend.agentIdUnknown": "Nessun agente ha l'ID {id}. Ottieni gli ID con openbot.list_agents, poi riprova.",
  "error.backend.agentIdNear":
    "Nessun agente ha l'ID {id}. L'agente {name} ha l'ID {nearId}, quasi uguale. Se intendi quell'agente, riprova con il suo ID.",
  "error.backend.generatedVideoTooLarge": "Il video generato supera il limite di 100 MB.",
  "error.backend.videoGenerationFailed": "La generazione del video non è riuscita.",
  "error.backend.videoGenerationNoVideo": "La generazione del video non ha restituito alcun video.",
  "error.backend.videoGenerationInterrupted": "La generazione del video è stata interrotta.",
  "error.backend.grokVideoNoQuota": "Il tuo account Grok non può creare video. Genera il video con i crediti.",
  "error.backend.routineOncePassed":
    "L'ora di questa routine singola è già passata. Scegli una data o un'ora successiva.",
  "error.backend.interruptSharedWork":
    "Il turno di questo agente lavora sul tuo messaggio e anche su un messaggio dell'utente o di un altro agente. Solo l'utente può fermarlo, con Ferma l'agente nella chat di quell'agente.",
  "error.backend.agentWaitLimit":
    "Questo agente ha già {count} attese aperte. Chiudi un'attesa con openbot.close_wait prima di aprirne un'altra.",
  "error.backend.agentWaitGone": "Questa attesa non è aperta. L'agente l'ha chiusa, oppure qualcuno l'ha annullata.",
  "error.backend.agentWaitNoRequest":
    "Un'attesa ha bisogno di un messaggio per continuare. Questo turno non ha messaggi.",
  "error.backend.agentWaitOwnChatOnly":
    "Apri un'attesa nella tua chat o in un thread laterale. Una conversazione di canale o di messaggistica non può attendere.",
  "error.backend.agentWaitNoteRequired": "Scrivi una breve nota che spieghi a cosa serve l'attesa.",
  "error.backend.agentWaitRoutineGone": "Questo agente non ha una routine con questo id.",
  "error.backend.agentWaitNoRoutine":
    "Solo un'esecuzione di una delle tue routine risveglia un'attesa, e non hai routine. Creane una con openbot.create_routine, poi apri l'attesa.",
  "error.backend.markUnreadRemoteUnsupported":
    "Segnare un messaggio come non letto è disponibile solo per gli agenti su questo computer.",
  "error.backend.messageDeleteUnsupported": "Questo server non supporta l’eliminazione dei messaggi.",
  "error.backend.messageDeleteNotFound": "Questo messaggio non è nella chat.",
  "error.backend.messageDeleteBusy":
    "Questo messaggio fa parte di un turno in corso. Eliminalo quando il turno finisce.",
  "error.backend.messageDeleteForbidden": "Puoi eliminare solo i messaggi che hai inviato.",
  "error.backend.messagePinNotFound": "Questo messaggio non è nella chat.",
  "error.backend.messagePinLimit": "Questa chat ha 50 messaggi fissati. Rimuovine uno prima di fissarne un altro.",
  "error.backend.mcpServerInvalid": "OpenBot non può salvare questa configurazione del server MCP.",
  "error.backend.mcpHeaderNameInvalid":
    "I nomi delle intestazioni non possono contenere spazi o simboli come : ( ) /. Usa un nome come Authorization e inserisci la chiave o il token in Valore.",
  "error.backend.mcpSignInGrantRefused":
    "Il server non ha accettato l'accesso. Accedi di nuovo. Se il problema continua, verifica che il tuo account sia sullo stesso sito o nella stessa regione di questa app.",
  "error.backend.mcpSignInAccountRefused":
    "Il server ha rifiutato l'account con cui hai effettuato l'accesso. Verifica che questo account possa usare il servizio. Per usare un altro account, esci e poi accedi di nuovo.",
  "error.backend.mcpSignInClientRefused":
    "Il server di accesso non ha accettato OpenBot al completamento dell'accesso. Accedi di nuovo: OpenBot si registra di nuovo sul server.",
  "error.backend.googleSignInNeedsAccount":
    "Accedi prima al tuo account OpenBot. OpenBot ne ha bisogno per completare un accesso a Google.",
  "error.backend.googleSignInUnavailable": "OpenBot non è riuscito a completare l'accesso a Google. Riprova più tardi.",
  "error.backend.googleMcpDailyLimit":
    "{service} ha raggiunto il limite giornaliero di OpenBot per questo account Google. Funzionerà di nuovo domani.",
  "error.backend.googleMcpLimited": "Google ha limitato l'uso di {service} per ora. Riprova più tardi.",
  "error.backend.googleAppsLimitReached":
    "{service} si è fermato: questo server ha usato il suo limite mensile di crediti per le app Google. Un proprietario o un amministratore può cambiare il limite in Impostazioni server > App Google.",
  "error.backend.googleAppsNoCredits":
    "{service} si è fermato: questo server non ha crediti sufficienti per altre chiamate alle app Google. Un proprietario o un amministratore può acquistare crediti in Impostazioni server > App Google.",
  "error.backend.googleAppsCreditsUnavailable":
    "OpenBot non riesce a ottenere crediti per le chiamate a {service} ora. Riprova più tardi.",
  "error.backend.googleAppsMonthlyLimit":
    "Questo server non ha più chiamate pagate alle app Google questo mese. Aggiungi crediti, poi riprova.",
  "error.backend.mcpSignInAppRefused":
    "Il server di accesso non ha accettato l'app di accesso di questo server. Controlla l'ID client e il secret del client dell'app di accesso, poi accedi di nuovo.",
  "error.backend.mcpSignInAppSecretMissing":
    "Il server di accesso richiede un secret del client. Inserisci il secret del client nell'app di accesso di questo server, poi accedi di nuovo.",
  "error.backend.mcpProviderLimit":
    "Questo agente può usare solo un numero limitato di server MCP. Per usare questo server, disattiva un server MCP che non serve all’agente.",
  "error.backend.mcpRegistrationUnavailable":
    "Il server di accesso non può registrare OpenBot come app. La causa non è il tuo account. Per connetterti, salva questo server in Marketplace, App, poi aggiungi un’app di accesso.",
  "error.backend.mcpSignInAppNeeded":
    "Il server di accesso non può registrare OpenBot come app. La causa non è il tuo account. Per connetterti, apri questo server in Marketplace, App, fai clic su Prova la connessione, poi aggiungi un’app di accesso.",
  "error.backend.mcpSignInOtherAddress":
    "Questo server accetta l’accesso solo su {url}. Cambia l’URL con questo indirizzo, poi accedi di nuovo.",
  "error.backend.mcpSignInRefused": "La pagina di accesso ha rifiutato l'accesso. Accedi di nuovo.",
  "error.backend.mcpSignInAnswerUnreadable":
    "Il server di accesso ha inviato una risposta che OpenBot non può leggere. Se il servizio ti fornisce una chiave API o un token, aggiungilo nelle impostazioni di questo server, poi verifica di nuovo la connessione.",
  "error.backend.mcpServerExitedWithOutput": "Il server si è fermato prima di rispondere. Ha scritto: {detail}",
  "error.backend.mcpServerDownloadFailed":
    "Il server non si è avviato perché il download non è riuscito. Controlla la connessione a internet, poi riprova.",
  "error.backend.mcpServerFailedToStart": "Il server non si è avviato: {reason}",
  "error.backend.mcpServerProgramMissing":
    "OpenBot non è riuscito ad avviare il server MCP {name}, perché il suo programma non è installato sul computer che esegue OpenBot. Installa l’app che fornisce {name} su quel computer, oppure disattiva {name} in Marketplace, App.",
  "error.backend.mcpServerToolSchemaUnsupported":
    "{provider} non può usare il server MCP {name}, perché il suo strumento {tool} ha un formato di input che {provider} non supporta. Gli agenti {provider} funzionano senza {name}. Gli agenti con altri provider possono ancora usarlo.",
  "error.backend.mcpServerToolCheckPending":
    "Gli agenti {provider} non usano il server MCP {name} in questa chat, perché {name} non ha inviato in tempo l’elenco dei suoi strumenti. Una chat successiva può usare {name} quando OpenBot ha controllato i suoi strumenti.",
  "error.backend.mcpServerStartAbandoned":
    "{provider} ha smesso di attendere prima che il server si avviasse, quindi i suoi agenti non ricevono gli strumenti di questo server.",
  "error.backend.mcpServerStoppedDuringCall": "Il server MCP si è fermato prima di rispondere a questa chiamata.",
  "error.backend.mcpToolSchemaRefused":
    "Il suo strumento {tool} ha un formato di input che questo provider non riesce a leggere. Gli agenti con altri provider ricevono ancora il server.",
  "error.backend.mcpServerSignInForProvider":
    "{provider} non è riuscito a usare il server MCP {name} perché il server chiede l’accesso. Apri {name} in Marketplace, App, e scegli Accedi.",
  "error.backend.mcpServerKeyForProvider":
    "{provider} non è riuscito a usare il server MCP {name} perché il server chiede una chiave. Apri {name} in Marketplace, App, scegli Modifica e inserisci la chiave corretta in Header.",
  "error.backend.mcpServerFailedForProvider":
    "{provider} non è riuscito ad avviare il server MCP {name}. Apri {name} in Marketplace, App, e scegli Prova la connessione per vedere la causa.",
  "error.backend.mcpServerFailedInProvider":
    "{provider} non è riuscito ad avviare il server MCP {name}. I suoi strumenti non sono disponibili per {provider}. {provider} avvia il server da solo, quindi la prova di connessione in OpenBot può riuscire. Avvia una nuova chat per riprovare.",
  "error.backend.mcpServerTimedOutInProvider":
    "{provider} non è riuscito ad avviare il server MCP {name}, perché il server non ha risposto in tempo. Avvia una nuova chat per riprovare.",
  "error.backend.mcpServerUnavailableInProvider":
    "{provider} non è riuscito ad avviare il server MCP {name}, perché il server ora non è disponibile. Attendi qualche minuto, poi avvia una nuova chat per riprovare.",
  "error.backend.mcpServerUnreachableInProvider":
    "{provider} non è riuscito a raggiungere il server MCP {name}. Apri {name} in Marketplace, App, e verifica che l’indirizzo sia corretto e che il server sia attivo. Poi avvia una nuova chat per riprovare.",
  "error.backend.githubToolsNotStarted":
    "{provider} non è riuscito a ottenere gli strumenti di GitHub, perché GitHub non ha risposto. Apri GitHub in Marketplace, App, e collegalo di nuovo se te lo chiede. Poi avvia una nuova chat per riprovare.",
  "error.backend.computerUseNotStarted":
    "{provider} non è riuscito ad avviare il Controllo PC, quindi gli agenti ora non possono usare altre app. Avvia una nuova chat per riprovare. Se non funziona di nuovo, riavvia OpenBot e controlla la configurazione in Impostazioni, Controllo PC.",
  "error.backend.mcpOAuthProxyUnavailable":
    "OpenBot non è riuscito ad avviare la connessione di accesso locale per questo server. Riavvia OpenBot e riprova.",
  "error.backend.mcpOAuthSignInNeeded":
    "L'accesso a questo server MCP è terminato. L'utente deve accedere di nuovo in OpenBot.",
  "error.backend.mcpServerCertificateUntrusted":
    "OpenBot non considera attendibile il certificato di sicurezza di questo server. Assicurati che il computer che esegue OpenBot lo consideri attendibile. Se l'hai reso attendibile dopo l'avvio di OpenBot, chiudi OpenBot su quel computer e riaprilo.",
  "error.backend.mcpServerKeyNotAccepted":
    "Il server non ha accettato la chiave API. Controlla la chiave, poi riprova.",
  "error.backend.oauthTimedOut": "L'endpoint OAuth {origin} non ha risposto in tempo.",
  "error.backend.oauthResponseTooLarge": "L'endpoint OAuth {origin} ha inviato una risposta troppo grande.",
  "error.backend.oauthResponseUnreadable": "Impossibile leggere la risposta dell'endpoint OAuth {origin}.",
  "error.backend.mcpOAuthPrivateEndpoint":
    "L'endpoint OAuth {origin} è su una rete privata, ma il server MCP è pubblico, quindi le credenziali non sono state inviate.",
  "error.backend.sidebarFolderTooDeep": "Le cartelle possono avere solo tre livelli.",
  "error.backend.sidebarFolderMoveInvalid": "Questa cartella non può essere spostata lì.",
  "error.backend.libraryFolderName": "Il nome di una cartella deve avere da 1 a {limit} caratteri.",
  "error.backend.libraryFolderLimit": "Un server può avere al massimo {limit} cartelle della Libreria.",
  "error.backend.libraryFolderFileLimit": "Ci sono troppi file nelle cartelle della Libreria.",
  "error.backend.libraryFolderTooDeep": "Le cartelle della Libreria possono avere solo {limit} livelli.",
  "error.backend.libraryFolderGone": "La cartella non esiste o è già stata eliminata.",
  "error.backend.libraryFolderOtherAgent": "Un file può andare solo in una cartella del suo agente.",
  "error.backend.libraryFolderMoveInvalid": "Questa cartella non può essere spostata lì.",
  "error.backend.dashboardCardLimit": "La Dashboard può contenere solo {limit} schede.",
  "error.backend.dashboardCardGone": "La scheda non esiste o è già stata rimossa.",
  "error.backend.dashboardCardSize": "La scheda non può avere questa dimensione.",
  "error.backend.dashboardChart": "Il grafico della scheda non è valido.",
  "error.backend.dashboardContent": "Il titolo o il contenuto della scheda è vuoto o troppo lungo.",
  "error.backend.dashboardRefresh":
    "L'aggiornamento automatico richiede un comando e un intervallo da 10 secondi a 1 giorno.",
  "error.backend.workflowFolderLimit": "Un server può avere al massimo {limit} cartelle di workflow.",
  "error.backend.workflowFolderPlacementLimit": "Ci sono troppi workflow nelle cartelle.",
  "error.backend.sharedPathIsFolder": "Il percorso condiviso è una cartella, non un file.",
  "error.backend.pathIsFolder":
    "Questo link porta a una cartella, non a un file. Chiedi all’agente un link a un file nella cartella.",
  "error.backend.steerRoutineRun": "È in corso una routine. Il tuo messaggio resta in coda e parte dopo la routine.",
  "error.backend.feedbackNeedsPhone":
    "Solo l'app OpenBot del telefono può inviare questa segnalazione, perché aggiunge la versione e il log di assistenza del telefono. Apri questa chat sul telefono. Se vedi questo messaggio lì, aggiorna l'app del telefono.",
  "error.backend.takeoverInactive": "Questo intervento nel browser non è più attivo.",
  "error.backend.apiKeyListFailed": "OpenBot non è riuscito a leggere le chiavi API salvate.",
  "error.backend.apiKeySaveFailed": "OpenBot non è riuscito a salvare la chiave API. Riprova.",
  "error.backend.apiKeySaving": "La chiave API è già in fase di salvataggio.",
  "error.backend.apiKeyAnswerUnreadable":
    "OpenBot non è riuscito a leggere la chiave API. Inserisci una chiave di massimo 8.000 caratteri e scegli chi può usarla.",
  "error.backend.browserProfileMissing":
    "Il profilo browser di questo agente non esiste più. Scegli un altro profilo nelle impostazioni dell’agente.",
  "error.backend.browserProfileNotFound": "Questo profilo browser non esiste più.",
  "error.backend.browserProfileNameTaken": "Esiste già un profilo browser con questo nome.",
  "error.backend.browserSessionInUse": "Una scheda usa ancora questa sessione del browser. Riprova.",
  "error.backend.browserProfileLimit": "Puoi avere fino a {limit} profili browser.",
  "error.backend.browserProxyNotFound": "Questo proxy non esiste più.",
  "error.backend.browserProxyAddressInvalid":
    "Inserisci un indirizzo proxy come socks5://host:1080 o http://user:password@host:3128.",
  "error.backend.browserProxyLimit": "Puoi avere fino a {limit} proxy.",
  "error.backend.browserProxyTaken": "Esiste già un proxy con questo indirizzo.",
  "error.backend.browserProxyChanged":
    "Questo proxy è cambiato dopo che l'hai aperto. Controllalo di nuovo, poi riprova.",
  "error.backend.browserProxyUnreachable": "Il proxy {name} non risponde, quindi la pagina non si è aperta.",
  "error.backend.browserProxySignInRefused":
    "Il proxy {name} ha rifiutato l’accesso, quindi la pagina non si è aperta.",
  "error.backend.browserSystemProxyFailed":
    "Il proxy nelle impostazioni del computer che esegue OpenBot non risponde o ha rifiutato la connessione, quindi la pagina non si è aperta. Controlla le impostazioni proxy di quel computer.",
  "error.backend.browserSystemProxyOrSiteClosed":
    "Il sito o il proxy nelle impostazioni del computer che esegue OpenBot ha chiuso la connessione senza risposta, quindi la pagina non si è aperta. Se non si apre nessun sito, controlla le impostazioni proxy di quel computer.",
  "error.backend.browserProfileProxyOrSiteClosed":
    "Il sito o il proxy di questo profilo del browser ha chiuso la connessione senza risposta, quindi la pagina non si è aperta. Se non si apre nessun sito, controlla il proxy del profilo.",
  "error.backend.browserProxyComputerUnreachable":
    "Il computer di questo profilo non risponde, quindi la pagina non si è aperta.",
  "error.backend.browserProxyMemberComputerOffline":
    "Il computer di {name} è offline, quindi la pagina non si è aperta. Apri OpenBot su quel computer. Un proprietario o un amministratore può anche impostare il proxy di questo profilo del browser su «Automatico».",
  "error.backend.browserProxyComputerOffline":
    "Il computer di questo profilo è offline, quindi la pagina non si è aperta. Apri OpenBot su quel computer. Un proprietario o un amministratore può anche impostare il proxy di questo profilo del browser su «Automatico».",
  "error.backend.browserProxyComputerSiteNotFound":
    "Il computer di questo profilo non trova questo sito, quindi la pagina non si è aperta. Controlla l’indirizzo. Se nessun sito si apre, controlla la connessione a internet di quel computer.",
  "error.backend.browserProxyComputerSiteNoAnswer":
    "Questo sito non risponde al computer di questo profilo, quindi la pagina non si è aperta. Riprova più tardi. Se nessun sito si apre, controlla la connessione a internet di quel computer.",
  "error.backend.browserProxyComputerLocalAddress":
    "Il computer usato da questo profilo apre solo siti pubblici. Non apre indirizzi di una rete locale, quindi la pagina non si è aperta.",
  "error.backend.browserCertificateUntrusted":
    "Il certificato di sicurezza di questo sito non è attendibile, quindi la pagina non si è aperta.",
  "error.backend.browserNoMemory":
    "Su questo server la memoria è quasi finita, quindi il browser non può aprire una scheda ora. Attendi che gli altri agenti finiscano, poi riprova.",
  "error.backend.mcpServerTemporaryFailure": "{host} ha un problema in questo momento. Riprova tra qualche minuto.",
  "error.backend.mcpServerBlocksNetwork":
    "{host} blocca le connessioni dalla rete del computer che esegue OpenBot. Accedere di nuovo non serve. Riprova più tardi o usa un'altra rete.",
  "error.backend.mcpServerBearerKey":
    "Questo server usa una chiave API, non un accesso. Negli header, imposta la chiave su Authorization e il valore su Bearer, uno spazio e la tua chiave API.",
  "error.backend.mcpSignInAppUrl": "L'app di accesso richiede un URL del server valido.",
  "error.backend.mcpSignInAppClientId": "Inserisci l'ID client dell'app di accesso.",
  "error.backend.mcpSignInAppIssuerChanged":
    "Il server di accesso di questo server MCP è cambiato, quindi OpenBot non gli ha inviato l'app di accesso. Se la modifica è corretta, rimuovi l'app di accesso e aggiungila di nuovo.",
  "error.backend.mcpSignInAppNoServer":
    "Salva questo server MCP come server con URL prima di aggiungere un'app di accesso.",
  "error.backend.mcpSignInAppUnavailable": "Questo computer non può conservare un'app di accesso.",
  "error.backend.taskMoveRefused":
    "Solo un messaggio che hai inviato soltanto a questo agente può essere eseguito come attività.",
  "error.backend.taskNotFound": "Questa attività non è disponibile.",
  "error.backend.taskClosed": "Questa attività è chiusa. Riaprila per inviare un messaggio.",
  "error.backend.taskStillRunning": "Questa attività è ancora in corso. Attendi che si fermi, poi chiudila.",
  "error.backend.threadNotFound": "Questo thread non è disponibile.",
  "error.backend.threadStillRunning": "Questo thread è ancora in esecuzione. Interrompilo, poi riprova.",
  "error.backend.threadArchived": "Questo thread è archiviato. Ripristinalo per inviare un messaggio.",
  "error.backend.threadTitleRequired": "Dai al thread un titolo breve.",
  "error.backend.threadOpenLimitReached":
    "Questo agente ha {count} thread aperti. Archivia un thread, poi avviane o ripristinane un altro.",
  "error.backend.threadRemoteUnsupported": "I thread sono disponibili solo per gli agenti su questo computer.",
  "error.backend.branchSourceBusy": "Interrompi il turno in corso prima di creare un ramo di questa chat.",
  "error.backend.branchMessageNotFound": "Puoi creare un ramo solo da una risposta completata dell'agente.",
  "error.backend.branchRemoteUnsupported": "I rami sono disponibili solo per gli agenti su questo computer.",
  "error.backend.feedbackWithdrawRemoteUnsupported":
    "Per rimuovere questa segnalazione, chiedi all’agente di rimuoverla.",
  "error.backend.threadMoveRefused":
    "Solo un messaggio che hai inviato soltanto a questo agente può essere eseguito in un nuovo thread.",
  "error.backend.taskTitleRequired": "Dai all'attività un titolo breve.",
  "error.backend.taskToolInvalid":
    "Dai all'attività un titolo di al massimo 120 caratteri e una descrizione che dica cosa fare.",
  "error.backend.taskControlInvalid":
    "Indica il taskId di un'attività che hai avviato. Un messaggio richiede anche un testo.",
  "error.backend.taskOwnChatOnly":
    "Avvia un'attività solo dalla tua chat. Un canale, una conversazione di messaggistica o un'altra attività non possono avviarne una.",
  "error.backend.taskUnfinishedLimit":
    "Questo agente ha già {count} attività non finite. Avvia un'altra attività quando una di esse finisce.",
  "error.backend.taskOpenLimitReached":
    "Questo agente ha {count} attività aperte. Chiudi un'attività, poi avviane o aprine un'altra.",
  "error.backend.taskRemoteUnsupported": "Le attività sono disponibili solo per gli agenti su questo computer.",
  "error.backend.taskMessageFailed": "OpenBot non è riuscito a inviare il messaggio all’attività. Riprova più tardi.",
  "error.backend.taskStartFailed":
    "OpenBot non è riuscito ad avviare l'attività. Esegui invece il lavoro in questo turno.",
  "error.backend.uiBlockActionRunning": "OpenBot lo sta ancora facendo. Attendi che finisca.",
  "error.backend.gmailDraftChanged":
    "La bozza è cambiata dopo che OpenBot l'ha mostrata, quindi non è stata inviata. Chiedi all'agente di mostrarla di nuovo.",
  "error.backend.gmailSendFailed": "Gmail non ha inviato la bozza: {reason}",
  "error.backend.memorySourceSignedOut":
    "{name} non ha l'accesso per questo agente. Chiedi all'utente di accedere di nuovo nelle tue impostazioni.",
  "error.backend.webhookDomainInvalid": "Inserisci un nome di dominio, ad esempio hooks.example.com.",
  "error.backend.webhookDomainUnreachable":
    "OpenBot non è riuscito a raggiungere https://{domain}. Controlla il record DNS e il certificato TLS, poi riprova.",
  "error.backend.webhookDomainNotForwarded":
    "{domain} non invia le richieste webhook senza modifiche a hooks.openbot.run. Controlla il proxy, poi riprova.",
