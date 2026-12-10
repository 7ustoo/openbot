  "error.backend.creditsHoldAdminOnly": "只有此服务器的所有者或管理员可以允许助手使用积分。",
  "error.backend.creditsHoldShort": "积分还不够。",
  "error.backend.creditsHoldAgentsOff": "此服务器上的助手无法使用积分。请让服务器的所有者或管理员开启。",
  "error.backend.webhookSenderSecretInvalid": "请粘贴发送方提供的完整签名密钥。它包含 16 到 1024 个字符，且没有空格。",
  "error.backend.webhookTestUnavailable": "主机现在无法接收测试事件。请确认它已登录，然后重试。",
  "error.backend.webhookTestFailed": "测试事件没有送达该自动化任务，请重试。",
  "error.backend.browserUserControlBusy": "该浏览器标签页正在等待一个密钥。请先回答密钥请求。",
  "error.backend.browserTeachBusy": "另一位用户正在控制此浏览器标签页。请在对方结束后重试。",
  "error.backend.browserTeachUnavailable": "此浏览器标签页没有可以学习任务的智能体。",
  "error.backend.browserTeachUnsupported": "此远程主机不支持录制任务。",
  "error.backend.browserUserControlUnsupported": "该远程主机不支持接管浏览器标签页。",
  "error.backend.browserSignInUnsupported": "该远程主机无法接收来自这台电脑的登录。",
  "error.backend.browserSignInOpenFailed": "OpenBot 无法打开登录窗口。",
  "error.backend.browserSignInLoadFailed": "OpenBot 无法在登录窗口中加载页面。请检查网络连接，然后再次打开登录窗口。",
  "error.backend.browserSignInReadFailed": "OpenBot 无法从窗口读取登录信息。",
  "error.backend.browserSignInSitePrompt": "此网站要求输入它自己的用户名和密码。OpenBot 无法从这台电脑发送这种登录。",
  "error.backend.browserStopUnsupported": "该远程主机无法停止页面加载。",
  "error.backend.browserLocationFailed": "无法为页面设置位置。",
  "error.backend.browserPermissionsUnsupported": "此远程主机无法回应位置请求。",
  "error.backend.browserLocationRequired": "发送设备位置以允许此请求。",
  "error.backend.browserHttpSignInInactive": "此网站不再要求登录。请重新加载页面后重试。",
  "error.backend.browserHttpSignInUnsupported": "该远程主机无法接收网站登录。",
  "error.backend.browserElementNotesUnavailable": "此标签页或主机不支持页面元素备注。",
  "error.backend.contextCompactionIneffective":
    "压缩无法缩小这个聊天：压缩两次后，它仍占用模型上下文窗口的 {percent}%，所以 OpenBot 停止自动压缩。窗口的大部分被工具和指令占用。请关闭这个智能体不需要的 MCP 服务器或电脑操作，或选择窗口更大的模型。然后开始新的聊天。",
  "error.backend.contextCompactionStopped":
    "此对话的压缩连续失败了两次，因此 OpenBot 停止自动压缩它。每次尝试都会把整个对话发送给模型，并消耗你的套餐额度。选择“立即压缩”重试，或开始新对话。",
  "error.backend.contextCompactionRetrying":
    "提供方未能压缩此对话，正在重试。此对话中的新消息会等待压缩结束。如果压缩不能很快结束，OpenBot 会停止它并发送你的消息。",
  "error.backend.contextCompactionFailed": "压缩此对话失败。对话没有变化。等待中的消息现在会发送给智能体。",
  "error.backend.contextCompactionTimedOut":
    "压缩此对话超时，因此 OpenBot 已停止它。对话没有变化。等待中的消息现在会发送给智能体。",
  "error.backend.providerModelAtCapacity":
    "该模型已满载。提供方会在几分钟后重试。要立即继续，请停止本轮并选择其他模型。",
  "error.backend.providerRetrying":
    "提供方已 {attempts} 次未能完成这个请求，正在重试。如果智能体没有继续，请停止本轮。",
  "error.backend.providerRetryingLargeContext":
    "提供方已 {attempts} 次未能完成这个请求，正在重试。这个聊天占用模型上下文窗口的 {percent}%。如果智能体没有继续，请停止本轮：OpenBot 会在下一条消息前压缩聊天。",
  "error.backend.channelInstructionsTooLong": "请将说明缩短到 2,000 个字符以内。更长的说明不会被保存。",
  "error.backend.channelWaitBeforeNewConversation": "请等此频道中的工作停止后再开始新对话。",
  "error.backend.channelWaitBeforeCompact": "请等此频道中的工作停止后再压缩。",
  "error.backend.channelWaitBeforeDeleteHistory": "请等此频道中的工作停止后再删除其历史记录。",
  "error.backend.channelCompactUnavailable":
    "此频道现在没有成员可以压缩上下文。成员必须先在频道中回答,且其提供方必须支持压缩。",
  "error.backend.channelCompactNoSession": "此频道的成员还没有可压缩的对话。请在成员于频道中回答后再压缩。",
  "error.backend.channelCompactNotSupported": "此频道没有成员可以按需压缩。支持的成员会在上下文快满时自动压缩。",
  "error.backend.channelCompactProviderUnavailable": "频道成员的提供方目前无法使用。请刷新服务商，然后再次压缩频道。",
  "error.backend.channelArchiveRunning": "请先停止该频道中正在运行的工作，再删除它。",
  "error.backend.channelTaskNotStopped": "只能取消已停止或失败的任务。",
  "error.backend.channelTaskStopped": "已停止。请继续或重新分派该任务。",
  "error.backend.channelSteerUnconfirmed":
    "智能体没有确认收到你的新消息。请查看它的最后一条回复，然后继续或重新分派该任务。",
  "error.backend.channelRoutingUnreadable": "负责人无法分派这条消息。请将其分派给一位成员。",
  "error.backend.channelRoutingFailed": "分派失败。请选择一位成员，或重试。",
  "error.backend.channelLeadTimedOut": "频道主责没有及时回答。请选择一位成员，或重试。",
  "error.backend.channelLeadFailed": "频道主责无法分派这条消息。请选择一位成员，或重试。",
  "error.backend.channelLeadBusy": "频道主责的模型现在繁忙。请几分钟后重试，或选择一位成员。",
  "error.backend.channelLeadOffline": "频道主责的模型连接中断。请重试，或选择一位成员。",
  "error.backend.channelLeadSignIn": "频道主责的提供方登录已过期。请重新登录，或选择一位成员。",
  "error.backend.channelLeadModelGone": "频道主责的模型不可用。请为主责选择其他模型，或选择一位成员。",
  "error.backend.channelLeadRefused": "频道主责的模型拒绝了此请求。请选择一位成员，或为主责选择其他模型。",
  "error.backend.channelLeadNotPermitted": "频道主责的提供方拒绝了此账户的访问。请检查账户，或选择一位成员。",
  "error.backend.channelLeadBilling": "频道主责的账户没有余额，或其套餐不包含此模型。请检查套餐，或选择一位成员。",
  "error.backend.channelLeadUsageLimit": "频道主责的模型已达到使用上限。请选择一位成员，或为主责选择其他模型。",
  "error.backend.channelLeadBlocked": "频道主责的提供方拦截了此请求。请修改请求，或选择一位成员。",
  "error.backend.channelLeadNoAnswer": "频道主责的模型没有给出回答。请重试，或选择一位成员。",
  "error.backend.channelLeadProviderError": "频道主责的提供方出现错误。请几分钟后重试，或选择一位成员。",
  "error.backend.channelLeadStopped": "频道主责的模型在回答前停止了。请重试，或选择一位成员。",
  "error.backend.channelAssigneeRemoved": "被派的成员已被移除。",
  "error.backend.channelAssigneeReassign": "被派的成员不可用。请重新分派此任务。",
  "error.backend.routineCheckScriptInvalid": "检查脚本必须是智能体 scripts 文件夹中的文件名。",
  "error.backend.routineRunGone": "该自动化任务的此次运行已不存在。",
  "error.backend.routineRunFailedNoReason": "运行因错误而停止，但没有收到原因。打开这次运行，查看智能体做了什么。",
  "error.backend.turnStartUnconfirmed":
    "{provider} 未及时确认已开始处理这条消息。为避免重复执行，OpenBot 不会再次发送。OpenBot 最多等待 5 分钟让智能体开始。",
  "error.backend.turnStartAbandoned": "智能体在 5 分钟内未开始处理这条消息。请重新发送这条消息。",
  "error.backend.attachmentDraftGone": "某个附件已不可用。请将其移除后重新添加。",
  "error.backend.agentIdUnknown": "没有 ID 为 {id} 的助手。请用 openbot.list_agents 获取 ID，然后重试。",
  "error.backend.agentIdNear":
    "没有 ID 为 {id} 的助手。助手 {name} 的 ID {nearId} 几乎相同。如果你指的是该助手，请用它的 ID 重试。",
  "error.backend.generatedVideoTooLarge": "生成的视频超过 100 MB 上限。",
  "error.backend.videoGenerationFailed": "视频生成失败。",
  "error.backend.videoGenerationNoVideo": "视频生成没有返回视频。",
  "error.backend.videoGenerationInterrupted": "视频生成已中断。",
  "error.backend.grokVideoNoQuota": "你的 Grok 账号无法生成视频。请改用积分生成视频。",
  "error.backend.interruptSharedWork":
    "该助手的这一轮在处理你的消息，同时也在处理来自用户或其他助手的消息。只有用户可以在该助手的聊天中用“停止助手”停止它。",
  "error.backend.agentWaitOwnChatOnly": "请在自己的对话或侧边线程中开启等待。频道或消息对话无法等待。",
  "error.backend.markUnreadRemoteUnsupported": "仅本电脑上的助手可以将消息标为未读。",
  "error.backend.messageDeleteUnsupported": "此服务器不支持删除消息。",
  "error.backend.messageDeleteNotFound": "这条消息不在聊天中。",
  "error.backend.messageDeleteBusy": "这条消息属于正在运行的回合。请在回合结束后删除。",
  "error.backend.messageDeleteForbidden": "你只能删除自己发送的消息。",
  "error.backend.messagePinNotFound": "此消息不在聊天中。",
  "error.backend.messagePinLimit": "此聊天已有 50 条置顶消息。请先取消置顶一条，再置顶其他消息。",
  "error.backend.mcpServerInvalid": "OpenBot 无法保存此 MCP 服务器配置。",
  "error.backend.mcpHeaderNameInvalid":
    "标头名称不能包含空格或 : ( ) / 等符号。请使用 Authorization 这样的名称，并将密钥或令牌填入“值”。",
  "error.backend.mcpSignInGrantRefused":
    "服务器未接受此次登录。请重新登录。如果问题仍然存在，请确认你的账号与此应用位于同一站点或区域。",
  "error.backend.mcpSignInAccountRefused":
    "服务器拒绝了你登录所用的账号。请确认该账号可以使用此服务。要使用其他账号，请先退出登录，再重新登录。",
  "error.backend.mcpSignInClientRefused":
    "完成登录时，登录服务器未接受 OpenBot。请重新登录，OpenBot 会重新向服务器注册。",
  "error.backend.googleSignInNeedsAccount": "请先登录你的 OpenBot 账户。OpenBot 需要它来完成 Google 登录。",
  "error.backend.googleSignInUnavailable": "OpenBot 无法完成 Google 登录。请稍后重试。",
  "error.backend.googleMcpDailyLimit": "{service} 已达到此 Google 账号今天的 OpenBot 限额。明天即可再次使用。",
  "error.backend.googleMcpLimited": "Google 暂时限制了 {service} 的使用。请稍后重试。",
  "error.backend.googleAppsLimitReached":
    "{service} 已停止：此服务器已用完本月 Google 应用的积分上限。所有者或管理员可以在“服务器设置 > Google 应用”中更改上限。",
  "error.backend.googleAppsNoCredits":
    "{service} 已停止：此服务器的积分不足，无法继续调用 Google 应用。所有者或管理员可以在“服务器设置 > Google 应用”中购买积分。",
  "error.backend.googleAppsCreditsUnavailable": "OpenBot 现在无法获取 {service} 调用所需的积分。请稍后重试。",
  "error.backend.googleAppsMonthlyLimit": "此服务器本月已没有付费的 Google 应用调用。请添加积分，然后重试。",
  "error.backend.mcpSignInAppRefused":
    "登录服务器未接受该服务器的登录应用。请检查登录应用的客户端 ID 和客户端密钥，然后重新登录。",
  "error.backend.mcpSignInAppSecretMissing":
    "登录服务器需要客户端密钥。请在该服务器的登录应用中输入客户端密钥，然后重新登录。",
  "error.backend.mcpProviderLimit":
    "此智能体只能使用有限数量的 MCP 服务器。要使用此服务器，请关闭智能体不需要的 MCP 服务器。",
  "error.backend.mcpRegistrationUnavailable":
    "登录服务器无法将 OpenBot 注册为应用，这与你的账号无关。要连接，请在 市场、应用 中保存此服务器，然后为它添加登录应用。",
  "error.backend.mcpSignInAppNeeded":
    "登录服务器无法将 OpenBot 注册为应用，这与你的账号无关。要连接，请在 市场、应用 中打开此服务器，点击 测试连接，然后添加登录应用。",
  "error.backend.mcpSignInOtherAddress": "此服务器只能在 {url} 登录。请将 URL 改为此地址，然后重新登录。",
  "error.backend.mcpSignInRefused": "登录页面拒绝了访问。请重新登录。",
  "error.backend.mcpSignInMetadataUnreadable": "OpenBot 无法读取该服务器的登录信息。请检查服务器地址后重试。",
  "error.backend.mcpSignInAnswerUnreadable":
    "登录服务器发送了 OpenBot 无法读取的响应。如果该服务为你提供了 API 密钥或令牌，请将其添加到该服务器的设置中，然后重新测试连接。",
  "error.backend.mcpServerExitedWithOutput": "服务器在响应之前就停止了。它输出了：{detail}",
  "error.backend.mcpServerDownloadFailed": "服务器没有启动，因为下载失败。请检查网络连接，然后重试。",
  "error.backend.mcpServerFailedToStart": "服务器没有启动：{reason}",
  "error.backend.mcpServerProgramMissing":
    "OpenBot 无法启动 MCP 服务器 {name}，因为运行 OpenBot 的电脑上没有安装它的程序。请在那台电脑上安装提供 {name} 的应用，或在 市场、应用 中关闭 {name}。",
  "error.backend.mcpServerToolSchemaUnsupported":
    "{provider} 无法使用 MCP 服务器 {name}，因为它的工具 {tool} 的输入格式不受 {provider} 支持。{provider} 智能体会在没有 {name} 的情况下工作。使用其他提供方的智能体仍可使用它。",
  "error.backend.mcpServerToolCheckPending":
    "由于 {name} 没有及时发送工具列表，{provider} 智能体不会在此聊天中使用 MCP 服务器 {name}。OpenBot 检查完它的工具后，之后的聊天可以使用 {name}。",
  "error.backend.mcpServerStartAbandoned": "服务器启动前 {provider} 已停止等待，因此其智能体无法获得此服务器的工具。",
  "error.backend.mcpServerStoppedDuringCall": "MCP 服务器在响应此次调用前停止了。",
  "error.backend.mcpToolSchemaRefused":
    "它的工具 {tool} 使用了这个提供方无法读取的输入格式。其他提供方的智能体仍会获得这个服务器。",
  "error.backend.mcpServerSignInForProvider":
    "{provider} 无法使用 MCP 服务器 {name}，因为该服务器要求登录。请在 市场、应用 中打开 {name} 并选择“登录”。",
  "error.backend.mcpServerKeyForProvider":
    "{provider} 无法使用 MCP 服务器 {name}，因为该服务器要求提供密钥。请在 市场、应用 中打开 {name}，选择“编辑”，然后在“请求头”中输入正确的密钥。",
  "error.backend.mcpServerFailedForProvider":
    "{provider} 无法启动 MCP 服务器 {name}。请在 市场、应用 中打开 {name} 并选择“测试连接”查看原因。",
  "error.backend.mcpServerFailedInProvider":
    "{provider} 无法启动 MCP 服务器 {name}，{provider} 无法使用它的工具。{provider} 会自行启动服务器，因此 OpenBot 中的连接测试可能会成功。请开始新的聊天后再试一次。",
  "error.backend.mcpServerTimedOutInProvider":
    "{provider} 无法启动 MCP 服务器 {name}，因为服务器没有及时响应。请开始新的聊天后再试一次。",
  "error.backend.mcpServerUnavailableInProvider":
    "{provider} 无法启动 MCP 服务器 {name}，因为服务器现在不可用。请等几分钟，然后开始新的聊天再试一次。",
  "error.backend.mcpServerUnreachableInProvider":
    "{provider} 无法连接到 MCP 服务器 {name}。请在 市场、应用 中打开 {name}，确认地址正确并且服务器正在运行。然后开始新的聊天再试一次。",
  "error.backend.githubToolsNotStarted":
    "{provider} 无法获取 GitHub 工具，因为 GitHub 没有响应。请在 市场、应用 中打开 GitHub，如果它提示，请重新连接。然后开始新的聊天再试一次。",
  "error.backend.computerUseNotStarted":
    "{provider} 无法启动 Computer Use，所以智能体现在无法使用其他应用。请开始新的聊天再试一次。如果再次失败，请重启 OpenBot，并在 设置、Computer Use 中检查设置。",
  "error.backend.mcpServerCertificateUntrusted":
    "OpenBot 不信任该服务器的安全证书。请确认运行 OpenBot 的电脑信任此证书。如果你是在 OpenBot 启动后才信任它的，请在那台电脑上退出 OpenBot，然后重新打开。",
  "error.backend.mcpServerKeyNotAccepted": "服务器没有接受该 API 密钥。请检查密钥，然后重试。",
  "error.backend.oauthTimedOut": "OAuth 端点 {origin} 没有及时响应。",
  "error.backend.oauthResponseTooLarge": "OAuth 端点 {origin} 返回的响应过大。",
  "error.backend.oauthResponseUnreadable": "无法读取 OAuth 端点 {origin} 的响应。",
  "error.backend.mcpOAuthPrivateEndpoint":
    "OAuth 端点 {origin} 位于专用网络，而该 MCP 服务器是公开的，因此未发送凭据。",
  "error.backend.sidebarFolderTooDeep": "文件夹最多只能有三层。",
  "error.backend.sidebarFolderMoveInvalid": "无法将此文件夹移到那里。",
  "error.backend.libraryFolderName": "文件夹名称必须为 1 到 {limit} 个字符。",
  "error.backend.libraryFolderLimit": "一台服务器最多可有 {limit} 个资料库文件夹。",
  "error.backend.libraryFolderFileLimit": "资料库文件夹中的文件过多。",
  "error.backend.libraryFolderTooDeep": "资料库文件夹最多只能有 {limit} 层。",
  "error.backend.libraryFolderGone": "该文件夹不存在或已被删除。",
  "error.backend.libraryFolderOtherAgent": "文件只能放入其所属助手的文件夹。",
  "error.backend.libraryFolderMoveInvalid": "无法将此文件夹移到那里。",
  "error.backend.dashboardCardLimit": "仪表板最多只能有 {limit} 张卡片。",
  "error.backend.dashboardCardGone": "卡片不存在或已被移除。",
  "error.backend.dashboardCardSize": "卡片不能使用这个尺寸。",
  "error.backend.dashboardChart": "卡片上的图表无效。",
  "error.backend.dashboardContent": "卡片标题或内容为空或过长。",
  "error.backend.dashboardRefresh": "自动更新需要一个命令，以及 10 秒到 1 天之间的间隔。",
  "error.backend.workflowFolderLimit": "一台服务器最多可有 {limit} 个工作流文件夹。",
  "error.backend.workflowFolderPlacementLimit": "文件夹中的工作流过多。",
  "error.backend.sharedPathIsFolder": "共享路径是文件夹，不是文件。",
  "error.backend.pathIsFolder": "此链接指向文件夹，而不是文件。请让助手提供文件夹中某个文件的链接。",
  "error.backend.steerRoutineRun": "自动化任务正在运行。你的消息会留在队列中，在该任务结束后开始处理。",
  "error.backend.approvalOwnerOnly": "只有服务器所有者可以批准该操作。",
  "error.backend.feedbackNeedsPhone":
    "只有 OpenBot 手机应用可以发送这份报告，因为它会附上手机的版本和支持日志。请在手机上打开此对话。如果在手机上也看到这条消息，请更新手机应用。",
  "error.backend.apiKeyListFailed": "OpenBot 无法读取已保存的 API 密钥。",
  "error.backend.apiKeySaveFailed": "OpenBot 无法保存 API 密钥，请重试。",
  "error.backend.apiKeySaving": "API 密钥正在保存中。",
  "error.backend.apiKeyAnswerUnreadable":
    "OpenBot 无法读取 API 密钥。请输入不超过 8,000 个字符的密钥，并选择谁可以使用它。",
  "error.backend.vaultItemSaving": "该保险库项目正在保存中。",
  "error.backend.browserProfileMissing": "该助手的浏览器配置文件已不存在。请在助手设置中选择其他配置文件。",
  "error.backend.browserProfileNotFound": "该浏览器配置文件已不存在。",
  "error.backend.browserProfileNameTaken": "已有同名的浏览器配置文件。",
  "error.backend.browserSessionInUse": "仍有标签页在使用该浏览器会话，请重试。",
  "error.backend.browserProfileLimit": "最多可以有 {limit} 个浏览器配置文件。",
  "error.backend.browserProxyNotFound": "此代理已不存在。",
  "error.backend.browserProxyAddressInvalid":
    "请输入代理地址，例如 socks5://host:1080 或 http://user:password@host:3128。",
  "error.backend.browserProxyLimit": "最多可以有 {limit} 个代理。",
  "error.backend.browserProxyTaken": "已存在使用此地址的代理。",
  "error.backend.browserProxyChanged": "此代理在你打开后已被更改。请重新查看，然后再试一次。",
  "error.backend.browserProxyUnreachable": "代理 {name} 没有响应，因此页面没有打开。",
  "error.backend.browserProxySignInRefused": "代理 {name} 拒绝了登录，因此页面没有打开。",
  "error.backend.browserSystemProxyFailed":
    "运行 OpenBot 的计算机设置中的代理没有响应或拒绝了连接，因此页面没有打开。请检查该计算机的代理设置。",
  "error.backend.browserSystemProxyOrSiteClosed":
    "网站或运行 OpenBot 的计算机设置中的代理没有应答就关闭了连接，因此页面没有打开。如果所有网站都打不开，请检查该计算机的代理设置。",
  "error.backend.browserProfileProxyOrSiteClosed":
    "网站或此浏览器配置文件的代理没有应答就关闭了连接，因此页面没有打开。如果所有网站都打不开，请检查该配置文件的代理。",
  "error.backend.browserProxyComputerUnreachable": "此配置文件使用的计算机没有响应，因此页面没有打开。",
  "error.backend.browserProxyMemberComputerOffline":
    "{name} 的计算机已离线，因此页面没有打开。请在那台计算机上打开 OpenBot。所有者或管理员也可以把此浏览器配置文件的代理改为“自动”。",
  "error.backend.browserProxyComputerOffline":
    "此配置文件使用的计算机已离线，因此页面没有打开。请在那台计算机上打开 OpenBot。所有者或管理员也可以把此浏览器配置文件的代理改为“自动”。",
  "error.backend.browserProxyComputerSiteNotFound":
    "此配置文件使用的计算机找不到此网站，因此页面没有打开。请检查地址。如果没有任何网站能打开，请检查那台计算机的互联网连接。",
  "error.backend.browserProxyComputerSiteNoAnswer":
    "此网站没有响应此配置文件使用的计算机，因此页面没有打开。请稍后再试。如果没有任何网站能打开，请检查那台计算机的互联网连接。",
  "error.backend.browserProxyComputerLocalAddress":
    "此配置文件使用的计算机只打开公共网站。它不打开本地网络上的地址，因此页面没有打开。",
  "error.backend.browserCertificateUntrusted": "此网站的安全证书不受信任，因此页面没有打开。",
  "error.backend.browserNoMemory": "该服务器内存几乎耗尽，浏览器现在无法打开标签页。请等其他助手结束后再试。",
  "error.backend.authWebPageRequired": "安全验证需要 HTTP/HTTPS。",
  "error.backend.mcpServerTemporaryFailure": "{host} 当前出现问题。请几分钟后再试。",
  "error.backend.mcpServerBlocksNetwork":
    "{host} 阻止了来自运行 OpenBot 的计算机所在网络的连接。重新登录没有用。请稍后再试，或换用其他网络。",
  "error.backend.mcpServerBearerKey":
    "此服务器使用 API 密钥，而不是登录。在“请求头”中，将键设为 Authorization，将值设为 Bearer、一个空格和你的 API 密钥。",
  "error.backend.threadNotFound": "该话题不可用。",
  "error.backend.threadStillRunning": "该话题仍在运行。请先停止它，然后重试。",
  "error.backend.threadArchived": "该话题已归档，请恢复后再发送消息。",
  "error.backend.threadTitleRequired": "请给话题起一个简短的标题。",
  "error.backend.threadOpenLimitReached": "该助手有 {count} 个未归档的话题。请归档一个话题，再启动或恢复其他话题。",
  "error.backend.threadRemoteUnsupported": "话题仅适用于本电脑上的助手。",
  "error.backend.branchSourceBusy": "请先停止当前回合，再为此聊天创建分支。",
  "error.backend.branchMessageNotFound": "只能从助手已完成的回答创建分支。",
  "error.backend.branchRemoteUnsupported": "分支仅适用于本电脑上的助手。",
  "error.backend.feedbackWithdrawRemoteUnsupported": "要删除此报告，请让助手删除它。",
  "error.backend.threadMoveRefused": "只有你单独发给该助手的消息才能在新话题中运行。",
  "error.backend.taskControlInvalid": "请提供你启动的任务的 taskId。消息还需要文本。",
  "error.backend.taskUnfinishedLimit": "该助手已有 {count} 个未完成的任务。请等其中一个结束后再启动新任务。",
  "error.backend.taskMessageFailed": "OpenBot 无法将消息发送给该任务，请稍后重试。",
  "error.backend.uiBlockActionRunning": "OpenBot 仍在执行此操作。请等待完成。",
  "error.backend.gmailDraftChanged": "OpenBot 显示草稿后草稿已更改，因此未发送。请让智能体再次显示。",
  "error.backend.gmailSendFailed": "Gmail 未发送草稿：{reason}",
  "error.backend.memorySourceSignedOut": "此助手尚未登录 {name}。请让用户在你的设置中重新登录。",
  "error.backend.webhookDomainInvalid": "请输入域名，例如 hooks.example.com。",
  "error.backend.webhookDomainUnreachable": "OpenBot 无法访问 https://{domain}。请检查 DNS 记录和 TLS 证书，然后重试。",
  "error.backend.webhookDomainNotForwarded":
    "{domain} 没有将 Webhook 请求原样发送到 hooks.openbot.run。请检查代理，然后重试。",
