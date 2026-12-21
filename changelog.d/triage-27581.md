### Fixed

- An agent on OpenRouter or Pi that sends the same failed step again and again now stops after 5
  tries, and the chat says why. Before, the turn could repeat the step for hours and use many tokens.
  Agents on OpenCode, Gemini and other ACP providers already stopped in this case. Update the server
  too, when your agents run on a joined server.
