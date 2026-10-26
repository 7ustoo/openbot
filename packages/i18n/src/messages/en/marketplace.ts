import { defineMessages } from "../../message";

export const messages = defineMessages("marketplace", {
  // The listing: categories, rows, and the words for each kind of listing.
  "marketplace.category.coding": "Coding",
  "marketplace.category.design": "Design",
  "marketplace.category.dataAnalytics": "Data & Analytics",
  "marketplace.category.documents": "Documents",
  "marketplace.category.productivity": "Productivity",
  "marketplace.category.research": "Research",
  "marketplace.category.automation": "Automation",
  "marketplace.category.other": "Other",
  "marketplace.loadFailed": "Could not load the marketplace.",
  "marketplace.loading.skills": "Loading skills",
  "marketplace.loading.agents": "Loading agents",
  "marketplace.noMatch.skills": "No skills match this search.",
  "marketplace.noMatch.agents": "No agents match this search.",
  "marketplace.loadMore": "Load more",
  "marketplace.version": "Version {version}",

  // The dialog frame: title, close and tabs.
  "marketplace.title": "Marketplace",
  "marketplace.close": "Close marketplace",
  "marketplace.kinds": "Marketplace content types",
  "marketplace.tab.agents": "Agents",
  "marketplace.tab.skills": "Skills",

  // A plugin link.
  "marketplace.plugins.missing": "This plugin is not in the OpenBot catalog.",

  // The agent page.
  "marketplace.agents.loadingDetail": "Loading agent details…",
  "marketplace.agents.skills": "Skills",
  "marketplace.agents.routines": "Routines",
  "marketplace.agents.routineActive": "Active",
  "marketplace.agents.routineInactive": "Inactive",

  // The skill page, and why Try is off.
  "marketplace.skill.loading": "Loading skill",
  "marketplace.skill.update": "Update skill",
  "marketplace.try.readFailed": "OpenBot could not read this agent's skills. Try again.",
  "marketplace.try.enable": "Enable this skill in agent settings to try it.",
  "marketplace.try.repair": "Repair this skill in agent settings to try it.",
  "marketplace.try.update": "Update this skill to try this version.",
  "marketplace.try.composerUnavailable": "The agent composer is unavailable.",

  // The Marketplace window. {name} is an agent, app or skill name. {count} is a number.
  "marketplace.open": "Open {name}",
  "marketplace.tab.apps": "Apps",
  "marketplace.crumbs.label": "Location",
  "marketplace.search.label": "Search the marketplace",
  "marketplace.search.placeholder": "Search",
  "marketplace.installs": { one: "{installs} install", other: "{installs} installs" },
  "marketplace.filter": "Filter",
  "marketplace.filter.on": "Filter: {filters}",
  "marketplace.filter.all": "All",
  "marketplace.filter.status": "Status",
  "marketplace.filter.category": "Category",
  "marketplace.filter.added": "Added",
  "marketplace.filter.notAdded": "Not added",
  "marketplace.filter.installed": "Installed",
  "marketplace.filter.notInstalled": "Not installed",
  "marketplace.filter.clear": "Clear filters",
  "marketplace.noMatch.apps": "No apps match this search.",
  "marketplace.noMatch.filters": "Nothing matches the filters.",
  "marketplace.noMatch.showAgents": { one: "Show {count} agent", other: "Show {count} agents" },
  "marketplace.noMatch.showApps": { one: "Show {count} app", other: "Show {count} apps" },
  "marketplace.noMatch.showSkills": { one: "Show {count} skill", other: "Show {count} skills" },
  "marketplace.empty.agents": "No agents are in the marketplace yet.",
  "marketplace.empty.apps": "No apps are in the marketplace yet.",
  "marketplace.empty.skills": "No skills are in the marketplace yet.",
  "marketplace.properties.agent": "About this agent",
  "marketplace.properties.skill": "About this skill",
  "marketplace.properties.creator": "Creator",
  "marketplace.properties.category": "Category",
  "marketplace.properties.version": "Version",
  "marketplace.properties.updated": "Updated",
  "marketplace.properties.installs": "Installs",

  // Agents.
  "marketplace.agent.add": "Add",
  "marketplace.agent.addNamed": "Add {name}",
  "marketplace.agent.addAgent": "Add agent",
  "marketplace.agent.added": "Added",
  "marketplace.agent.updateAvailable": "Update available",
  "marketplace.agent.update": "Update",
  "marketplace.agent.openChat": "Open chat",

  // Apps.
  "marketplace.app.connect": "Connect",
  "marketplace.app.reconnect": "Reconnect",
  "marketplace.app.connectNamed": "Connect {name}",
  "marketplace.app.reconnectNamed": "Reconnect {name}",
  "marketplace.app.connected": "Connected",
  "marketplace.app.attention": "Needs attention",
  "marketplace.app.notConnected": "Not connected",
  "marketplace.app.custom": "MCP server",
  "marketplace.app.githubTagline": "Repositories, issues and pull requests",
  "marketplace.app.onePasswordTagline": "Sign in to sites with logins you share",
  // The category row in the 1Password page's information.
  "marketplace.app.onePasswordCategory": "Login and Credential Management",
  "marketplace.app.yourApps": "Your apps",
  "marketplace.app.moreApps": "More apps",
  "marketplace.app.server": "Server",
  "marketplace.app.command": "Command",
  "marketplace.app.address": "Address",
  "marketplace.app.disconnect.title": "Disconnect",
  "marketplace.app.disconnect.description":
    "Remove {name} and its skills from this computer. You can connect it again later.",
  "marketplace.app.disconnect.action": "Disconnect",
  "marketplace.app.remove.title": "Remove server",
  "marketplace.app.remove.description": "Your agents can no longer use this server. Its settings are deleted.",
  "marketplace.app.remove.action": "Remove",
  "marketplace.app.remove.confirmTitle": "Remove {name}?",
  "marketplace.app.remove.keep": "Keep",

  "marketplace.plugin.cobrain.tagline": "Shared memory for your AI agents",
  "marketplace.plugin.cobrain.description":
    "Cobrain is a Markdown memory that every AI you connect can read and write. Agents load the context of a client or project before working, search past notes and decisions, and save what they learn so the next thread starts where the last one ended. Each user signs in to their own Cobrain account.",
  "marketplace.plugin.cobrain.app": "Read, search and write notes in your Cobrain brain over one MCP server.",
  "marketplace.plugin.cobrain.prompt.startSession": "Load my Cobrain context for this project before we start.",
  "marketplace.plugin.cobrain.prompt.searchDecision": "Search my Cobrain notes for what we decided about pricing.",
  "marketplace.plugin.cobrain.prompt.saveNote": "Save a note in Cobrain with what we did today and what is left.",
  "marketplace.plugin.appleApps.tagline": "Mail, Calendar and more on your Mac",
  "marketplace.plugin.appleApps.description":
    "Apple apps lets agents use Mail, Calendar, Contacts, Reminders, Notes, Messages and Safari on this Mac. It works on macOS only. OpenBot starts mcp-icloud, a community server that is not made by Apple or OpenBot. The server controls the apps through AppleScript, on this computer, and needs no account and no key. The first time an agent uses an app, macOS asks if OpenBot can control it. To change this later, open System Settings › Privacy & Security › Automation. Agents can send email and iMessages, and change or delete events, contacts and reminders, so review each write before you approve it. What the tools read, such as email text, goes to the model provider of the agent.",
  "marketplace.plugin.appleApps.app":
    "Mail, Calendar, Contacts, Reminders, Notes, Messages and Safari, over the local mcp-icloud server. Needs macOS and Automation access.",
  "marketplace.plugin.appleApps.prompt.unread": "Summarize my unread email in Apple Mail from today.",
  "marketplace.plugin.appleApps.prompt.today": "What is on my Apple Calendar today and tomorrow?",
  "marketplace.plugin.appleApps.prompt.schedule":
    "Find the latest email about the project meeting and add the meeting to my calendar.",
  "marketplace.plugin.vercel.tagline": "Deployments, build logs and projects",
  "marketplace.plugin.vercel.description":
    "Vercel lets agents list projects and recent deployments, read build and runtime logs, and find why a build failed. Each user signs in to their own Vercel account through the browser and chooses the teams that agents can use. In those teams, agents get the same rights as the user's account. They can also change environment variables, domains, DNS records and deployments, and buy domains.",
  "marketplace.plugin.vercel.app":
    "Projects, deployments, build logs, and runtime logs, over Vercel's MCP server with browser sign-in.",
  "marketplace.plugin.vercel.prompt.failedBuild": "Why did the last production deployment fail?",
  "marketplace.plugin.vercel.prompt.recentDeployments": "List the deployments from today and their status.",
  "marketplace.plugin.vercel.prompt.runtimeErrors": "Which routes had runtime errors in the last hour?",
  "marketplace.plugin.supabase.tagline": "Databases, logs and edge functions",
  "marketplace.plugin.supabase.description":
    "Supabase lets agents list projects, run SQL, read table schemas and logs, check security and performance advisors, manage edge functions and branches, and search the Supabase docs. Each user signs in to their own Supabase account through the browser and chooses an organization. Agents get full access: they can run SQL that changes or deletes data, apply migrations, deploy edge functions, and create or pause projects.",
  "marketplace.plugin.supabase.app":
    "Databases, logs, and edge functions, over Supabase's MCP server with browser sign-in.",
  "marketplace.plugin.supabase.prompt.projects": "Which projects are in my Supabase organization?",
  "marketplace.plugin.supabase.prompt.tables": "List the tables and columns of my Supabase database.",
  "marketplace.plugin.supabase.prompt.errors": "Which errors did my Supabase project log in the last hour?",
  "marketplace.plugin.obsidian.tagline": "Notes in your vault",
  "marketplace.plugin.obsidian.description":
    "Obsidian lets agents search, read and write the notes in your vault, so the vault can be their memory. The local server connects to the Local REST API plugin in the Obsidian app on this computer. The plugin's API key is passed to the local server as one environment variable. Keep Obsidian open while agents use it.",
  "marketplace.plugin.obsidian.app":
    "Note search, reading and editing, over a local MCP server with the Local REST API plugin key.",
  "marketplace.plugin.obsidian.prompt.recall": "What do my notes say about the decisions on this project?",
  "marketplace.plugin.obsidian.prompt.save": "Save this decision as a new note in my vault.",
  "marketplace.plugin.obsidian.prompt.log": "Add a summary of today's work to my Work log note.",
  "marketplace.plugin.obsidian.hint.apiKey":
    'In Obsidian, open Settings > Local REST API. Copy the API key and turn on "Enable non-encrypted (HTTP) server".',
    "Composio connects agents to Gmail, Slack, GitHub, and hundreds of other apps through one MCP server. Connect the apps you want in your Composio account, then paste its MCP URL and API key here.",
  // The connect form text of the catalog listings. Each English text is the catalog's own text, byte for byte.
  "marketplace.plugin.composio.hint.url": "The URL of an MCP server in your Composio account",
  "marketplace.plugin.composio.hint.apiKey": "Find it in your Composio account, in Settings > Sessions & API Key.",
  "marketplace.auth.apiKey": "API key",
  "marketplace.auth.personalApiKey": "Personal API key",
  "marketplace.auth.mcpUrl": "MCP URL",
  "marketplace.auth.createKey": "Create a key",
  // Skills. {label} is the install button text: an agent name, "All agents" or "2 agents".
  "marketplace.skill.installMenu.install": "Install",
  "marketplace.skill.installMenu.installNamed": "Install {name}",
  "marketplace.skill.installMenu.allAgents": "All agents",
  "marketplace.skill.installMenu.agents": { one: "{count} agent", other: "{count} agents" },
  "marketplace.skill.installMenu.here": "You're here",
  "marketplace.skill.installMenu.change": {
    one: "{label} has {name}. Change",
    other: "{label} have {name}. Change",
  },
  "marketplace.skill.doc": "SKILL.md",
  "marketplace.try.in": "Try in {name}",

  // Results that a screen reader hears. {agents} is a list of agent names.
  "marketplace.notice.agentAdded": "{name} added.",
  "marketplace.notice.agentUpdated": "{name} updated.",
  "marketplace.notice.appConnected": "{name} connected.",
  "marketplace.notice.appDisconnected": "{name} disconnected.",
  "marketplace.notice.serverRemoved": "{name} removed.",
  "marketplace.notice.skillInstalled": {
    one: "{name} installed on {count} agent.",
    other: "{name} installed on {count} agents.",
  },
  "marketplace.notice.skillRemoved": {
    one: "{name} removed from {count} agent.",
    other: "{name} removed from {count} agents.",
  },
  "marketplace.error.skillPartial": "{name} did not change on these agents: {agents}. {reason}",

  // Errors. {reason} is an error message. {failures} is a list of error messages.
  "marketplace.error.openLink": "Could not open the link.",
  "marketplace.error.copyLink": "Could not copy the link.",
  "marketplace.error.connectNoServer": "Select a local server to connect this app.",
  "marketplace.error.installNoServer": "Select a local server to install a plugin.",
  "marketplace.error.installNoAgent": "Choose an agent to install this plugin's skills.",
  "marketplace.error.installLocalOnHost":
    "Install {name} on the computer that runs these agents: its app runs its server on that computer.",
  "marketplace.error.installOnHost":
    "Install {name} on the computer that runs these agents: its app needs a browser sign-in.",
  "marketplace.error.appInvalid": "{name} cannot be added: {reason}",
  "marketplace.error.uninstallNoServer": "Select a local server to uninstall a plugin.",
  "marketplace.error.uninstallPartial": "Some of {name} could not be removed. {failures}",
  "marketplace.error.actionFailed": "Could not complete the marketplace action. Try again.",
  "marketplace.thisAgent": "this agent",
});
