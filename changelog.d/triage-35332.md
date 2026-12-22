### Fixed

- A message that you send in a side thread stays in that thread when the agent cannot start work on
  it, for example when the provider session does not open. The thread shows why, and Retry sends
  the same message again. Before, the message went out of view with its text, and the error showed
  in the main chat. On a joined server, Retry also needs the new version on the server.
