### Fixed

- A local MCP server that permits only one running copy now works when another Gemini, OpenCode,
  Copilot or Grok chat is idle but still holds it. OpenBot stops the idle copy and starts the server
  again, for an agent's tool call and for Test connection. The idle chat opens again at its next
  message.
- When a local MCP server stops during an agent's tool call, the agent now gets the server's own error
  text, as Test connection shows it. Before, it got only the advice to run the command in a terminal.
