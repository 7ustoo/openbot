  "error.import.tooManyFiles": "导出最多只能包含 {limit} 个文件。",
  "error.import.diskSpace":
    "{name}：其文件需要 {size} GB 可用磁盘空间，当前可用 {free} GB。请释放空间，然后重新导入该助手。",
  "error.import.entryDamaged": "导出中的该文件已损坏。",
  "error.import.foldersSkipped": ".git 和 node_modules 文件夹中的 {number} 个文件不会导入，工具可以重新生成它们。",
  "error.import.uploadDiskSpace":
    "该导出需要服务器上有 {size} GB 可用磁盘空间，目前只有 {free} GB 可用。请先释放服务器空间，然后重新选择导出文件。",
  "error.import.remoteZipTooLargeOldHost":
    "此服务器只接受不超过 100 MB 的导出文件。请更新服务器上的 OpenBot，以导入更大的导出文件。",
  "error.import.skillRenamed": "{name}：技能“{skill}”的名称与另一个技能的名称过于相似，因此保存为“{renamed}”。",
  "error.import.hermesNoProfiles": "该文件夹中没有 Hermes 配置。请选择包含 config.yaml 或 SOUL.md 的 Hermes 文件夹。",
  "error.import.hermesClosed": "这些 Hermes 配置已不再打开，请重新读取。",
  "error.import.hermesProfileMissing": "所选内容指向一个未被读取的 Hermes 配置。",
  "error.import.hermesSoulLong":
    "{name}：SOUL.md 超过 {limit} 个字符，因此指令只保留开头部分。完整文件在 imported/hermes/SOUL.md。",
  "error.import.hermesSkillSkipped": "{name}：已跳过技能“{skill}”。{reason}",
  "error.import.hermesSkillCodeAdded": "它含有读取这些配置时还没有的代码。请重新读取以允许它。",
  "error.import.hermesLinkNotSaved": "{name}：OpenBot 无法保存哪个助手来自该配置，因此下次导入会把它作为新助手添加。",
  "error.import.transferRunsSkipped": "{name}：自动化任务“{routine}”的运行历史未导入。",
  "error.import.transferSharedSkillsSkipped": "无法读取共享技能，因此文件中不包含它们。",
  "error.import.transferSharedSkillsNotAdded": "无法将文件中的共享技能添加到此服务器。",
  "error.import.transferMemberPreferencesSkipped": {
    one: "无法保存 {count} 位成员的选择。",
    other: "无法保存 {count} 位成员的选择。",
  },
  "error.import.transferSharedSkillExists": "该服务器上已有同名但文件不同的共享技能。",
  "error.import.transferServerPreferencesSkipped": {
    one: "文件中有 {count} 项服务器偏好在此处无效，因此不会导入。",
    other: "文件中有 {count} 项服务器偏好在此处无效，因此不会导入。",
  },
    "{name}：MCP 服务器以关闭状态添加。请检查其命令，重新输入其取值和完整地址，然后在 市场、应用 中开启。",
  "error.import.transferMcpSignIn": "{name}：应用以关闭状态添加。请重新连接，然后在 市场、应用 中开启。",
  "error.import.transferPartSkipped": "文件的部分内容无法导入。其他部分已在此服务器上，请不要再次导入该文件。",
