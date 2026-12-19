import { defineMessages } from "../../../message";

export const messages = defineMessages("error.computerUse", {
  "error.computerUse.noAppToDrag": "This build of OpenBot has no application to drag.",
  "error.computerUse.helpWindowChanged": "The permission help window changed before the drag started.",
  "error.computerUse.noAppToShow": "This build of OpenBot has no application to show.",
  "error.computerUse.fastModel": "Use a Codex account with GPT Terra or a Claude account with Haiku.",
  "error.computerUse.assistantFailed": "The assistant could not complete this step. Try again.",
  "error.computerUse.findTarget":
    "Allow screen access to find that item. You can also move your pointer to it and say “Mark here”.",
  "error.computerUse.markPosition": "Choose a point on this display, outside the panel.",
  "error.computerUse.permissionRequest": "Review the system permission request. OpenBot stopped and cleared the queue.",
  "error.computerUse.queueFull": "The queue is full. Wait for a request to finish.",
  "error.computerUse.enable": "Enable Computer Use in OpenBot and allow screen access to control apps.",
  "error.computerUse.changed": "The target window changed. Tell me what to do next.",
  "error.computerUse.backgroundDrag": "I cannot drag in this window without moving your pointer. I stopped.",
  "error.computerUse.canvasChanged":
    "I could not verify the drawing. Keep the canvas in view and tell me what to do next.",
  "error.computerUse.limit": "I paused this task. Ask me to continue.",
  "error.computerUse.noDriver": "This computer has no Computer Use driver.",
  "error.computerUse.socketPathTooLong":
    "The Computer Use socket path is {length} characters, and this system allows {limit}.",
  "error.computerUse.socketDirectoryNotDirectory": "The Computer Use socket directory {path} is not a directory.",
  "error.computerUse.socketDirectoryOtherOwner": "The Computer Use socket directory {path} belongs to another user.",
  "error.computerUse.socketDirectoryShared": "The Computer Use socket directory {path} is open to other users.",
  "error.computerUse.socketNotReady": "It did not accept a connection in {seconds} seconds. {reason}",
  "error.computerUse.stoppedByUser":
    "The user stopped Computer Use for this agent. Do not use Computer Use again in this turn.",
});
