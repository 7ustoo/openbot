  "connector.statusUnknown": "未知",
  "connector.readFailed": "OpenBot 无法读取该连接的状态。",
  "connector.slack.pause": "暂停",
  "connector.slack.addWorkspace": "添加工作区",
  // Shown when the page has the maximum number of workspaces.
  "connector.slack.limitReached": { other: "最多可连接 {count} 个工作区。" },
  // {count} is the number of Slack workspaces: two or more.
  "connector.slack.summaryMany": { other: "{count} 个工作区 · 由 Slack 调度助手回答" },
  "connector.discord.pause": "暂停",
  "connector.discord.addWorkspace": "添加 Discord 服务器",
  "connector.discord.limitReached": { other: "最多可连接 {count} 个 Discord 服务器。" },
  // {count} is the number of Discord servers: two or more.
  "connector.discord.summaryMany": { other: "{count} 个 Discord 服务器 · 由 Discord 调度助手回答" },
  // Who can use OpenBot in one Discord server: the members with one of the chosen Discord roles.
  "connector.discord.accessTitle": "谁可以使用 OpenBot",
  "connector.discord.accessDescription": "OpenBot 只回答这些人。其他人的提及会被忽略。",
  "connector.discord.accessEveryone": "服务器中的所有人",
  "connector.discord.accessEveryoneDescription": "凡是能在 OpenBot 可见的频道中发消息的人，都可以提及它。",
  // {roles} is a list of Discord role names, such as "Admin and Moderator".
  "connector.discord.accessRoles": "拥有 {roles} 的成员",
  "connector.discord.accessChoose": "选择角色",
  // {workspace} is the Discord server name.
  "connector.discord.accessDialogTitle": "谁可以在 {workspace} 中使用 OpenBot？",
  "connector.discord.accessDialogDescription": "不选择任何角色时，所有人都可以提及 OpenBot。",
  "connector.discord.accessLoading": "正在加载角色…",
  "connector.discord.accessLoadFailed": "Discord 角色未能加载",
  "connector.discord.accessNoRoles": "该服务器没有可选的角色。",
  // {role} is the name of a Discord role that the server no longer has.
  "connector.discord.accessRoleDeleted": "{role}（已删除）",
  "connector.discord.accessSave": "保存",
  // {host} is the joined server's name.
  "connector.discord.accessHostUpdate": "请更新 {host} 上的 OpenBot，以选择角色。",
  "connector.onePassword.openAppFailed": "OpenBot 无法打开 1Password。",
  "connector.bitwarden.descriptionHost": "在 {host} 上用 Bitwarden 或 Vaultwarden 填充浏览器登录信息。",
  "connector.bitwarden.setupHost":
    "{host} 使用自己的 Bitwarden CLI 登录。请在你的保险库中创建一个名为 Shared with OpenBot 的文件夹，只把允许助手使用的登录信息放进去。在网页版保险库中打开“设置 › 安全 › 密钥”，查看你的 API 密钥。然后在下方填写服务器地址、client_id、client_secret 和你的主密码。",
  "connector.bitwarden.sessionHost":
    "{host} 会加密保存 API 密钥和主密码，因此重启后可以再次解锁。这台电脑不保存它们。断开连接会把它们从 {host} 上移除。{host} 必须能通过 HTTPS 访问该服务器地址。",
  "connector.bitwarden.serverUrl": "服务器地址",
  "connector.bitwarden.clientId": "API 密钥 client_id",
  "connector.bitwarden.clientSecret": "API 密钥 client_secret",
  "connector.bitwarden.masterPassword": "主密码",
  "connector.bitwarden.connecting": "正在连接",
  "connector.bitwarden.connectedServer": "已连接到 {server}。",
