### Fixed

- Stop the repeated "still waiting" updates when you ask an agent about a job while it waits for an
  event, such as the end of a long background job. Before, the agent continued again and again in the
  same chat before the event came. New work in that chat still continues as before. Update the server
  too, when your agent runs on a joined server.
