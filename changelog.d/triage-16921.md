### Fixed

- Telegram messages that people send during a restart of OpenBot or a short loss of the connection are no
  longer lost. OpenBot gets them when it connects again within about 10 minutes, and it answers the ones
  that mention it.
- When OpenBot was off or not connected for longer, an agent that reads a Telegram chat now knows for
  which time messages can be missing. Before, it could say that nobody wrote. The missing messages are
  still in Telegram. On a joined server, the server must also be on the new version.
