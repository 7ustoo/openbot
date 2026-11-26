  "error.import.tooManyFiles": "A exportação deve ter no máximo {limit} arquivos.",
  "error.import.diskSpace":
    "{name}: os arquivos precisam de {size} GB de espaço livre em disco, e há {free} GB livres. Libere espaço e importe o agente novamente.",
  "error.import.entryDamaged": "O arquivo está danificado na exportação.",
  "error.import.foldersSkipped":
    "{number} arquivos nas pastas .git e node_modules ficam de fora. Uma ferramenta pode criá-los de novo.",
  "error.import.uploadDiskSpace":
    "A exportação precisa de {size} GB de espaço livre no servidor, e há {free} GB livres. Libere espaço no servidor e escolha a exportação novamente.",
  "error.import.remoteZipTooLargeOldHost":
    "Este servidor aceita uma exportação de até 100 MB. Atualize o OpenBot no servidor para importar uma exportação maior.",
  "error.import.skillRenamed":
    '{name}: o nome da habilidade "{skill}" é parecido demais com o de outra habilidade, por isso ela é salva como "{renamed}".',
  "error.import.transferRemoteTooLarge":
    "Um arquivo de transferência para um servidor ao qual você se conectou deve ter menos de 100 MB. Desative os arquivos do espaço de trabalho ou exporte menos agentes.",
  "error.import.transferNotFile": "Este arquivo não é um arquivo de transferência do OpenBot.",
  "error.import.transferNewer":
    "Uma versão mais nova do OpenBot criou este arquivo. Atualize o OpenBot e tente de novo.",
  "error.import.transferEmpty": "O arquivo não contém agentes nem configurações.",
  "error.import.transferTooLarge":
    "Um arquivo de transferência deve ter menos de 2 GB e de 50.000 arquivos. Desative os arquivos do espaço de trabalho ou exporte menos agentes.",
  "error.import.transferAgentInvalid": "O agente {number} no arquivo é inválido e por isso foi ignorado.",
  "error.import.transferSettingsInvalid":
    "As configurações do app no arquivo são inválidas e por isso não foram importadas.",
  "error.import.transferModelMissing":
    "{name}: o modelo “{model}” ainda não está disponível aqui, então o agente usa o modelo padrão. Escolha o modelo de novo quando o provedor dele estiver pronto.",
  "error.import.transferSettingSkipped": "{name} não foi importado. {reason}",
  "error.import.transferRunsSkipped": '{name}: o histórico de execuções da rotina "{routine}" não é importado.',
  "error.import.transferSharedSkillsSkipped":
    "Não foi possível ler as habilidades compartilhadas, então elas não estão no arquivo.",
  "error.import.transferSharedSkillsNotAdded":
    "Não foi possível adicionar a este servidor as habilidades compartilhadas do arquivo.",
  "error.import.transferMemberPreferencesSkipped": {
    one: "Não foi possível salvar as escolhas de {count} membro.",
    other: "Não foi possível salvar as escolhas de {count} membros.",
  },
  "error.import.transferSharedSkillExists":
    "Já existe neste servidor uma habilidade compartilhada com este nome e outros arquivos.",
  "error.import.transferServerPreferencesSkipped": {
    one: "{count} preferência do servidor no arquivo não é válida aqui, então não é importada.",
    other: "{count} preferências do servidor no arquivo não são válidas aqui, então não são importadas.",
  },
  "error.import.transferRoutineFlowSkipped": "A importação deixou de fora um fluxo de rotina. {reason}",
  "error.import.transferCustomAgentCommand":
    "{name}: agentes personalizados não são importados, porque executam um comando. Verifique o comando “{command}” e adicione o agente de novo em Configurações.",
  "error.import.transferSkillLimit":
    "{name}: só as primeiras {limit} de suas {total} habilidades estão no arquivo, porque um agente pode ter {limit} habilidades.",
  "error.import.transferFilesGone":
    "{number} arquivos foram excluídos durante a exportação, então não estão no arquivo.",
  "error.import.transferProviderKey": "{name}: digite a chave de API de novo em Configurações.",
  "error.import.transferAgentEnv": "{name}: digite os valores de {names} de novo em Configurações.",
  "error.import.transferMcpValues":
    "{name}: o servidor MCP foi adicionado desativado. Verifique o comando, digite os valores e o endereço completo de novo e ative-o na Loja, Apps.",
  "error.import.transferMcpSignIn":
    "{name}: o app foi adicionado desativado. Conecte-o de novo e ative-o na Loja, Apps.",
  "error.import.transferValuesCleared":
    "{name}: valores que podem conter um segredo foram removidos dos argumentos ou do endereço. Digite-os de novo em Configurações.",
  "error.import.transferSharedKept": "{number} arquivos da pasta Shared já estão aqui, então são mantidos como estão.",
  "error.import.transferPartSkipped":
    "Algumas partes do arquivo não puderam ser importadas. As outras partes estão neste servidor, então não importe o arquivo de novo.",
