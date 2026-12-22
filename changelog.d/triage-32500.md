### Changed

- A workflow that starts on a new email, a webhook or a chat message now handles each event. When a
  run is still open, the next event waits in line, and you see it under "Waiting" in "Runs". Before,
  the workflow dropped that event and showed nothing. A workflow with a GitHub trigger runs up to 10
  events at the same time. On a server, this needs the new version on the server.
- **Select "Skip the new event" again in the run settings of each workflow that must drop events while a run is open.**
