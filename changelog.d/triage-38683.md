### Fixed

- "Branch from here" no longer makes new copies of the files in the chat, so a branch of a chat with
  many files does not fill the disk. A file is deleted only when no chat uses it. Copies that earlier
  versions made stay: you can delete them in the Library.
- Open on a chat file now opens a copy in `OpenBot/Downloads/Opened`. A save in the other app does not
  make the file unavailable in the chat, and the next Open shows your saved edit. To send the edited
  file to the agent, attach it.
