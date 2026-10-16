  "error.provider.requestFailed": "O OpenBot não conseguiu baixar {url}. {reason}",
  "error.provider.keyInvalidCharacters":
    "A chave do provedor contém um espaço ou um caractere que uma chave não pode conter.",
  "error.provider.acpStartTimedOut":
    "{provider} não terminou de iniciar em {seconds} s. O computador pode estar ocupado.",
  "error.provider.acpModelsTimedOut":
    "{provider} não listou seus modelos em {seconds} s. O computador pode estar ocupado.",
  "error.provider.startStopped":
    "{provider} não iniciou várias vezes seguidas, então o OpenBot parou de tentar. Atualize os provedores para tentar de novo.",
  "error.provider.tempDiskSpace":
    "{provider} precisa de pelo menos 1 GB de espaço livre em disco para iniciar. Libere espaço e depois atualize os provedores.",
  "error.provider.hostSignInEnded": "A entrada em {provider} não foi concluída. Tente novamente.",
  "error.provider.signInExpired": "Seu login no {provider} expirou. Entre novamente para continuar.",
  "error.provider.opencodeCredentialsRejected":
    "O provedor do modelo recusou a chave de API. Corrija a chave do OpenCode em Configurações, ou a chave do provedor com `opencode auth login`. Depois, tente novamente ou escolha outro modelo.\n{detail}",
    "O provedor de modelos do OpenCode reportou uma requisição de upload inválida. Escolha outro modelo e continue. Verifique as rotinas salvas antes de recriá-las.\n{detail}",
  "error.provider.opencodeNoAnswer":
    "O modelo do OpenCode encerrou o turno sem resposta. Tente novamente ou escolha outro modelo.",
  "error.provider.opencodeReasoningWithoutAnswer":
    "O modelo do OpenCode encerrou o turno depois do raciocínio, sem resposta. Tente novamente ou escolha outro modelo.",
  "error.provider.antigravityRateLimited":
    "O Gemini recusou a solicitação porque um limite de taxa ou a cota do plano foi atingido. Aguarde alguns minutos ou escolha outro modelo e tente novamente.\n{detail}",
  "error.provider.antigravityModelUnavailable":
    "O Gemini não pode usar este modelo agora. Escolha outro modelo e tente novamente.\n{detail}",
  "error.provider.antigravityServiceFailure":
    "O serviço Gemini do Google não concluiu a solicitação. Tente novamente em alguns minutos.\n{detail}",
  "error.provider.clineArchivePath": "O arquivo compactado do Cline tem um caminho inesperado.",
  "error.provider.clinePackageMismatch": "O pacote do Cline não corresponde ao catálogo de ambientes de execução.",
  "error.provider.clineChecksum": "A soma de verificação do ambiente de execução do Cline não corresponde.",
  "error.provider.clineLicenseChecksum": "A soma de verificação da licença do Cline não corresponde.",
  "error.provider.clineMissing": "O Cline não foi baixado. Baixe-o no OpenBot para continuar.",
  "error.provider.clineOutdated": "A CLI do Cline {version} é muito antiga. O OpenBot exige 3.0.68 ou posterior.",
  "error.provider.clineNotStarted": "Não foi possível iniciar o Cline. Execute `cline --version` em um terminal.",
  "error.provider.clineVersionUnreadable": "Não foi possível ler a versão da CLI do Cline.",
  "error.provider.clineSignIn": "Entre com o Cline ou defina CLINE_API_KEY para usar o Cline.",
  "error.provider.acpSignInMethodMissing":
    "Este provedor não oferece esta forma de entrada neste computador. Atualize o provedor e tente novamente.",
  "error.provider.httpsSignInLinkOnly": "Só links de entrada HTTPS podem abrir no navegador.",
  "error.provider.geminiKeyRefused":
    "O Gemini recusou a chave de API salva. Substitua ou remova a chave nos Ajustes e conecte novamente.",
  "error.provider.accountsUnsupported": "{provider} aceita apenas uma conta.",
  "error.provider.accountNeedsConnection": "Conecte {provider} antes de adicionar outra conta.",
  "error.provider.accountLimit": "{provider} aceita no máximo {limit} contas.",
  "error.provider.accountNotFound": "Esta conta de {provider} não está neste computador. Atualize e tente novamente.",
  "error.provider.accountAlreadyAdded": "Esta conta de {provider} já está conectada.",
  "error.provider.accountDefault": "A primeira conta de {provider} não pode ser removida.",
  "error.provider.accountInUse":
    "Um agente que usa esta conta está trabalhando. Tente novamente quando o agente parar.",
  "error.provider.accountsReadOnly":
    "As contas salvas do provedor não podem ser lidas. Atualize o OpenBot antes de alterá-las.",
  "error.provider.accountSignedOut": "A sessão desta conta de {provider} foi encerrada. Entre novamente.",
