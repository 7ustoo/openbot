### Fixed

- In a WhatsApp group that answers only mentions, a new mention from a person who already has 2
  open requests now joins that person's newest waiting request in the group. Before, OpenBot refused
  it with a red cross and "Too many requests are waiting. Try again later.", and the agent never got
  it, also while the agent worked normally. The answer comes in the thread of the waiting request.
  Update the server too, when your agent runs on a joined server.
