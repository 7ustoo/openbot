  "marketplace.plugin.cobrain.tagline": "AI 助手的共享记忆",
  "marketplace.plugin.cobrain.description":
    "Cobrain 是一份 Markdown 记忆，你连接的每个 AI 都可以读取和写入。助手开工前会加载客户或项目的上下文，搜索过去的笔记和决定，并保存所学内容，让下一次对话从上一次结束的地方继续。每位用户登录自己的 Cobrain 账号。",
  "marketplace.plugin.cobrain.app": "通过一个 MCP 服务器，在你的 Cobrain 中读取、搜索和写入笔记。",
  "marketplace.plugin.cobrain.prompt.startSession": "开始之前，请先加载我在 Cobrain 中的这个项目的上下文。",
  "marketplace.plugin.cobrain.prompt.searchDecision": "在我的 Cobrain 笔记中搜索我们关于定价的决定。",
  "marketplace.plugin.cobrain.prompt.saveNote": "在 Cobrain 中保存一条笔记，记下我们今天做了什么、还剩什么。",
  "marketplace.plugin.appleApps.tagline": "Mac 上的邮件、日历等",
  "marketplace.plugin.appleApps.description":
    "Apple apps 让助手使用这台 Mac 上的邮件、日历、通讯录、提醒事项、备忘录、信息和 Safari。它仅适用于 macOS。OpenBot 会启动 mcp-icloud，这是一个社区服务器，不是 Apple 或 OpenBot 制作的。该服务器在这台电脑上通过 AppleScript 控制这些应用，不需要账号和密钥。助手第一次使用某个应用时，macOS 会询问是否允许 OpenBot 控制它。如需之后更改，打开系统设置 › 隐私与安全性 › 自动化。助手可以发送邮件和 iMessage，并修改或删除日程、联系人和提醒事项，因此请在批准前检查每次写入。工具读取的内容（例如邮件正文）会发送给助手的模型提供商。",
  "marketplace.plugin.appleApps.app":
    "通过本地 mcp-icloud 服务器使用邮件、日历、通讯录、提醒事项、备忘录、信息和 Safari。需要 macOS 和自动化权限。",
  "marketplace.plugin.appleApps.prompt.unread": "总结我今天在 Apple 邮件中的未读邮件。",
  "marketplace.plugin.appleApps.prompt.today": "我今天和明天的 Apple 日历上有什么安排？",
  "marketplace.plugin.appleApps.prompt.schedule": "找到关于项目会议的最新邮件，并把这个会议添加到我的日历中。",
  "marketplace.plugin.cloudflare.tagline": "Workers、DNS、存储与日志",
  "marketplace.plugin.cloudflare.description":
    "Cloudflare 让助手通过 Cloudflare API 列出并管理 Workers、DNS 记录、R2、D1 和 KV，查询 Workers 日志，并搜索 Cloudflare 文档。每位用户通过浏览器登录自己的 Cloudflare 账号。在 Cloudflare 的授权页面上，请选择 Read only：默认的 Minimal 不允许助手查看 Workers、日志或 DNS 记录。拥有写入权限时，助手可以部署和删除 Workers、修改 DNS 记录以及修改其他账号设置。",
  "marketplace.plugin.cloudflare.app": "通过 Cloudflare 的 API MCP 服务器和浏览器登录，提供 Workers、DNS、存储与日志。",
  "marketplace.plugin.cloudflare.prompt.workers": "我的 Cloudflare 账号中部署了哪些 Workers？",
  "marketplace.plugin.cloudflare.prompt.errors": "过去一小时哪些 Cloudflare Workers 记录了错误？",
  "marketplace.plugin.cloudflare.prompt.dns": "列出我的 Cloudflare 账号中每个区域的 DNS 记录。",
  // The connect form text of the catalog listings. Each English text is the catalog's own text, byte for byte.
  "marketplace.plugin.composio.hint.url": "你的 Composio 账号中某个 MCP 服务器的链接",
  "marketplace.plugin.composio.hint.apiKey": "可在你的 Composio 账号的 Settings > Sessions & API Key 中找到。",
  "marketplace.auth.apiKey": "API 密钥",
  "marketplace.auth.personalApiKey": "个人 API 密钥",
  "marketplace.auth.mcpUrl": "MCP 链接",
  "marketplace.auth.createKey": "创建密钥",
