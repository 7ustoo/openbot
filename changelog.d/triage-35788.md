### Fixed

- End a Cursor turn when a step stays open and sends nothing for 30 minutes. Before, a step that never
  ended kept the agent on "working" until you stopped it, and its next messages waited. Now the chat
  says that the step showed no progress for a long time, and the next message starts. Cursor sends no
  progress while a command or a subagent runs, so this also ends one that takes longer than 30
  minutes. A card that waits for your answer still keeps the turn open. On a joined server, the server
  must also be on this version.
- Show a Cursor question in the chat of the agent that asked it. Before, with more than one open Cursor
  chat, the question could show in a different agent's chat.
