# Computer Use and remote desktop

## Read selected text aloud

Turn on Read selected text aloud in Settings > Keyboard. Select text in an app and click
the speaker. The pop-up expands to show a waveform and a Stop reading button.
The waveform follows the speech volume. The pop-up contracts and closes when reading
stops. If you use Reduce Motion, the size changes without an animation.
You can scroll, move a window, select other text or switch apps or workspaces while OpenBot reads
the original text. The player stays in place. Drag the waveform to move it. Close
hides the player for the rest of the reading. The shortcut can still stop it.

Click the gear to open Read selected text aloud in Keyboard settings. The pop-up closes
and playback continues. You can change the shortcut, select one of ten local voices and
set the speed from 0.75× to 2×. A speed change takes effect immediately. A voice change
starts the current part again. A part can contain several short sentences.

The reader starts with the speed and local voice in Voice settings. When you change
either value, OpenBot saves both choices on this computer for selected text only.
The controls do not change how OpenBot reads chat replies.

You can also press Option+Shift+R on Mac or Alt+Shift+R on Windows
and Linux to start or stop reading. OpenBot saves this setting on the computer. It works
with a local or joined workspace. The active server has no role in the request.

The main process checks selection ranges and bounds with macOS Accessibility or Windows
UI Automation. On X11 it checks for changes to the primary selection and for text formats.
The pop-up appears near the selection or the pointer. It does not take focus.
On desktops that cannot place a window above other apps, use the shortcut. Some apps
do not expose the selected text or its position.

`DesktopShortcut` registers each global shortcut. Only the main window can configure
`SelectionSpeech`, request audio for an active reading, send its volume or report its end.
Only the current pop-up can send its width or an action for the visible state. It can
start or stop reading, open settings or close. It receives a state ID, the reading and
closing states, the position of the small pop-up inside the player and the volume
from the speech meter. It never receives the selected text or audio.
The main window stops sending levels when the pop-up closes.

Only a click on Read aloud or the global shortcut starts a text request. For a click,
the main process checks that the selection still matches the pop-up. OpenBot does not
simulate Copy or read the regular clipboard. You can select up to 100,000 characters
(measured in UTF-16 code units). For a longer selection, OpenBot asks you to select less text.
OpenBot masks secrets and detects the language. If the language is unsupported, the
reader stops and shows a message.
If the model is missing, OpenBot downloads and verifies Supertonic 3 before it sends the
text to the main window.

OpenBot starts playback as soon as the first part is ready. It groups short sentences
and divides long ones at punctuation or spaces where possible. It prepares one part at
a time until it has about 12 seconds of playback in the queue at the selected speed.
OpenBot shortens the silence at the start and end of each part. At 2× speed, the model
uses the same five denoising steps as the start of a voice reply. OpenBot discards the
audio for each part after playback.

Each `selectionSpeech.speak` request must have the active reading ID. The main process uses
the selected voice, the detected language and `VoiceSpeechService.speakLocal`. A voice
change cancels pending requests and assigns a new reading ID. The window discards
queued audio and uses the text that remains in memory.
The chat voice provider and voice server settings have no effect on the reader.
Stop reading or a second shortcut press cancels pending speech. Editing a shortcut leaves
the current reading active. The app stops reading and checking the selection when the
computer sleeps or the feature is off. On macOS and Windows it also stops on screen lock.

Run `bun scripts/selection-speech-e2e.ts --allow-mutations` with the development app open.
If both default shortcuts are free, add `--swap-shortcuts` to exchange the two global
shortcuts and check Reset all.
On a Mac with the local speech runtime, add `--mac-selection`.
The app needs Accessibility access. The test process needs permission
to send keyboard events. The test selects text in a separate test window. It checks the
pop-up, the waveform, the settings link, the shortcut, all stop controls, focus and the
clipboard change count. It scrolls the source, moves its window and changes the
selection while the original text plays. It changes the speed and voice during playback
and checks the saved choices after a reload. It starts and stops a 100,000-character selection, checks
that a longer selection does not play and reads a list of short lines to the end.
It mutes the test audio after the meter.
With `--cloud-replies`, the test selects ElevenLabs for replies. Use a development profile
without an ElevenLabs API key. The test restores the voice and shortcut settings and writes
`.openbot-build/selection-speech/report.json`.
Use `--service=test-client` for the joined desktop. The report then goes to
`.openbot-build/selection-speech-joined/report.json`.

Run `bun run test:voice-speech --fresh-model` to test the first download in a temporary
directory. The test changes the chat voice provider during the download and checks
that a second reading reuses the model.

## Ask about the screen

The desktop shortcut and menus start `ScreenAskWindowController` in the main process. It uses
`ScreenCapturer` to get one frame of the display under the pointer. This action does not start
the Computer Use driver or send input to the other app. Only the main frame of the current
selection window can take the image from the controller, and it can take it only once.
The selector uses native pixels for a frame of up to 8,847,360 pixels and a PNG up to 20 MiB.
Larger frames use the size limit of the screen capture tool.

The renderer finds flat areas and text lines in a smaller copy. A user can also draw, move, or
resize a rectangle. The renderer maps the rectangle to image pixels and rounds the edges inward.
The editor records marks in the coordinate system of the original picture. The preview and the
PNG use the same drawing code. Solid covers replace the pixels after the other marks. The thumbnail
comes from the finished PNG canvas. The first message includes the crop as a normal attachment.
Later questions use the same main chat without another capture.

The main renderer supplies the available agents and indicates which ones show their main chat.
When the Agent Dock can show the main chat on that display, it opens the chat. The dock uses
the attachment preview of the current server, including when you open the chat again.
An agent can appear in the dock for this chat without a change to the saved agents. A different
open chat, a side thread, a search result, or an unavailable dock keeps the reply in a floating
window. **Open main chat** shows the main thread in OpenBot.

The main renderer sends messages to the floating window from the first question onward. It uses
the delivery ID that the chat stores. If the main chat shows older messages, the renderer reads
the latest page separately. The main process checks the sender window and the chat target.
Closing the window ends the subscription. A server change closes the window and clears the draft.
A display change, screen lock, or sleep clears the draft and closes the window. If a send is in
progress, the window stays hidden until the send finishes. It then closes without opening the reply.
If the selector loses focus before the user presses Send, the window closes immediately. The main
process can restore only the question text for the same server and agent for 60 seconds.
If the selector loses focus during a send, the window stays hidden until delivery.
The desktop client uses the existing message and attachment operations on a joined server.

The default shortcut is Option+Space on Mac and Alt+Q on Windows and Linux.
The development app adds Shift to each default so that it can run alongside the installed app.

On a Mac, the first selection after Screen Recording access shows a centered card. It explains
which part of the screen the agent receives and lets the user change the shortcut. The user
can drag outside the card or choose **Select an area** to clear the center. The desktop profile records
that the card appeared only after the selector opens. A failed capture does not count.
The card stays hidden when the shortcut is off. Only the current selection window can
preview a shortcut. When it closes, the controller restores the workspace shortcut.
Settings > Keyboard uses the same recorder and device preferences as the other shortcuts.
The recorder pauses both global shortcuts while it listens for keys. The main process accepts
only supported keys and modifiers. It builds the Electron accelerator itself. The renderer
saves a new shortcut after successful registration. Turning it off keeps the selected keys.
If a default screen shortcut is in use, **Reset all** keeps the previous binding for that
action and resets the other shortcuts. The OpenBot icon in the Mac menu bar shows the active
shortcuts beside **Ask about the screen** and **Glide**.
Both menu actions work with their shortcut off. Area selection keeps the foreground app in place for capture.
When a remote user or an agent controls the computer, the stop actions stay at the top.

On macOS, Electron can register the same shortcut in several processes. Each OpenBot instance
therefore holds a nonblocking exclusive lock for its shortcut in the user’s temporary directory.
The empty file name contains a hash of the accelerator. The system releases the lock when the
file closes or the process exits. Other apps can still use the same shortcut on macOS.

To test a change, open an agent chat in a development profile and run
`bun scripts/screen-ask-shortcut-e2e.ts --allow-mutations`. The test restores the preferences.
Use `--quick` for the Glide shortcut. For the area shortcut on Mac, add `--menu-bar` to open the selector from the native menu with the shortcut off.
This check needs the menu bar icon, Accessibility access for the test process and Screen Recording
access for the app. It cancels the selection without saving or sending the image.
Use `--service=test-client` for the joined client. Add `--default-in-use` if a second instance
holds the default and the test client uses a custom shortcut. The test then checks that
Reset keeps the previous shortcut. Reports go to `.openbot-build/screen-ask-shortcut-<service>/`
or `.openbot-build/screen-mode-shortcut-<service>/`.

To check the crop and delivery, start `bun run dev:test-client` and select a test agent on the
local host. Run `bun scripts/screen-ask-e2e.ts --agent=<id> --allow-mutations` for the host.
Add `--service=test-client` to run it from the joined desktop. Each run sends two questions about
a generated calendar. It checks the dock preview, a drawn arrow, and all covered pixels in the saved image.
It also checks the cleanup of unused attachments after a retry and a rejected send.
It does not capture the desktop. The reports go to `.openbot-build/screen-ask-e2e/` and
`.openbot-build/screen-ask-joined-e2e/`.

### Glide

The **Glide** global shortcut, app menu and chat menu open the same OpenBot helper.
Press Control+Space on Mac or Ctrl+Space on Windows and Linux to open or close Glide.
The development app adds Option on Mac and Alt on Windows and Linux.
The main process selects the display under the pointer and the active server.
A `quick` launch contains a `GlideWorkspace` with the server ID and name, shortcut and
Glide settings. It contains no agents, chat or picture. A change of agent does not
affect Glide. A change of server ends the session. With no agents, the main window
can still configure Glide. The separate area selector needs an agent for the chat.

**Settings > Glide** contains the global shortcut and a separate push-to-talk key.
The Keyboard tab checks the global shortcut for conflicts. **Reset all** leaves it
unchanged. The push-to-talk key uses `openbot:glide-talk-key` in this computer's
local storage. The toolbar listens for that key only while it has focus in
push-to-talk mode. The chat voice key has its own setting.

On Mac, the settings page also shows Screen Recording, Accessibility and Microphone
permissions. The renderer saves the other settings in `openbot:glide-preferences`
and sends them in the `glide` field of `screenAsk.configure`.

- **Input mode** can be open microphone, push to talk, typing or muted.
  The default is open microphone. A previous `microphone: false` keeps the microphone off.
- **Share the screen** is on by default. The main process accepts the saved choice as
  approval. `setIncludeScreen` waits for the panel to appear before it checks.
- **Replies on the screen** sets the text size and color when the model gives none.
- **Model** can be automatic or an available Codex or Claude model that accepts pictures.
  Automatic uses Claude Sonnet 5.6 when Claude is available on the host and lists it. If not, it
  uses the host's starting model selection with this list. Glide runs each model with low effort
  when the model has it. Sonnet 5.6 always thinks, so thinking cannot be off. Previous preferences
  for an agent are ignored. The old model value `"agent"` becomes automatic.
  An unavailable explicit choice gives an error. It cannot change the active chat model.
- **Fast mode** is on by default. A Codex model must offer the Fast tier to use it.
  Glide sends `fastMode` with each preparation and step.

On Mac, the main process keeps one empty helper ready. It can move that helper to the
display under the pointer when Glide opens. Only the active window can control the session.
The waiting window can request its own launch data. It receives the data only when it
becomes active. When you close Glide, the session ends and the toolbar moves back to
the top edge. The window loses screen access and the microphone stops at the start of
the animation. If you open Glide again before the animation ends, it reverses direction.
Glide can use the same window for a new session until the next empty window is ready.
It starts with the saved settings and an empty draft. A screen lock, a server change or
an app shutdown closes the window immediately.

The toolbar opens from the top edge of the display. On Mac, the window starts at that edge.
The controls stay below the menu bar. The transparent strip above them passes pointer
events to the menu bar. Only the area below the strip counts as the panel when Glide
places a reply, checks a target or masks the panel in a screen image.
With Reduce Motion on, the controls appear and disappear at once. The toolbar is 36 px high.
While Glide listens with an open microphone, it is 136 px wide and shows only the microphone,
a short waveform and Close. Mute opens the full toolbar with the choice of open microphone or
push to talk. Push to talk and typing mode always use the full toolbar. During a start, the
waveform pulses. The toolbar shows "Connecting…" only if the start takes more than 700 ms.
During work, the toolbar shrinks to a moving shape, the title of the current step and Stop.
Its width follows each new title. A long title ends with an ellipsis. The shape and the title
are the microphone button, so the user can mute or hold to talk during work. When the user
speaks, the waveform replaces the title. After the work, the toolbar goes back to its
listening width. It has no completed state and no step count. Work of less than 240 ms does not
change the width. The toolbar has its full width for a permission request, an error and typing mode.
With Reduce Motion on, the width changes at once and the shape does not move.
The waveform stays on during transcription and pulses if this takes longer than a moment.
The transcription status is text for screen readers only.
In typing mode, a second bubble below the toolbar holds a text field and the microphone stays
off. The window grows by 44 px for the bubble and the gap. It returns to its previous size after
the bubble closes. Permission requests and errors appear between the toolbar and the bubble.
Sending text keeps the field open. The microphone button closes the field and starts the
microphone. Typing is available only as a start option. In voice mode, the panel does not show
the words of the user.
The other controls clear drawings and replies, and stop work or close Glide. One button does both:
it is Stop during transcription and work, and Close when Glide is idle. The panel has no
control for screen access: the `screen` preference in Settings > Glide sets it for each session.
If the user turns off that preference while a session has access, the main process closes Glide.

Without saved screen access, the main process prepares an empty drawing window when
Electron shows the quick panel. This does not open a model session or start capture. The drawing window
loads the appearance settings, pointer and drawing code. The other helper windows
also load the interactive controls. The panel shows that it received a request
before it waits for the main process. It keeps the draft if the request fails.

If the workspace has no Glide preferences, only the focused control can ask for access. A native
dialog names Glide, the display and the server. Cancel is the default. Each step can capture the display, including during an observation
loop. It masks the control and sends a resized JPEG with the request. The main process checks the
active session before using an image or issuing input. Turning off the preference, closing the window,
a change of display or server, screen lock and sleep end the session. Pending confirmations expire
after one minute. Stop cancels only this control's work. A separate transparent window draws
the replies and marks. It receives no mouse input or confirmation identifiers. For each visible
reply the main process sends the panel bounds and the work area relative to the display.
The renderer measures the complete text and tries the available sides of the target. It gives priority
to keeping the panel, the target and other marks clear, in that order. It updates the position
when a mark moves, the size of the text changes or the panel opens a field or a confirmation.
A general reply is a second pill below the panel. It grows out of the bottom edge of the panel,
changes its size for the next reply and goes back into the panel when the reply ends
(`screen-reply-morph.ts`). With Reduce Motion on, or while the panel shows a menu, an error or a
confirmation, it opens and closes at once. The drawing window stays for 400 ms after its last
content, so the pill can close. A reply that has a position stays beside its target and does not
use this pill. A reply without a color uses the current theme.

The model writes a reply as a short text message: the answer first, no status, offers or warnings,
and one line for each item. It names its subject, says who asks a question that is on the screen, and
answers small talk without the screen. The renderer puts each line on its own row, makes a name before a colon
bold, and splits a line of more than 100 characters into sentences. A reply with several lines or
more than 160 characters always uses the pill below the panel, unless the user asks for a position,
points at an item or gets a drawing. The renderer keeps the text at 14 px or more. Only when no
place on the display fits the text, it goes down to 10 px.

The optional `replyPosition` in a model decision can specify a mark ID, a point or area
to keep clear (`near`), or a requested center (`at`). The client converts canvas pixels
to coordinates from 0 to 1,000 on each axis. A local position request takes priority.
A reply can follow a mark by ID until the user removes that mark. The client can move or
hide the reply without another model request. Hiding it also suppresses a late answer
to the current request. The desktop uses the same decision format on a joined server.
A decision without a position still works. Panel bounds, the work area and the position
of the last reply stay on the desktop.
Without a screen picture, the model draws on a virtual canvas. Its short side is
1,000 units. The long side uses the display aspect ratio rounded to the nearest tenth.
This keeps a sketch close to its intended proportions on wide and tall displays.

The client handles explicit English overlay requests for simple shapes, labels,
rows and flows. It can move, rename or recolor an unambiguous shape. It checks the
coordinates, the control panel area, the number of marks and the text before it
draws. A request to change a document still uses the app control path. With screen
access off, the client omits the positions of local marks from later model requests.

For a request such as “Circle this and compare it with the goal”, the desktop
shows a provisional mark at the selected point. It gives the model the point in
image pixels and a picture of the display. This request permits a reply or a
question only. A change of window or access, Clear or Stop removes the preview.
The model cannot send app input through this path.

With screen access on, a direct question such as “What does this button do?” uses the
same path without adding a mark. A target area from the model must contain the selected
point. Otherwise the desktop uses the point.

For screen questions, the desktop samples color changes in the current picture. It groups
nearby edges into at most 64 rectangles. The renderer uses them to avoid text, charts
and controls. It can move a corner reply a short distance to keep a label clear.
A circle around a selected value can fit the detected area. These checks use no extra
capture. The rectangles stay on the desktop and do not enter the model prompt.

The desktop can show a complete text answer from the provider stream before the turn ends.
It waits for a valid decision with mode `done` and checks the text for secrets.
It does not display partial JSON, a pending question or a proposed action as an answer.
The renderer reserves space for the full reply and fades it in line by line. The last
line starts after less than 240 ms. With reduced motion on, it shows all the text at once. The final decision controls what stays on the screen.

For an overlay request, the desktop can show a preview before the final answer.
The host closes each complete list of marks, checks it for secrets and decodes it
with the same limits as the final answer. It rejects duplicate IDs, pointers,
actions and document edits. The preview cannot send input or change the session
history. Stop or a failed answer restores the last complete drawing. Clear, a
correction or a change of window discards the preview. Only the complete answer
can change the saved drawing for this session. A provider that sends only the
final structured answer still works.

`ScreenAssistant` keeps a short history in memory. It asks for one decision at a time.
With an open microphone, the quick panel keeps the stream open during work and transcription.
At the end of each phrase, the renderer starts the next recorder on the same stream.
In push-to-talk mode, the renderer starts capture on press. Release ends the recording
and stops the stream. A hold shorter than 300 ms, loss of focus or a cancelled press
discards the current recording. The transcription queue belongs to the session. It can
finish the previous recording after the microphone stops. Typing clears pending audio.
It transcribes one recording at a time and holds up to 12 more recordings in memory.
Stop invalidates the transcription results and starts a fresh recording if the microphone
is on. Mute and Close also release the stream. A new approval prompt also clears pending
speech so that an earlier recording cannot approve the action.
With screen control on, the quick panel sends the start, pause and cancellation of
each phrase with a local ID. It cannot supply coordinates. At each pause the main
process replaces the position for that ID with the current mouse position. It
consumes the position when it gets the transcript. A position expires after
30 seconds. If the position is missing, a spoken “here” cannot use a later position.
The client refreshes its local observation at the pause. It sends no speculative
requests to the model.
The quick panel accepts up to 12 more typed or spoken requests during work. The client
redacts and queues the text in memory. It runs one request at a time in submission order.
“Clear the queue” removes only waiting requests. Stop or Escape in
the active panel cancels the current request and clears the queue. An explicit correction
such as “Actually, choose blue” replaces the task. Instructions during Watch steer it.
Other speech does not wait for the end of the task. If the model is still deciding, the client
cancels that decision and asks again with the new words as `update`. During input, the client
finishes the current step and adds the words to the next decision. The model answers with `update`
set to `ignored` for background speech, `added` for more detail or `replaced` for a new task.
With `ignored`, the old request continues in the same answer. Speech can cancel at most two
decisions in a row. More speech waits for the next step, so a noisy room cannot stop the work.
A spoken Undo stops the work and removes the drawing in progress. Typed requests, words for later
such as “Then…”, local commands and requests with a marked spot stay in the queue in order.
A local replacement drawing can appear while the previous provider request closes.
Other work waits for cancellation to finish.
A confirmation holds the queue. After approval, the client checks the target, sends the
approved action once and asks for the visible result without permitting input. A refusal,
a timeout, a question, a failure or a change of access clears the queue.
Speech can answer a confirmation. `screen-assistant-approval.ts` recognizes short answers such as
“Yes”, “Yes, I approve” and “Don't send it” in 18 languages without a model call. A verb such as
“send” counts only when it is in the text of the confirmation, so “send it” cannot approve a deletion.
Other speech goes to the model in a text request with only the confirmation text and the spoken words.
The request has no picture and no window text. The model answers with `approve`, `refuse`, `ignore`
or `continue`. `approve` runs the action that the client holds, not a new one. `continue` drops the
action and plans again with the new words. With `ignore` or a failed request, the confirmation stays.
Speech from before the confirmation cannot answer it. Push to talk also works during a confirmation.
When the driver blocks a system permission prompt, the panel asks the user to review it.
When the input check identifies SecurityAgent as the front window, the client stops
before it takes a picture for that decision.

When a user asks the assistant to draw or take notes as they speak, the model can return
`follow`. The client waits for speech without a new model request. It groups adjacent
speech requests in the queue, including speech that arrived before the first answer.
It keeps the original request. A spoken command such as “Mark here” adds a mark in
order and lets the user continue. Stop, a typed request or a confirmation ends this mode.
With screen access and Computer Use, exact English commands for arrow keys, scrolling,
tab changes, zoom and undo run on the client. A request can include up to 24 navigation
keys. For Tab, Shift+Tab, Page Up, Page Down, Home or End, start with “Press” or “Hit”.
For example, say “Press Tab twice, then Shift+Tab”. A scroll targets the mouse position inside
the front window or the center of the visible part of that window. The client rejects
positions behind the panel. For consecutive scrolls in the same window, it can reuse
the driver image width for one second. A different action, a new element read or a
change in the target cancels reuse. On Mac, Mos 3 can reverse the wheel input that
the driver sends. A local check reads its reverse setting for the target app and
returns one boolean. With reversal on, the driver uses the foreground wheel path
and the opposite direction. This keeps the correction out of Accessibility actions.
Local commands use the same queue, Stop and window checks as model actions. After dictation, the assistant can
answer “Can you hear me?”, show or hide its pointer, clear a drawing and change the size
or color of a reply. It prepares the drawing window when the user opens the microphone
or text field. Preparation alone gives no access to the display or to input.

After the user allows screen control, the desktop can check for changes between tasks.
This requires the local Computer Use driver. On Mac, Screen Recording permission must
already be active. A Wayland session uses only requested captures to avoid repeated
portal prompts. A single worker checks the front window and captures the selected
display. It masks the panel and keeps one changed image in memory. It clears replaced
and duplicate pixel buffers. It waits 140 ms after a change. On a static screen it
increases the delay to 720 ms. A request can reuse an image checked in the last 180 ms
when the window and panel have not changed. Input invalidates the image.
Stop, a change of access or closing the panel clears the buffer. A late capture cannot
restore it. With access still on, the next request can start the checks again.
These checks make no model requests. Only an active task can send an image.
The Mac capture path scales the image to at most 1440 pixels on its longer side
with Core Graphics on a worker thread. Area capture keeps its original resolution.

For “Mark here”, the client reads the mouse position once at submission. It converts the
position from desktop coordinates to a position on the selected display. It accepts a pair
of percentages or logical pixels from the top left. It rejects positions outside the
display or behind the panel. “Circle it” and “Draw an arrow there” use the preceding mark
when the request runs. The client draws a dot or ring at its center, or an arrow with its
tip at that position. It keeps local positions out of model requests while screen access is off.
“Undo the last mark” removes one drawing. “Hide your pointer” leaves the drawings in place.
An answer that arrives after Clear cannot restore the old drawing or reply.

When a request says “this”, “that”, “these”, “those”, “here” or “there” and screen
access is on, Glide reads the mouse position once: at the end of speech for a spoken
request, and at submission for a typed request. A position behind the panel or outside
the display is dropped. Each step of that task sends it as `userPointer` in canvas pixels,
with a rule that “this” and “that” mean the item under it. A request without these words
does not read the mouse. “Click this” uses the Glide pointer when Glide shows one, and the
mouse position otherwise. “Click it”, “click that” and “click there” use only the Glide
pointer and fail when it is gone, so a lost pointer never becomes a click at the mouse.
`scripts/screen-assistant-user-pointer-e2e.ts` covers these rules.

On Mac, the client first looks for a named button in the front window through
Accessibility. It checks the process, window, title, bounds and element counts. It uses
an exact, unique label and a visible, enabled button that supports a press. It can
point locally and can click a short list of common controls such as Search and Help.
The label list stays on the client. A missing match does not prove a control is absent.
When a model must locate a control, the client sends one current image with screen
access on. It accepts only one pointer position or a question. Codex can send a short array.
Claude uses a structured mark. The client chooses the drawing and color from the request.
It does not ask the driver to move or click the mouse. If it can inspect the front window,
it checks that window again before it draws. A missing target or a change of window stops the queue.
If the model asks which target to mark, the next answer goes to the same position lookup.
For example, “Left” selects a target without a key press. The client keeps the requested
shape and color. It checks the original window before sending the new picture.

With local screen observation active, the client can follow a unique pointer target
as it moves. It compares a small image of the target and samples of its surroundings.
It uses the bounds of a known button to include its label. A change of window, an
ambiguous match or a large change in the picture stops tracking. On Mac the drawing
window uses content protection during screen control so the display capture does
not include Glide’s own pointer. The observer never sends input.

Each “Click it” command needs a fresh check. For a supported native button, the
client matches the current picture with the button name and position. It checks
the Accessibility token again at input. For an image target it gives the model
the pointer position on the new picture. The result must refer to the same target.
A pending click without a native button also needs an unchanged image at that
position when the user approves it.

A model can request a new observation after an action. For a request to watch a change, the model can return `watch`. The client
then samples the display while it waits for the next decision. For an observation without
an action, it compares frame checksums locally. A change during the previous decision can
start the next observation immediately. An explicit delay from the model still applies.
On a static display the first checks are 90, 180 and 360 ms apart. Later checks are 550 ms
apart. After about 10 seconds without a change it asks the model again. It keeps up to three different
thumbnails and places them below the next current frame. The main process uses only the
current frame dimensions for coordinates. It clears the images on interruption and when the
task ends. A task pauses after 48 steps. Timed repetitions allow only direction keys
and the repeat transform shortcut. A new picture from the local checks can wake Watch
early. The client clears the Watch history at the end of the task.
The main process checks each action against a fixed schema and verifies the target window
before it sends input to the local Computer Use driver. The model must request confirmation
for the final step that sends, posts, pays, installs, shares or permanently deletes. The steps that
prepare it need no confirmation. The main process also checks the action, its summary, the request and
the name of a recognized button. It adds that name to the confirmation text when the summary does not
contain it. If a plan mixes such a step with other actions, the client asks the model for one action at
a time. A plain Delete key with `undoable: true`, for content that Undo restores, needs no confirmation.
These checks cannot identify the effect of every control in a third-party app.

To visit a website, the model returns an `open` action with an `https` address and no user name
or password. The client sends the address to `ExternalLinkOpener.open`. It uses the browser in
Settings or the system default. The next step checks the screen before the model reports success.
The driver's `launch_app` with `urls` can leave the new tab in the background.

With screen control on, the desktop checks the browser name in a direct request such as
“Open the board in Firefox”. If it matches, the prompt tells the model that `open` uses that
browser. The client sends no list of browsers or application paths. After a short affirmative
answer to a question about the site, the client checks the browser name again. If another app
is in front and the model ends the request without an action, Glide asks it to check the request
once more. The same permission and address checks apply. This check never repeats an action.

One decision can contain up to 12 independent actions in order. The panel shows the
current action and the total. If the next action depends on a change, the model must ask
for a new observation. For direct clicks, the client can get the window image width while
the model finds the targets. It can group adjacent requests to click different controls
from the same input source. It uses only requests already waiting when the prompt is ready.
There is no delay to collect more. Before a waiting click starts, the client checks that
its request is still in the queue. New requests cannot replace a cancelled click in a plan.
If the targets depend on each other, the model can return `continue` with no input. The
client then asks for the first click alone. A missing target stops the queue.

A direct click needs the driver image width of the window. The client keeps the last width
for 30 seconds while the window keeps its process, window ID, title and bounds, and Stop
clears it. The driver keeps the screenshot scale of its own session, and a read without a
screenshot keeps that scale while the window size stays the same. When the driver refuses a
click because its session has no screenshot of the window, the client reads the width once,
checks the window again and sends the click again. A kept width saves one screenshot, about
100 ms, on each click. `bun scripts/glide-click-timing-e2e.ts` measures this in TextEdit
and writes `.openbot-build/glide-click-timing/report.json`.

After each action, the driver can watch the desktop events for a new window, a menu or a
focus change. The pinned driver is 0.78.0, and the client also supports 0.82. On 0.82 this
watch ends when the events stop, after about 100 ms when nothing changes. The client asks
for this watch only when another action follows in the same plan, and not before typed text
or a key that follows a plain click, typed text or a key (`inputFollowsInOrder`). Cmd or
Ctrl with L, T, N or F keeps the watch, so that the driver sees the address bar suggestion
window before the next text. Each window check before the next action still stops the plan
when a new window or title appears.

Keyboard input can follow a window change that the plan itself causes
(`keyboardFollow`). After Cmd or Ctrl with L, T, N or F, the next typed text or key goes
to the front window when it is from the same app: the new tab, the new document or the
address bar suggestions. After typed text, the next text or key accepts a title change of
the same window, or an untitled window of the same app whose corner is inside it, such as
an autocomplete list. The plan continues in the window that the client used last. A click
still needs the window of the observation, and other keys, such as Cmd+S, still stop at a
new window or sheet.

From cua-driver 0.82, which is not the pinned driver, foreground `type_text` sends the text
in chunks of at most 16 UTF-16 units and checks the desktop before each chunk. When the
target app opens a window between two chunks, such as the Chrome address bar suggestions,
the driver stops with `input interrupted: desktop changed after target validation`, and the
first chunks stay typed. The client sends text after Cmd or Ctrl with L, T, N or F in two
calls: the first chunk, then the rest. A text of one chunk sends no key when it is
interrupted, so the client sends it again, at most two more times. Each foreground call into
a browser activates it, waits for the front to settle and reads the field back, so the
second call adds about 2 s in Chrome. `bun scripts/glide-input-wait-e2e.ts` compares the
previous rule with this rule in TextEdit and Chrome and writes
`.openbot-build/glide-input-wait/report.json`.

On Mac, a direct request can name a sequence of different local controls such as
“Click Preview, then click Search”. The client checks the entire list before the first
click. While the user speaks, an idle client with screen access can check for
common buttons in the active window. The result belongs to one phrase. It expires
after 3 seconds. A change of window invalidates the result. The pointer can show
the target while the client verifies it. Each name must refer to one visible,
enabled button on the local list. The client
checks the window, position and a fresh Accessibility token before each click. It stops
if a target moves. A request to draw a box or ellipse around a named button on the
overlay can use its verified bounds without a model request. This sends no input.

For other sequences of two or more recognized buttons, the client can send numbered center positions
in screen order with the picture. The model selects the numbers in the requested order.
The client rejects missing, repeated and out-of-range numbers. It also checks the order
against the requested names before sending any input. The Accessibility labels, tokens
and tree revision stay on the client. A model cannot request a click by token.
For other direct clicks, the Codex adapter asks for a short JSON array. Claude
returns a JSON object with click actions and keeps the confirmation, clarification and
refusal paths. The client checks the complete reply before it sends input. It requires
the exact number of distinct positions, plain left clicks and no modifiers. It checks all
pointer positions against the window and panel before a sequence. Each input requires a new check
of the process, window, title and bounds. A change of target stops queued input.
Consecutive simple inputs can skip the driver delay. Explicit waits still apply.
Stop ends the driver session. Stop and a correction do not wait until the model process of
the old decision ends. Its late output has no effect. A later request gets a new local driver ID. Glide keeps
its server and model settings.
If the model gives no output for 12 s, the host stops the request and asks once more with a limit of 15 s
(`src/backend/agent/screen-answer-limit.ts`). After the first output, the limit is 45 s without new output.
The host does not ask again when it already received text, because Glide can have drawn a part of it.
If there is still no answer, Glide shows a short reply. The logs “Glide asks the model.” and “The model
gave no answer in time.” contain the times and no request text. A Mac capture has a limit of 2 s, then
Glide uses the other capture method.
A spoken request that ends with a filler or with a word such as “the” or “and” waits up to 1.2 s for the next
words (`src/main/screen-assistant-sentence.ts`). While the user speaks again, the limit is 20 s. Glide joins the
parts into one request. If no words follow, it sends the first part alone. Stop, closing words and a correction
drop the held part. There is no wait while Glide asks for permission.
Glide opens the microphone before the check of the speech model is complete. Transcription waits for the
check. If the check fails, Glide turns off the microphone and shows the error.
On a Mac, plain clicks and drags go to the verified window in the background.
For local navigation keys, the client can use the foreground if the window is first
across displays and AppKit reports that its app is active. It checks both again before
each key. If either check fails, the shortcut keeps the background input method.
For a sequence, the client first checks the control roles in a local Accessibility
snapshot. A text field or an incomplete snapshot keeps the sequence in the background.
This avoids a driver delay in windows without a text field. Other local shortcuts,
such as Undo, keep the background input method.
A failed drag stops the sequence. Glide does not retry it with the system pointer.
A click with a modifier key moves the system pointer and needs no separate confirmation. For a recognized button, the client checks the name, enabled
state and bounds again before each input, including after approval. A plain click uses
the latest element token and tree revision. A stale token never triggers a retry at
the old coordinates. The driver reports pointer coordinates in window pixels.
The cursor uses a shorter move for clicks that skip the driver delay.
OpenBot converts the start and end of a drag to the coordinates of the display. The
client labels the pointer Glide. A pointer on the drawing layer sends no
input. The drawing layer can show the intended position while the client checks the
action. This preview stays out of the conversation and the model prompt. A click,
scroll or drag uses the Computer Use cursor without a colored window border. A token action can place it from the
same snapshot for 200 ms. Older snapshots require a fresh position check.

The same planner handles document edits and other app tasks. It receives the latest
picture, active window bounds, recent requests and brief session notes. A short answer
to a question goes to the planner. Explicit commands such as “Press left” still work.
The planner can choose app inputs, ask a question or wait for the user. It can group
independent inputs. It requests a fresh picture for steps that depend on the result.
A successful driver call means that the driver sent the input. It does not prove that
the app reached the requested state.

For an editor with single-letter tool shortcuts, the planner can specify up to 12
paths, outlines or labels in one step. The planner selects each tool and its positions
from the task and the screen. The client converts the edits to key, drag, click and text
inputs. When the planner gives the shortcut of the rectangle, diamond or ellipse tool, the
client draws that shape with one drag from corner to corner. Without it, the client builds
the outline from lines. Each line segment is one drag with the line tool. An ellipse uses
16 segments, or fewer when a segment would be shorter than 22 display pixels: Excalidraw
drops a dragged line shorter than 20 pixels. Each of these drags takes 60 ms. The driver
adds about 420 ms of its own waits to each drag, so fewer drags matter most. A background
click sends no pointer move, so a web editor such as Excalidraw puts the next point of
a line at the last pointer position and each line has no length. It rejects mixed
action lists, covered targets and known button hits, also at the ends of each drag.
The same control, confirmation, stop and active window checks apply to these inputs.
On Mac they use background input. The client hides the drawing cursor for the check.
It compares local pixel hashes near each segment and label before input and checks
for changes there after input. If a line or label did not change the picture, the client
takes a fresh picture, names those places and lets the planner draw the missing parts once
in each task. If the check fails again, it sends no more input and asks the planner for a short
reply that says what is drawn and asks the user what to do. Glide shows step messages in the normal text color. A pixel change
cannot tell the client whether a label is spelled correctly.

A drawing in an editor can start before the model finishes its answer. The host sends each
complete item of the unfinished answer, and `EarlyDrawing` gives the client one full shape,
line or label at a time. Each item gets the same control, window, target and confirmation checks
as a complete plan. An item that fails a check waits for the full answer. The client compares the
full answer with the inputs that it sent. If they agree, it sends only the remaining inputs. If the
stream fails or the answer changes, it takes a fresh picture and asks the model to continue from the
parts that are drawn. The `drawnEarly` field of the step log has the number of early inputs.

When a drawing editor such as Excalidraw is in front and the user asks to draw or
play there, the planner uses edits in the editor, not overlay marks. For a turn-based
paper game such as tic-tac-toe, it draws the board, keeps the cell bounds, the cell
contents and its symbol in the session notes, draws the move of the user and its own
move in one batch, and says the result. Without an editor in front, it plays with
overlay marks. A new game request draws a new board.
A game in the session notes does not make each request a move. The planner does another
request as usual and keeps the game for later.

The planner gets two more rules only when they apply. For a spoken request, it reads the words as
a transcript that can have wrong words, and uses the most probable meaning, such as "cat" for
"draw a cut". After an earlier request in the session, it reads short feedback such as "It's too
big" as a change to its last result, and does not ask the same question again.

After Glide sends an address to the browser, the planner says that the page is open only if the
latest picture shows its content. An error page counts as not opened. A recording without words
sends no request. The main process log has one line for it, with the utterance ID and no audio
or text.

In a browser, background shortcuts with Command or Control, such as Undo or Select All,
can go to the browser menu and not to the page. The planner thus removes its own edits with
the undo button of the editor, or with a selection box drag and then Delete with
`undoable: true`, which needs no confirmation.

An empty Excalidraw board shows welcome buttons where a drawing usually goes. When a
drawing touches a button, the client first selects the drawing tool, which hides those
buttons. If the area is then free, the client takes a fresh picture for its check and
draws the same plan. If a button stays, the client asks the model to plan again. After
2 more covered plans it draws nothing and asks the user for a free area.

Another app can cover the window for a moment. For a drawing, the client waits up to 3 s
for the same window to come back, before the first input and between the inputs. For other
steps it checks the window once after the answer. It keeps the answer if the same window
is in front. If the other window stays in front, the client brings the window of the drawing
back once for each task. If the window was covered just before the text of a label, the
client starts that label again, up to 2 times, so it does not type into the wrong tool. If a
drawing stops in the middle, the next requests to the model list the lines and labels that
are not drawn yet, until a step draws. The client ignores a label without text. Consent
dialogs of the system do not count as the front window.

A reply sends no input, so it needs a weaker check. A new title of the same window, such as
an unread count, keeps the reply. A question also stays when another window comes to the
front. An answer about the screen gets a new look in that case. The session notes name the
app of each step, so a later request can focus the correct window.

When the front window, its title, a button or a checked area changes before the input of a step,
the client drops the step and sends no input for it. It then looks again: it clears the
target, takes a fresh picture and asks the model to continue, with a note that the screen
changed. It does this up to 2 times for each task, also after an approval. After an
approval, the new look can only report: it sends no input. The panel shows “The target
window changed” only when the screen changes again after these 2 new looks.

`screen-assistant-local.ts` reads everyday commands without a model call: scroll, zoom, undo,
redo, select all, copy, tabs, reload, back, forward, the top or bottom of a page, and opening
an app. It accepts filler words, counts and several commands in one sentence. Every part must
be a complete command, or the full request goes to the model. The client finds the window and
the target of every part before it sends the first input. “Again” repeats the last command.
Reload, new tab, back, forward and the page ends need a known browser in front. Back and
Forward use the named button, or the browser shortcut when no button has that name. Opening an app
focuses its open window or starts an app from the standard Mac folders. Password apps, close
tab, paste and delete always go to the model. An attached bubble of the same app, such as the
zoom bubble of a browser, does not stop a command.

Polite words such as “Mm-hmm” or “Okay, thank you” send nothing while Glide works. A sentence that
has only closing words, such as “Uh uh, never mind” or “Okay, that's enough, thank you”, stops the
work at once, or closes the reply when Glide is idle (`closesTalk`). It makes no model call and
keeps the drawings. “Cancel” and “Wait” close only while Glide works, because an idle “Cancel” can
mean a button on the screen.

In a browser, Undo, Redo and Select all use the page's own button when exactly one has that name.
Otherwise the client sends the shortcut and compares the window before and after. If nothing
changed, the model continues, with a note that lists the finished parts.

A single Undo directly after a Glide drawing removes the full drawing. An editor can add
history entries for the Escape keys that Glide sends, so the number of undos is not known. The
client repeats Undo until the picture near each drawn part is the same as before the drawing. When
fewer than 2 parts are visible, it waits for a fresh picture before the next undo, so that it does
not remove an earlier edit of the user. The client also stops when the Undo button is disabled, after
as many undos as the drawing had inputs, or when an undo changes nothing. If parts can remain, the
model continues. If the drawing is no longer visible, Undo is one step.

The client records a drawing before it sends the inputs. After Stop, a refused input or a failed
check, Undo thus removes the parts that are visible. An edit that the user makes after the drawing
is newer in the history of the editor, so Undo removes that edit first.

After an input of a model step, the client compares the window region for up to 700 ms. If
nothing changed, it tells the model not to repeat the input. After 3 such inputs in a row, it
clears the queue, sends no more input and asks the user how to proceed. When the driver reports
a stale button, the client reads the button again and presses it one more time.

When a click, scroll or drag of a step points outside the front window, at a window behind
it, the client brings that window to the front, sends no other input, and asks the model
to plan the step again on a fresh picture. When no other window is at that point, it asks
the model to act in the front window or to focus an app first. It does this up to 2 times
in each task. The planner never asks the user to bring an app to the front.

The planner can also specify a rectangular area to check for other actions. If the
area changes before the input, the client stops. If the area does not change after
input, the client clears the queue and asks the model for one read-only inspection.
When the driver refuses the first drag without sending it, the client can ask for a
different method on a fresh picture. It blocks another drag and any request to use
the system pointer in that recovery. It does not retry permission errors.

If the model list of a provider is not loaded, for example right after the app starts, the
first Glide request loads it.
`AgentService.screenAssistantStep` runs without tools. Glide uses the default provider
account for its own model. It uses low reasoning effort if available. Each Codex decision
uses a separate temporary thread. It omits coding skills and environment details and
keeps permission instructions. The server records usage with `openbot:glide` so it
stays separate from chat and workflow usage.

Glide requests the Fast tier that the Codex account lists for the model while the
**Fast mode** setting is on. Glide sends the speed with the thread and the turn.
It does not change the speed of a chat, a workflow or a Claude request.

On Codex and Claude, opening the text field, starting the microphone or
allowing screen control can prepare an empty thread. This needs a running
provider and a spare client slot. Preparation starts no model turn. It sends no
user request or picture. If a request arrives during setup, it can wait up to 150 ms
for the same client. If this wait expires, later requests skip that wait for this
setup. When the provider accepts a turn, the client can also prepare one empty
thread for the next step while the model answers.

Before it uses a thread once, Glide checks the model, speed and other settings,
including the list of disabled tool servers. A change of client, a different
configuration or a workflow request discards the spare thread. If the next thread
is still opening when the answer arrives, the host stops that client. The usual
five-minute idle limit applies. A client is never shared between accounts.

For clients that request the new drawing format, the Codex and Claude
adapters ask for short arrays for overlay marks and canvas edits. The client converts
each array to named fields before the usual checks. Claude keeps its original format for clicks and for one target.
Claude writes the JSON as plain text, without an output schema, because a schema makes the
start of an answer slower. The adapter streams the text, so the first shapes can appear before
the answer is complete. The host (`screen-answer-format.ts`) then removes a code fence and
checks the answer against the output format. If the answer is not valid, the host asks once
more with the schema. Current Claude models do not let a client turn thinking off, so the
instructions ask for minimal thinking.
The chat model and thread stay unchanged. On a joined server, Glide requires both
`screen-assistant-v1` and `glide-v1` on Team API protocol 10. The client sends
`glide: true`, the optional model ID and Fast mode to `POST /v1/screen-assistant/step`.
With `screen-assistant-prepare-v1`, it can also send those settings without a prompt or
picture to `POST /v1/screen-assistant/prepare`. The server rejects a request that specifies
both Glide and an agent ID. An administrator can use Glide on an empty server. Other members
need chat access to at least one visible agent. A legacy request with an agent ID still
requires chat access to that agent. With `screen-assistant-ink-v1`, a drawing can use
`POST /v1/screen-assistant/ink` instead of the step route. The host sends complete
marks, or complete canvas edits with their mode and summary, only to the requesting member and session. The client checks the request ID,
sequence, marks and edits. With `screen-assistant-reply-v1` on both the request and its
event connection, this route can also send an early answer and its position to
that session. The client ignores a late or duplicate event. A null preview clears
the early answer. Without this capability, the client waits for the final text.
Without drawing support, the client uses the normal step route. The host uses a temporary
directory for the image. Only the desktop client runs the controller, captures its display
and sends input to its applications. Glide uses no remote input grant for another computer.

Run `bun scripts/screen-assistant-threads-e2e.ts` to check thread preparation, isolation,
interruption and shutdown with a local test process. It saves the results in
`.openbot-build/screen-assistant-threads/report.json` and uses no model quota.
Run `bun scripts/screen-assistant-e2e.ts` to test the controller and driver client with
a local test receiver. It does not send input to other applications.
Use `bun scripts/screen-assistant-shapes-e2e.ts` for local drawings and edits,
`bun scripts/screen-assistant-feedback-e2e.ts` for delayed replies and corrections,
and `bun scripts/screen-assistant-instant-controls-e2e.ts` for prepared buttons.
With the development app running, `bun scripts/screen-assistant-reply-pill-e2e.ts --allow-mutations`
checks how the reply pill opens, changes its size and closes. `--pictures` also saves the frames in
`.openbot-build/screen-assistant-reply-pill/`. It does not use a model.

With the development app running, `bun scripts/screen-assistant-voice-e2e.ts --allow-mutations`
uses generated sound and a test transcriber. The test does not use a microphone.
`bun scripts/screen-assistant-response-e2e.ts --allow-mutations` measures a local
pointer request from submission to the next drawing frame. Add
`--suite=shapes --live-provider --expect-local` for six simple drawings or `--suite=provider --live-provider`
for three complex drawings. The live option allows requests on the signed-in Codex
account. For the native checks, turn off screen access and choose typing at startup. For the provider timing check, select a Codex model in Settings > Glide.
The frame time does not measure when the physical display shows the pixels.
With the development app running, use
`bun scripts/screen-assistant-live-e2e.ts --allow-mutations --service=app` to
check the native windows, replies, point positions, undo, hide and clear. Add `--pictures`
to save the panel and transparent drawing layer. With no provider, this also saves
the two test pointers in `highlights.png`. Only the other agent has a colored border.
Add `--live-provider` to send one
sample drawing request to the provider that Glide uses. It does not share the display or microphone.
Add `--queue` with `--live-provider` to test queued edits, clearing the queue, Escape and an
unsent draft. This starts a second request to test cancellation.
Add `--narrate` with `--live-provider` to send two speech transcripts in sequence.
The second request adds a box and an arrow to the first drawing. The microphone stays off.
Use `--sketch` with `--live-provider` to check a freehand path instead. The test
checks the path data. Use `--pictures` to check the shape in the saved picture.
Use `--service=test-client` to test a client connected to the local development host.
The reports are in `.openbot-build/screen-assistant/`, `.openbot-build/screen-assistant-overlay-<service>/`
and `.openbot-build/screen-assistant-live-<service>/`.

On a Mac with existing Screen Recording and Accessibility access, run
`bun run prepare:cua-driver` and `bun scripts/screen-assistant-mac-e2e.ts --allow-mutations`.
The test samples the position of the system pointer during clicks, typing, scrolling
and dragging. Add `--prepared-input` to compare pointing and clicking with and
without a prepared list of buttons. This test supplies the transcript and measures
the native receiver. Add `--canvas` with this worktree’s development app running to draw
a path and add a text label in a temporary chat window. This uses fixed decisions
and real Mac input. The test checks a short answer, a changed target and a missing
line. It saves the canvas and times in `.openbot-build/screen-assistant-canvas/`
and the pointer results in `.openbot-build/screen-assistant-mac/canvas.json`.
Add `--live-terra` or `--live-haiku` to let a signed-in model plan edits from pictures
of the test canvas. The test accepts only the test tools and points inside the canvas.
It waits for the input session to close before the second request. It checks that the
label starts inside the triangle.
Keep the mouse still during the check.

Without `--canvas`, the test opens a temporary window. It sends input only when the process, window, title and
bounds still match. Add `--live-terra` to send one drawing of that window to GPT Terra through the
local Codex account. The test only accepts a single left click inside the test button. It saves the
drawing and a report in `.openbot-build/screen-assistant-mac/`.

Use `--form` with `--live-terra` or `--live-haiku` for a task with two dependent steps.
The first click reveals stock quantities and a text field. The model must read the new
picture and enter the city with the most units. Only the test window supplies pictures.
The test checks the field value and the system pointer.

Add `--local` to measure pointing, button outlines, a single button and two buttons
in order, navigation keys, tab changes, zoom, undo and scrolling. The receiver
reports input events and checks the direction of movement in a scroll view on
both axes. A model call fails this test.
Use `--tracked-input` instead to move a Search button in the test window. The
test sends five separate commands, checks each native press, removes the button
and then shows two copies. Neither change may cause an extra press. The receiver
counts changes to the system pointer and saves the timing in
`.openbot-build/screen-assistant-mac/tracked-input.json`.
Add `--navigation` instead to test the sequence of five navigation keys in an active
window without a text field. It checks the key order, delivery method and system pointer.
Use `--navigation --background-keys` for the same test when the active app check
returns false. Both runs use only the test window.
Add `--queue` to test five layouts with nine buttons each. Three runs use one instruction
and two submit nine requests together. The test checks the order of the clicks in the
native window. It checks that each plain button click uses an element token. It records
the time to each pointer preview in the main process, each click in the receiver and
completion. The preview time excludes rendering and display refresh.
By default the test supplies a fixed answer. Add `--live-terra` or `--live-haiku` to use
the local provider account. Only the generated window image goes to the model. The
test verifies every position against the expected button before the first click.
The times exclude capture of a real display. Add `--compare-buttons` to `--queue` for six
pairs of runs. Each pair uses the same layout and instruction once with coordinates
and once with native buttons. The order alternates. Two pairs submit nine requests
together. The report file starts with `paired-queue` in the same directory.

Use `--single` with the same provider options to compare four named targets in pairs.
These names need a model decision. Each native run also samples the generated picture
while the model works. The test stops the controller between requests and checks
that the next request can use the driver. Its report starts with `paired-single`.

To compare providers on the same Mac, sign in to the local Codex and Claude CLIs. Run
`bun scripts/screen-assistant-mac-e2e.ts --allow-mutations --benchmark --live-provider --rounds=5 --label=paired`.
Add `--provider=codex` or `--provider=claude` to test only one signed-in provider.
The benchmark uses Standard for Codex unless you add `--fast`. This option requires
the model to offer Fast. The report includes the requested service tier. Fast can use
more of your allowance.
To test a different model, add its listed ID and a supported effort to that command.
For example, use `--provider=codex --model=gpt-6.3-astra --effort=low`.
The selection applies only to the benchmark. The app keeps its settings.
For a short run, use `--task=sample` without `--rounds`. This runs three clicks
on different layouts, then one reading task and two drawing tasks.
This test uses the providers and can incur charges. It sends only generated examples
and pictures of the test window. It pairs each task and changes which provider goes first.
The tasks measure a button click, reading a number, marking the button and drawing a clock
with two checked items. Click times end when the test window receives the click. Other
times end when the model returns the decision. Each model row gives the selected ID and effort,
the task, times in milliseconds and the result. The first call per provider has `cold: true`.
Use `--task=grid --label=grid` for one practice click and 60 seconds of moving targets per
provider. The count excludes practice and late clicks. A new picture and a new model call
are necessary for each target. The test stops if the test window loses focus.

To measure the cost of following a known target, use
`bun scripts/screen-assistant-mac-e2e.ts --allow-mutations --benchmark --live-provider --provider=codex --task=track --label=track`.
This separate experiment is available only in the Mac test window. The selected model finds
the first square. The test learns its color and size from the pixels at the proposed click.
It refuses a stationary, missing or duplicate target before starting the timer. For the next
60 seconds it finds the target from each new image while the driver finishes the last click.
It waits for the driver before the next click. It reuses the width and checks the window
identity, bounds and expected target for every input. Each local result has `task: "track"`
and `model: "local"`. Only the practice click uses a model. This measures a repeated visual
task. It does not measure a new request to a model for each click.

### Glide with a selection

The **Start Glide** button sends the selected pixel rectangle, solid covers and chat target to
`ScreenAskWindowController`. Only the focused selection window can start this mode. A native
dialog names the agent and server and shows the rectangle. Cancel is the default.
After confirmation, the controller fixes the target and rectangle for the life of that window.
It changes the selector into a movable panel. The panel can lose focus. Hiding or closing it,
a display change, screen lock, sleep, or loss of the server or agent ends the session.

For each request with screen access, the main process captures the same display. It checks
the frame size and panel position, then copies the approved area.
It blacks out the covers and any overlap with the
panel before the image crosses IPC. It clears the full frame. The renderer draws the marks
and sends the PNG and text through the usual attachment and main chat operations.
This also works on a joined server. The microphone uses the desktop dictation settings.
The panel shows the reply and opens the chat area when the agent needs user input.

The panel keeps the delivery IDs from this session. It can steer a queued follow-up into
a running turn from this session. If the provider cannot steer, the request stays in the queue.
Stop mutes the microphone and invalidates a request still in preparation. It cancels queued
requests and interrupts matching turns. For a request that is starting, the main renderer
reports the delivery ID with the turn ID when it becomes available. The panel uses the
existing Computer Use stop action for the agent of a matching turn. Closing the panel by itself
does not interrupt a turn. The session grants no Computer Use permissions.

In both panels, the spoken command “Close Glide” closes the window. The renderer also accepts
the translated name of the close button. It handles the command before it sends a request to the agent.

### Voice capture in Glide

With an open microphone, `voice-tap.ts` keeps the last 20 seconds of mono audio at 16 kHz. An
AudioWorklet (`voice-tap-worklet.js`) sends the samples to the renderer. The Vite import has
`no-inline`, because the content security policy permits only scripts from the app itself.

Loudness alone does not start a turn. When the renderer hears a sound, `speech-check.ts` sends the
last 480 ms to `voice:detect-speech`. The local transcription process answers with the Silero
speech detector. Typing, knocks and rustle do not start a turn. After speech, six noise answers in a row end
the turn, so noise after a request does not keep it open. The check also reads the quiet part before the end of a
turn. If it contains soft speech, the turn continues, at most three times.
The check gives `null` while the process transcribes or loads a model. The renderer uses
loudness only after 30 such answers, or after 4 if the check never answered. Turns continue to work without the detector.

With local dictation, the transcription starts after 320 ms of quiet. New speech discards it.
The buffer stays full between turns, so the next request keeps its first word. Whispered speech is a known limit:
the detector hears only a part of it, and a whispered request can lose words.

With the dev app and a local model ready, run
`bun scripts/glide-voice-capture-e2e.ts --allow-mutations`. It plays synthetic speech and noise
through the real voice loop and sends nothing to an agent. The report is
`.openbot-build/glide-voice-capture/report.json`. It gives the whisper result separately.

### Smart Turn

The desktop preference `smartTurn` defaults to false. With an open microphone, the renderer
reads up to eight seconds of the current turn from the voice buffer. After speech and 240 ms of quiet it asks
the local transcription process for one prediction. Speech invalidates the previous prediction.
A probability of at least 0.7 can end the turn after 400 ms of quiet. The configured pause ends the turn, including when the model is busy or unavailable.
The first check after the process starts also loads the model. A check has 30 seconds, as the speech
check has, so a slow load does not stop the process and unload the dictation model. The renderer does
not wait for the answer and ignores one that comes after the pause.
The computer can move the memory of the dictation model to disk after a pause of some seconds. The
first transcription is then 1 to 2 seconds slower. When speech starts with local dictation, the
renderer calls `prepareModel` again. If the last transcription ended more than 6 seconds ago, the
service sends 0.3 seconds of silence to the loaded model, so it is ready when the speech ends.
The quick control limits this pause to 650 ms. With local dictation in Glide,
a short command that fits in the buffer uses the original samples. If the buffer does
not contain the full command, the app uses the regular recording. In both cases the
renderer removes quiet time at the edges. It keeps up to 320 ms before the first sound
and 450 ms after the last sound. Push to talk,
manual dictation and provider live voice do not use this detector.

`bun run voice:prepare-runtime` verifies the pinned Smart Turn v3.2 model and puts it next
to the existing ONNX Runtime. The model includes audio preprocessing. The transcription
process checks the file size and SHA-256, loads the ONNX Runtime C API version 17 through
Koffi, and pads short input on the left with zeros. It clears the sample buffers after a check.
The numbers in `ORT_API` are zero-based function pointer positions in the public `OrtApi`
structure in `onnxruntime_c_api.h`. The app uses the same process for local dictation.

On a Mac, run `bun scripts/voice-transcription-smoke.ts --smart-turn` to check the model.
With `bun run dev:test-client` and local Parakeet ready on both clients, run
`bun scripts/screen-session-e2e.ts --allow-mutations --service=app` and repeat with
`--service=test-client`. The script uses a test display and synthetic speech. It imports
and discards real attachment drafts. It replaces the final send and task controls so it
does not ask a provider to act. Add `--quick` to check direct launch, consent and revocation.
Add `--voice-end` to close either panel by voice.
The reports are under `.openbot-build/screen-session-*` and `.openbot-build/screen-quick-*`.

## Computer Use

Computer Use is `cua-driver`, a third-party MIT binary, and OpenBot owns how it runs.
`cua-driver-runtime.ts` in the main process starts one long-lived `serve` daemon and holds it; each
provider CLI spawns its own short-lived `cua-driver mcp --socket` proxy against that daemon. All
screen capture, accessibility reads, and input posting happen inside the daemon, so the proxy's own
identity does not matter.

The daemon is spawned directly, and never through `open(1)` or `NSWorkspace`. macOS finds the
responsible process by walking up the launch chain, so a direct spawn puts OpenBot at the top of it
and the user grants Screen Recording and Accessibility to OpenBot rather than to somebody else's
helper. `CUA_DRIVER_EMBEDDED=1` tells the driver to stay on that path instead of relaunching itself
as its own application. Anything that launches the daemon another way breaks the attribution, which
is the reason the earlier Codex helper was replaced.

The daemon gets `CUA_DRIVER_RS_HOME` set to `cua-driver-home` in the OpenBot profile, also when the
user set it for a driver of their own. Without it, the daemon shares its history, skills, extensions
and release channel with a Cua Driver that the user installed. A Computer History preview turned on
there (`computer-history/admission.json`) makes the bundled daemon check that it is that install's
executable, and it exits with code 1 at each start (#24016). The `mcp` proxies keep their
environment: a new key in their entry changes the Codex tool fingerprint and replaces each stored
session once, and a proxy reads the admission file only when no daemon answers.

Startup calls `warmUp()`, which reads the state once and keeps the daemon only when both grants are
there. A user who granted them keeps the tools after a restart, and a remote request or a scheduled
task — neither of which opens a window — reaches them too. A user who granted nothing keeps no
process, and no prompt is raised either way: only using the driver asks for a grant. Every other
start is lazy, on a state read from the panel.

The control socket lives in the private per-user runtime directory, mode `0o700`, not in `/tmp`:
whoever reaches it can drive the whole desktop. It cannot live under `userData`, because
`sockaddr_un.sun_path` holds 104 bytes on macOS and an isolated development profile spends most of
them on the worktree hash. Windows uses a named pipe, which has no such limit; its name is random,
because Windows lets a second process add an instance to a name it can guess, and it is kept in the
profile so that it is random once rather than once per launch. The endpoint has to hold still: it
reaches each proxy as an argument, and the arguments are folded into the stored Codex tool
fingerprint, so a name that moves at each launch replaces every session after a restart. The command
has to hold still for the same reason: the packaged Linux build is an AppImage, whose resources are
mounted somewhere else at each launch, so there the proxies are given a link below the profile that
the runtime points at this run's driver.

One MCP entry reaches every provider. `CuaDriverRuntime.mcpServerConfig()` returns a config only
while the daemon runs, and `AgentService.enabledMcpServers()` appends it, which is the one function
Codex, Claude, and ACP all read. Two properties keep it there: the name is not in
`RESERVED_MCP_SERVER_NAMES`, which is a drop filter rather than a marker, and `workingDirectory`
stays empty, because ACP has no field for one, so an entry with one would vanish for ACP providers
with no error. Codex staleness needs no separate signal, because
`toolFingerprint` already folds the MCP entries and a changed fingerprint forces a replacement
session. `onMcpServerChanged` is what refreshes the agent runtimes, which deactivates every
stored provider session: the next turn starts a new one, which keeps the public thread and loses
what the provider held privately. OpenBot sends the event when the user starts or restarts the driver or
when the daemon stops unexpectedly. If the driver is available, the refresh waits for background
work to finish. If the driver is gone, the refresh takes effect at once. A permission change that
keeps the driver running does not change the tool set. Startup and shutdown do not send the event,
so OpenBot can resume stored sessions on the next start.

`capabilities.computerUse` is pushed by main from the daemon's own permission answer. It is no
longer probed from Codex `plugin/list`, which is why the capability now reports the same state for
every provider.

The driver is packaged, not downloaded on demand, so it is pinned in `native-runtime.lock.json` like
the other native runtimes rather than managed like a provider CLI. The pinned file list is an
allowlist: `scripts/install-cua-driver.ts` copies only the named paths and checks each digest, so an
upstream layout change fails the build instead of shipping a surprise file. Each installer carries
only its own target. On macOS `mac.signIgnore` keeps the vendor's Developer ID signature, because
re-signing under OpenBot's inherited entitlements would drop the Automation entitlement the driver
needs. A packaged build reads the copy under `resources/cua-driver` and nothing else, because the release
is pinned and signed against that build and an environment variable must not decide which program
drives the user's desktop; a release without the binary reports no driver. In a checkout
`resolveCuaDriver` also reads an override, an install directory and `PATH`, so a developer can point
`OPENBOT_CUA_DRIVER_PATH` at another build.

OpenBot draws the agent cursor in its own per-display overlays for every display layout. The
runtime starts `serve` with `--no-overlay`. The driver's overlay covers only the main display and
cannot follow a display connected after startup. Keeping cursor ownership in OpenBot lets the
highlight controller add, resize, and remove display overlays without restarting the daemon or
changing provider sessions. The tap removes the driver's own cursor tools (`move_cursor`,
`set_agent_cursor_*` and `get_agent_cursor_state`) from the tool list: with `--no-overlay` they
change nothing on the screen, and on macOS they refuse. `move_cursor` also offers several driver
cursors (`cursor_id`), which OpenBot does not draw, and a desktop scope that moves the user's real
pointer. An agent that the user asked to show more cursors used both and took the user's pointer
(#19198). OpenBot draws its one cursor at each `click` and `scroll`. A `click` or a `scroll` aimed at a window names a pixel of that window's last
`get_window_state` screenshot, not a desktop point. The tap keeps the `screenshot_width` of each
window from that answer and saves it with the point when the click passes. The cursor goes to the
window's top-left corner plus the point times the window width divided by that screenshot width,
as the driver computes it. A click that OpenBot cannot place (no `window_id`, a point in a `zoom`
image, or no screenshot width yet) removes the cursor. A window that is not in `list_windows` gets
no cursor.
The driver tells agents to act through `run_steps`, which runs its steps inside the daemon, so the
tap reads the steps of that call in order, each as its own call. A step without a window gets the
window of the batch or of the last step that named one, as in the driver. A step that names its
window only by `app` or `window` title removes the cursor, because only the driver resolves it.
The driver skips the reads between the steps of a batch and does one read at the end. The tap keeps
the `screenshot_width` of that end read (`observation.state` in the answer) as of a direct read.

OpenBot draws no overlay when it runs as a native Wayland app (`--ozone-platform=wayland`), because
Wayland does not let an app keep a window above other apps or out of the dock (#9655), or on niri
(`x11OverlaysShow`). Then, when agents share the user's display and the driver uses its native
Wayland routes, OpenBot asks the compositor for `zwlr_layer_shell_v1` at startup. When the
compositor has it (Hyprland, Sway, labwc, KWin), the runtime starts `serve` without `--no-overlay`
and the driver draws the cursor on a layer-shell surface on each output (#20933). The driver never
starts its X11 overlay while `WAYLAND_DISPLAY` is set. This cursor has the driver's look, and no rim
marks the window. The compositor draws it into the outputs, so desktop captures show it. The cursor
tools, `move_cursor` included, stay hidden: the driver draws the cursor at each `click` and
`scroll`. When the compositor does not have it, as on GNOME, or the request fails, `serve` keeps
`--no-overlay`, and the agent instructions say that no cursor shows, so that the agent tells the
user in one plain sentence. The driver's GNOME Shell helper is not used, so the instructions always
match the screen.

The rim (`chooseTarget` in `computer-use-target-window.ts`) marks only a window that the agent
named in the past 60 s: the `window_id` of its last call, or the top window under its last desktop
point (a desktop-scope click), which is the window that the driver clicks. When
that window is too small to mark, such as a menu, or the call named only a `pid`, the rim marks the
only window of that app, or the window that it marked before when the app has more windows. A
desktop point over no window, or over an OpenBot window, takes the rim down, as does a call that
names its window only by `app` or `window` title, because only the driver resolves it. When the agent names
nothing, as with the driver's `browser_*`
tools, which name only a tab, the rim stays on the window that it marked before, while the driver
session is live. When the agent has named no window yet, no rim shows. OpenBot never marks the
front window as a guess: on a shared desktop that is often the user's own window, also on another
display (#17288).

### Signed-in Chrome profiles

Open the Chrome window for the account and tell the agent which window or account to use.
The OpenBot browser stays the default for other sites. The Chrome extension keeps its own
tab sharing and approval rules.

**Use signed-in browser profiles** in Settings > Computer Use is on by default. Only the main
window on the computer that runs Chrome can change it. The main process saves the choice in
`cua-driver-home/openbot-browser-profile-access.json`. A missing file uses the default.
An unreadable or invalid file gives no access. Each change restarts the driver. Only a new
daemon can receive the `--grant existing-profile` option. The driver stays in standard mode.
A restart closes active Computer Use connections. The provider receives the usual tool refresh
to reconnect its MCP proxy.

The grant applies to all agents with Computer Use on this computer, including an agent that
the user lets operate this computer through `user_computer`. A joined server cannot change the
switch. The agent uses `get_browser_state` and follows the driver's setup request for
`browser_prepare` with the same process, window and session and the `existing_profile` strategy.
On a shared computer, this call can use up to 60 seconds of unused approval time in addition
to the usual 90 seconds. The host deadline stays the same.
The driver can enable remote debugging in Chrome. It checks which process owns the connection.
The agent must stop on refusal. Turning the switch off closes the connection and prevents a new
attachment. It does not sign the user out.

To turn remote debugging on, the driver opens a setup tab and must recognize the tab strip and the
address field. It refuses with `browser_wrong_target_refused` when it cannot, for example with side
tabs on Windows (trycua/cua#8860) or a large side panel on macOS (#36100). The driver's own hint then
points to another window, which does not help. `withBrowserSetupHint`
(`src/main/cua-driver-browser-setup.ts`) replaces that hint in the answer: the agent asks the person
to turn on remote debugging at `chrome://inspect/#remote-debugging`, then tries one more time. The
driver opens no setup tab when remote debugging is already on, so the tab layout has no effect. The
driver also does not turn it off at the end, so the hint says how the person can. The tap runs on the
computer that has the browser, so an agent on a joined server gets the same hint. Check it with
`bun run test:computer-use-browser-setup`.

On macOS, run `bun run prepare:cua-driver` and `bun scripts/computer-use-chrome-e2e.ts`.
The check opens a temporary Chrome profile with a local test sign-in. It checks refusal, access,
persistence and revocation. Add `--allow-mutations` to let the driver enable remote debugging
in the test window. The report is `.openbot-build/computer-use-chrome/report.json`.

### One session for each agent

Each agent gets its own MCP configuration (`mcpServerConfig(agentId)`) and its own tap socket
(`tap-<first 12 hex of sha256(agentId)>.sock`), so the tap knows which agent sends each call.
`computerUseSessions()` lists the agents with a call in the past 60 s. `onComputerUseSessionsChanged`
tells the listeners when an agent starts or ends a session.

`chooseTargets` selects active sessions, newest first, up to
`COMPUTER_USE_HIGHLIGHT_LIMIT` (8). It reads `list_windows` once for all sessions, so 100 agents
cost one read. The highlight event sends a list of placements, each with the agent ID as `id`. When
no agent session is known (a provider that uses the shared configuration), the old single rim of
`chooseTarget` shows.

The active Glide session uses `cursorOnly: true`. It has no rim and does not change
the colors of other agents' rims. When the drawing layer shows the Glide pointer,
the highlight controller omits that session to prevent a second pointer.

Each placement of an agent session also has `agent`: the agent name and its avatar head color
(`avatarHeadColor`, `#rrggbb`). The preload refuses a placement whose color is not `#rrggbb`, so the
value is safe in a CSS variable. When 2 or more rims have an agent, the overlay draws each rim
in the agent color (#18681). A `click`, `type_text` or other action on an `element_token` moves no pointer.
For it, the tap keeps the pid, `window_id`, scope (`query`, `max_depth`, `max_elements`) and row
roles of each `get_window_state` answer, keyed by driver session and snapshot id (at most 64). Then
it reads the same window again in its own driver session `openbot-agent-cursor`, with
`tree_format: "elements"`, so the agent's snapshot stays valid. When the row has the same role, the
cursor goes to the center of the element frame. The tap reads only the newest element, and a click
at a point that comes after it wins. While an agent has no cursor, its name shows in the top right corner of its rim instead. The rim clip
also hides this name under a window that covers the target. One agent keeps the accent color on its
rim and shows no name there. The cursor always looks like the agent cursor of the screen ask
selection: the same arrow image in the agent color (`agentPointerImage`), and the agent name in a tag
18 px below and to the right of the tip, which goes to the other side near a screen edge.

The cursor moves on a minimum-jerk path with a small bow (`agent-cursor-motion.ts`). The time of a
move grows with the log of its distance (Fitts' law). A press takes 160 to 420 ms. Other moves
take 160 to 950 ms. A drag follows the line from its start point to its end point. The renderer
subtracts the time since the driver received the drag from its duration. It keeps up to 120 ms
of the drag visible if the first update comes late. When the target changes during a move,
the next move starts with the current speed and direction, so the cursor turns and
does not stop. The overlay draws the cursor relative to its window rim, so it moves with a window
that the user drags and does not start a new move. When the cursor goes, it fades out at its last
place. When it comes back, it moves from that place. A small ring in the agent color shows a press:
a `click` or an element action, not `move_cursor` or `scroll`. The tap time of the press goes to the
overlay as `pressedAt`, so a second click at the same point shows a second ring, and a ring after a
move shows only when the cursor arrives. With reduced motion, the cursor jumps and shows no ring.

The agent works in the background, so the target window is often under a window of the user. The
cursor uses the same `covered` areas as the rim as holes in its clip path, so it does not draw over a
window that covers the target. The agent instructions tell the agent to work in the background and
to call `bring_to_front` or `set_window_frame` only when the task needs it. The `background_unavailable`
rule already limits `delivery_mode foreground`. Element actions also reach covered and minimized
windows. The rule is short because `check:agent-context` holds the instruction bytes at their
baseline.

The highlight controller sends the placements to an overlay when they change, and again each second
(`RESEND_AFTER_MS`), so an overlay page that loads again gets them. It reads
`list_windows` every 33 ms while the placements change, and every 100 ms after 1 s with no change. Each
tool call of an agent wakes it at once, so a click does not wait for the slower poll.
`scripts/computer-use-cursor-motion-e2e.ts` measures these rules on the `AgentCursorMotion` story,
with a covering "Mail" window, and writes its report to
`.openbot-build/computer-use-cursor-motion-e2e/`.

The driver lets only one `type_text` at a time into one app process. It refuses a second one at once
with `input_busy`, also when two agents type into two windows of the same app, and the model must
then try again. A `type_text` that names only an `element_token` has no pid in the request, so the
tap sends all `type_text` calls, also those in `run_steps`, one at a time across the agents. A
`type_text` waits until the previous one has its answer, then the tap sends it. The calls after it on
the same connection wait with it, so their order stays the same. Typing takes about 1 s, so the wait
is short. A wait ends after 30 s (`TYPING_WAIT_MAX_MS`): then the tap sends the call, and the driver can
refuse it with `input_busy` as before. When the agent that waits is stopped, its call gets the stopped
answer at once. `bun run test:computer-use-shared-app-typing` (macOS, Accessibility, TextEdit) types from
two agents into two TextEdit documents at the same time, through the tap and straight to the driver.

The tray or menu bar menu shows a "Computer Use" heading and a "Stop <agent name>" item for each
active session, up to `COMPUTER_USE_TRAY_LIMIT` (10). The other sessions go in a "More agents"
submenu. "Stop all Computer Use" shows when 2 or more agents work. The tray stays while a session is
active, also when the app does not keep running in the background.

A stop (`stopAgentComputerUse`) does not stop the turn and does not reset the agent or its thread.
The tap calls the driver's `end_session` tool for each driver session that the agent used, the unnamed
one and each `session` name, on a separate connection. This runs the driver's cleanup: it releases a
held mouse button and ends the agent's own recording, but not the recording of another agent. The tap
does not send `session_end`: the driver reads it as "the proxy has closed" and then refuses each name
from that proxy, also in `start_session` (#25276). The tap keeps the proxy's sockets open: when it
closes them, the proxy stops and the provider gets "Not connected". Each later tool call of that agent gets a local refusal
(`error.computerUse.stoppedByUser`) in answer order, and does not reach the driver. The agent
reads the refusal and continues without Computer Use. The tap follows the agent's running threads
from the `turn-started` and `turn-completed` events. A stop applies to the threads that run at the
time of the stop, and ends when the last of them completes without a continuation. A driver restart keeps the stop in effect.
Another thread of the same agent that ends does not end the stop. When the agent runs no turn, a stop does nothing,
so a late menu click cannot refuse the next turn. When the stop ends, the
tap sends `start_session` on the proxy's connection before the agent's next call in each session that
the stop ended, and drops that answer. It does this until one succeeds, because the driver refuses it
while a call from before the stop still runs. The driver keeps a name that `end_session` ended after
its proxy closes, so the tap keeps the names for each agent: a new provider process, or the next
session on a shared computer, can use the old name. A session that the agent ended itself stays ended.
The driver lets one connection end the session of another. So the tap ends only sessions that the
agent's own live proxies use: it forgets a name when the driver refuses it, because another agent can
hold it, and when the proxy that used it closes, because another agent can take it over.
A `session_begin` from another connection does not revive a session.

When the user turns off Computer Use in the agent's settings, `AgentService` sends the same stop
(`stopComputerUse`), so a running turn loses Computer Use at once. The next turn starts without
the Computer Use server. Turning Computer Use on again during that turn does not end the stop.
`bun run test:computer-use-side-thread` checks that only a change from on to off sends the stop.

A stop stays on the host. A joined server's agent uses the server's display, which the client user
does not see. The chat Stop of the client already stops that turn through the Team API. A client
tray item would need a new Team API capability for a display that the client does not show.

The pinned driver is 0.78.0. On Windows, drivers before 0.76.1 wait with no limit for the app to answer
a click on an element. An app that does not answer holds the driver's one input lane, so each later
click or key also times out after 150 s (#35846). Since trycua/cua#9434 the click waits at most 4 s.
`invoke_menu` still has no limit (#19136). Do not pin 0.79.3 to 0.84.0 as they are: with them,
`scripts/computer-use-stop-e2e.ts` finds no "Stop" item for a working agent in the tray, and from
0.81.1 `scripts/cua-driver-foreground-input-e2e.ts` cannot type into an Electron window on Linux X11
(`foreground_unavailable`). Run both scripts before you pin a newer driver.

On macOS, drivers 0.52.9 to 0.78.0 keep no screenshot frame after a read that ends in
`ax_window_unresolved`: the window exists, but no accessibility window claims it, as with Premiere
Pro. Every pixel action on that window is then refused as `window_never_read`, also in the
foreground, and a new full read does the same again (#14480, upstream trycua/cua#6755). A
screenshot-only read (`include_accessibility_tree: false`, `include_screenshot: true`) has no
accessibility result to fail, so the driver keeps its frame. The agent instructions name that read
on macOS. When a driver release with trycua/cua#8117 is pinned, the rule can go.

Drivers 0.52.9 to 0.78.0 read an empty `screenshot_out_file` as a file path: `get_window_state` then takes a
screenshot also with `include_screenshot: false`, fails to write the PNG to `""`, and fails the
whole read, accessibility tree included (#18369). Some models send `""` for each optional string. So
the tap reads every request line on every platform and removes `screenshot_out_file` when it is
exactly `""`, from a direct `get_window_state` call, from each `get_window_state` step of a
`run_steps` call, and from its `observe`. A line without that empty field goes to the driver as it
is. When a driver release reads an empty path as no path, the rewrite can go.

On a Linux desktop where the driver uses its X11 routes (an X11 session, or XWayland without
`CUA_DRIVER_RS_ENABLE_WAYLAND`) and no separate agent display is set, the tap sends every input
call in the foreground. Background input on X11 adds an XInput2 master pointer and keyboard that
drivers 0.52.9 to 0.78.0 keep until the X server exits, and while it exists Chromium and Electron windows,
OpenBot included, get no keys from the user's keyboard (#15359, upstream trycua/cua#7930). The tap
reads which tools take `delivery_mode` from the tool list, sets `delivery_mode: "foreground"` on
calls to those tools and on each `run_steps` step that names a mode, and leaves a request line that
it cannot parse, or that is too long, unchanged. It also removes `parallel_mouse_drag` from the
tool list, because that tool has no foreground route on X11. The agent instructions on that desktop
say that the app comes to the front for each action. `scripts/cua-driver-foreground-input-e2e.ts`
runs the real driver behind the tap on Xvfb and checks that typed text reaches an Electron window
and that no extra master device appears. When a driver release fixes trycua/cua#7930, the rewrite
can go.

On a Linux desktop where the driver uses its Wayland routes (`cuaDriverDrivesWayland`), drivers
0.41.3 to 0.82.1 start one libei worker for each process and hold its Remote Desktop portal session
for the life of the process. When the compositor closes that session, the worker drops the EIS
connection and does not open a new one, so each later click, key or scroll times out with
`foreground_timeout` until the process ends (#10082). When the portal refuses a new session, for
example while GNOME locks the screen, the worker exits and each later input fails with
`libei worker channel closed` or `libei worker reply channel closed`. The tap marks each input call,
also a `run_steps` call with an input step, and reports its answer to the runtime as worked, failed,
lost (`foreground_timeout`, or a libei or EIS error) or dead (a closed worker channel).

The runtime restarts the driver 1 s after the answer goes to the agent, in two cases:

- A lost input after an input worked in this process, when the driver's portal restore token
  (`cua-driver/libei-persistent.token` in the config folder) was written after this process
  started. The driver writes a new token after each start that the user or a saved grant allows,
  so this process has a live session and no consent dialog can be open. A token from before the
  process can be revoked, and then a click can time out while the dialog is open: a restart would
  close it. After a restart, the runtime waits for a working input before it restarts again.
- A dead worker, when a token exists. The portal request has ended, so no dialog is open. A
  dead-worker restart can come 60 s after the last restart, and each one doubles that gap, up to
  30 min. Only a token that the driver wrote again after the last dead-worker restart, which proves
  that a new portal session started, sets the gap back to 60 s. A working input does not: an
  element click works through accessibility also while the worker is dead. Thus a locked screen
  does not restart the driver on each click, and input comes back after the unlock. When the user
  cancels the dialog of a revoked grant, the dialog comes back less and less often.

The new process reads the saved token, so no consent dialog shows while that grant is valid. The
restart closes active Computer Use connections, as above, so the agent gets Computer Use back after
the tool refresh, usually in its next turn. The driver does not resend the failed action.
`scripts/computer-use-wayland-input-restart-e2e.ts` checks these rules with a fake driver. When a
driver release opens a new portal session after a lost one, the restart can go.

iPhone Mirroring (`com.apple.ScreenContinuity`) drops the window routes of drivers 0.52.9 to 0.78.0 on macOS 26,
and the driver answers `unverifiable` (#14837). A background click stamps the screen point, which
the mirror does not map to the phone (upstream trycua/cua#4920; #5492 changes this only on macOS 27).
A foreground window click is posted to the pid, and the mirror takes no pid-posted tap. Only the
desktop scope reaches it: a click and a scroll at a `get_desktop_state` point go through the global
HID queue, and a scroll first posts real `MouseMoved` events at the point. So the macOS agent
instructions name the desktop scope for iPhone Mirroring, with `bring_to_front` before each click
or scroll, because desktop input goes to the window in front. `get_desktop_state` captures only the
main display, so the agent first moves a mirror on another display there. The mirror samples
HID report state and misses a press shorter than one report, so the daemon gets
`CUA_DRIVER_CLICK_GAP_MS=60` on macOS, in place of the driver's 28 ms. oh-my-pi holds 60 ms and
mirroir-mcp 50 ms for the same reason. A longer hold also suits an `NSButton` tracking loop, which
the driver's own note says can miss a shorter one. When a driver release fixes the window routes,
the rule can go.

### Agents of a joined server

An agent of a joined server can use Computer Use on the member's desktop through `user_computer`
(`client-computer-use-v1`, see [Agents on the member's computer](integrations.md#agents-on-the-members-computer)).
`RemoteComputerUse` (`src/main/client-computer-use.ts`) opens one driver client for each server agent,
on the tap socket of the session ID `remote:<serverId>:<agentId>`
(`CuaDriverRuntime.computerUseAddress`). The tap thus lists it with the local sessions, and the rim,
the cursor, the press rings and the name tag work the same. The name and the color come from the
command; the highlight and the tray read them with `label`. A remote session also keeps the display
awake while it is active. Stop in the tray ends the session and the next call asks again.

The tap ID stays the same for the agent. Each new driver client gets a fresh session
ID. The driver rejects input on an ID that received `session_end`. The tap removes
that ID from the active set. This lets Glide close the driver session after three
idle seconds and resume work on the next request, even if the previous connection
is still closing.

### Agent display on a server

A self-hosted server and the container start two Xvfb displays, and name the agent display in
`OPENBOT_AGENT_DISPLAY`. The agent display has a white root (Xvfb `-wr`), because remote desktop
shows a black root as if no video came. `xsetroot` gives it an arrow pointer, because the default
"×" of an empty display looks like an error, and `-noreset` keeps the arrow.

`scripts/hosting/openbot-desktop` starts Openbox on the agent display, with the configuration and
the flat light theme in `scripts/hosting/desktop/`. Before Openbox starts, `hsetroot` draws the
background: the dark color of the app (`#1a1a1a`) with the OpenBot logo (`desktop/openbot-logo.png`,
the lilac logo with a light name from `@openbot/brand`) in the center, at each display size. Without
`hsetroot`, the white root stays, because a dark screen with no logo looks like no video.

Windows get title bars, and a click focuses and raises a window. A right-click on the empty screen or
on a title bar opens a menu: Terminal (`lxterminal`), Files (`pcmanfm`) and the open windows. A
maximized window thus does not hide the menu. Openbox takes only Alt+Tab, Alt+Shift+Tab and Alt+F4;
all other keys and mouse actions go to the window, so Computer Use input arrives as before. The
configuration has one desktop and no iconify action, so nothing moves the windows of an agent out of
view. The script starts Openbox again when it stops, and exits when the display stops or when
Openbox fails 5 times in a row. When the `openbox` package is missing, it does nothing, so a server
with the old package list keeps the bare display.

Programs from the menu run as the service user, as the agents do, so the Terminal item gives a shell
as that user. Remote control of a computer gives this control on a desktop host too, and only the
roles that the owner permits in Server settings › Remote desktop can use input on the display.
Openbox and the menu programs get the OOM value (500) and the nice value (10) of agent processes, so
a build in that terminal does not take memory or CPU from main. The menu labels are in the Openbox
configuration and are not translated.

A boat hosted server names its desktop `:0`, and OpenBot
runs on an Xvfb display. Electron keeps its own `DISPLAY`: the built-in browser draws its tabs in
the OpenBot window, and under Xvfb a hidden view gives no capture and no clicks, so OpenBot cannot
only hide its window. On Linux, `agent-display.ts` sets `DISPLAY` to the agent display for the
driver daemon, for Sunshine, and in `agentEnvironment` for every agent process. The driver and
Sunshine open the display that `DISPLAY` names, so a screenshot, an input event and the remote
desktop stream all use the agent display, and a program that an agent starts opens there. The
per-display overlays are OpenBot windows, so with an agent display they are not started: nothing
draws the agent cursor or the rim there. `capture_screen` and `list_capture_sources` use Electron's
`desktopCapturer`, which sees only the OpenBot display, so with an agent display they are not
available, and agents take screenshots with the driver.

`openbot.service` holds the Xvfb displays too, and a stop signals each process of the unit at the
same time. An Xvfb that stops first ends OpenBot before it closes its database. So the unit's
`ExecStop` runs `openbot-hosted-server --stop`: it sends `SIGTERM` to OpenBot only, whose PID the
script writes to `$XDG_RUNTIME_DIR/openbot.pid`, and waits for it. Then it waits at most 10 s for
the main process of the unit, so that `xvfb-run` completes its `xauth remove`. An `xauth` that the
stop signal ended left the `~/.Xauthority-c` lock, and each later start failed after 20 to 40 s.
The start also removes these lock files when no `xauth` of the user runs. The container does not
need this: tini signals only OpenBot.

Because the driver draws no cursor, its motion styles do not apply. The renderer plays the driver's
`adaptive` style itself (`agent-cursor-motion.ts`, a port of the driver's `trajectory.rs`): a Fitts
min-jerk glide with a gentle bow, as "Cursor motion" above says. The tap delays only a `type_text` that waits for another
one. The cursor moves independently of the input. The workflow builder cursor uses the same
planner with the regular move duration.

On macOS the daemon gets `CUA_DRIVER_KEEP_DISPLAY_AWAKE=0`, and OpenBot keeps the display awake
itself. The tap starts before the daemon, and the daemon gets the variable only when the tap listens:
without the tap, provider calls go to the daemon directly and OpenBot cannot see them, so the
driver's guard stays on. The driver's own guard holds `PreventUserIdleDisplaySleep` until 600 s after the last tool
call, and `end_session` counts as a call, so the display stayed on for up to 10 minutes after the
agent stopped, against the user's display sleep setting. The tap reports each provider tool call.
`ComputerUseDisplayAwake` (`computer-use-display-awake.ts`) then runs `/usr/bin/caffeinate -d -w
<OpenBot pid>`, the same assertion, from each call. It does not use Electron's `powerSaveBlocker`:
Electron keeps one blocker type for the app, and `prevent-display-sleep` replaces the
`prevent-app-suspension` blocker of Keep this computer awake. With only the display assertion and
the display already off, macOS can idle-sleep and drop remote connections (#20518). `-w` ends the
child when OpenBot exits. When the child ends early, the next call starts a new one. A `turn-completed` event
without `continues` releases it when no turn runs, so the hold stays between the turns of one task, and it is always released 600 s after the last call, as the driver's
guard was. A call outside a turn, such as background provider work, thus keeps the driver's hold
time, and the display never stays on longer than before. The guard exists because display sleep locks the
session, and a locked session gives Computer Use no windows and no input. OpenBot's own
`list_windows` reads for the highlight go to the daemon socket, not to the tap, so they take no hold.

Every copy OpenBot starts gets `CUA_DRIVER_RS_TELEMETRY_ENABLED=0` and
`CUA_DRIVER_RS_UPDATE_CHECK=0`. OpenBot ships the driver, so its vendor analytics are not something
a user chose, and OpenBot pins the version, so a release check could only offer an update OpenBot
would refuse.

The tap also hides `install_extension` and `parse_visual_regions` from the tool list (#22739). The
driver offers them in every build, but the perception extension installs only from a catalog that
Cua signs, and Cua publishes none. OpenBot ships no catalog, so both tools always fail, and an agent
that saw them used a step on them. When OpenBot ships a signed catalog with the pinned driver, the
two tools can show again.

## Remote desktop permission checks and live tests

`RemoteScreenGateway` owns setup checks and live-test session ownership. The optional
`remote-desktop-setup` Team API capability uses separate v4 adapter routes; released codecs remain unchanged.
Diagnostics contain host/account names and permission results and travel only to an authenticated member.
They do not include Sunshine credentials or screen content. The renderer opens macOS settings only through
fixed local IPC actions.

Sunshine checks its own macOS permissions and hosts the temporary native test panel. During a test, native
input is restricted to that panel and tagged for the test. The panel requires both the test tag and the
Sunshine process ID before recording a click or keyboard result. The gateway rejects additional sessions
and display switches during a test and closes the panel when its owning stream disconnects. It does not
interrupt another member's session to start a test.

Local tests use a temporary HTTP listener bound to `127.0.0.1`, without publishing the host or requiring an account. The same single-use viewer grant and cookie checks protect it. The gateway owns the listener and closes it with the test session; its lease expires after three minutes. Local test IPC can address only sessions created for this purpose.

A local video-only test can run without native diagnostics. Its viewer iframe is inert and excluded from keyboard focus; it does not start a native input test or report input success. Local loopback test cookies use HttpOnly, Secure and SameSite=None so the embedded viewer works across the app origin.

A paste in the viewer puts the member's text on the host's clipboard, and then presses the host's
paste keys. Moonlight sends Cmd+V or Ctrl+V as keys and cancels them, so the browser fires no paste
event and the host pastes its own clipboard. The gateway adds `openbot-paste.js` to Moonlight's
`stream.html`. The script keeps the member's paste key from Moonlight, reads the paste event, and
posts the text to `moonlight/openbot-clipboard`. Both routes are under `moonlight/` because the
released Team API adapters forward only that family of viewer routes. The same viewer cookie or
WebRTC session check protects them, and the clipboard route refuses a request from another site.
At the paste event, the script presses the host's paste modifier, Cmd for a macOS host or Ctrl for
other hosts, and releases the member's other held modifiers except Shift. A Win or Super key
released with no key between would open the host's Start menu or Activities. After the upload, the
script presses V. Text that the host
already has from an earlier paste is not sent again, so a copy made on the host stays on its
clipboard. A host with no clipboard writer serves neither route.

The same script watches the stream. Moonlight's viewer says "connected" when the video track
arrives, before a frame, and neither Moonlight Web nor Sunshine can lower the rate during a stream.
On a connection slower than the stream, each lost frame makes the streamer wait for a full frame,
which the connection loses again, so the picture stays black or frozen (#11271). The script counts
the frames that the browser decodes (`framesDecoded` of Moonlight's peer connection). Sunshine
sends at least half the frame rate, also for a still screen, so no frame for 20 s is a stall, or
60 s before the first frame, as the viewer's own stream check waits. The script judges only while
the page shows, a peer connection is up, and the browser reports video. It then reports `error`
with a text that says the connection is too slow, and `connected` again when frames come back.
When Moonlight already reported its own error, such as for a host that stopped, the script stays
quiet, so that text stays and the quality does not change. In the desktop app and the browser, a
stall also sets Moonlight's `bitrate` and `fps` to the phone app's Data saver values (3 Mbit/s,
30 fps) for the streams of that server in the next 24 hours, so Retry shows a picture. The key holds
the server ID, because one viewer origin shows all joined servers. The phone app keeps the quality
from its menu. A Windows host lets Sunshine pick a hardware encoder, and some hardware encoders
(AMD AMF on some drivers) pass Sunshine's start probe but never send a frame that the viewer can
decode (#14210). When no frame came before the stall, the viewer is the only session of a Windows
host, and that host does not use the software encoder yet, the text says that the next connection
uses a different video setting, and the script sends `noPicture` with the `error` report. The host
then writes the `sunshine-software-encoder` marker, with an expiry 7 days later, in the runtime
state folder. Retry closes the only session, so the runtime stops, and the next Sunshine start
writes `encoder = software`. The expiry lets a host go back to the hardware encoder after a false
alarm, such as a slow link, or after a driver update. With more than one session, the host does not
change the encoder: another member may see a picture, and Sunshine does not restart for them.
`scripts/remote-desktop-no-picture-e2e.ts` checks this through the real gateway in a browser. The
host serves this script also when it has no clipboard writer, but then without
the paste part.

The same script also keeps keys from staying down on the host when the viewer runs on a Mac or an
iPad (#3766). macOS browsers often send no `keyup` for a key that is released while Cmd is held.
Moonlight then keeps the key down, and Sunshine repeats it 25 times each second until another key
goes down. The script sends a key pressed with Cmd as a tap: Moonlight gets the real `keydown`, and
then a `keyup` at the next task. When Cmd is released, the script releases each other key that it
still sees as held. When a held key goes down again without `repeat`, the script releases it
first, so the new press reaches the host. A held Cmd shortcut still repeats, because each browser
repeat is another tap. The script reads only trusted events and runs after the paste part, so the
paste key keeps its path. Other viewers do not change.

On Linux, the gateway accepts only an X11 session (`DISPLAY` set, no `WAYLAND_DISPLAY`, and
`XDG_SESSION_TYPE` not `wayland`). Sunshine then runs with X11 capture and software encoding, and
sends input through XTest, so a hosted server under Xvfb needs no uinput device and no extra
capability. On a server with an agent display, Sunshine runs on that display (see
[Agent display on a server](#agent-display-on-a-server)). Linux has no permission checks: an X11 session is ready.

### Host controls

The host owner chooses in Server settings › Remote desktop which roles may start a session
(`owner`, `admins` or `members`; `members` by default) and whether the person at the computer must
allow each session. The section shows for the local server on every platform; the client setup
steps in it stay macOS only. `remote-control-policy-store.ts` keeps both settings in a JSON file in
userData, as the Private network setting does. The route checks the role on `sessions`, `setup`,
`test` and `display`: a new display restarts every open stream.

`remote-control-question.ts` asks with a sheet on the main window. A request is refused when
nobody allows it in 30 s, when a revoke or Stop all ends it, or when a client on a direct HTTP
connection drops it. A WebRTC client has no cancel frame, so its question stays until an answer or
the 30 s end. A released desktop client on direct HTTP stops waiting after 15 s. After Allow, the
runtime can take seconds to start; a revoke or Stop all in that time also refuses the request. A
host with no window refuses every session while the question is on. Both refusals are a 403 with a
localized message and no code: every released protocol rejects an error code it does not know.

The gateway's audit events show the sign: a notification at the first stream of a remote session,
and the tray item with the member's name and **Stop all remote control** while the session exists.
A session with no viewer stream for 60 s ends, so a client that leaves without a close does not
keep its slot. The 60 s start again at each viewer request, so a slow first load, a display switch
or a short reconnect keeps the session. A local test session does not count.

An extra server on the same computer (`local-server-child.ts`) runs its own gateway with its own
policy file and no question, tray or notification. Its members are not covered by the desktop's
settings.

### Remote desktop on the phone

The mobile app shows the host's own Moonlight Web viewer, as the desktop app does
(`apps/mobile/src/features/remote-desktop`). The viewer is code from the host, so it runs in a
plain `react-native-webview`, not in an Expo DOM component: the web view has no `onMessage`, loads
only its loopback address, and cannot call the app. The app calls the page with `injectJavaScript`.

- `modules/remote-viewer-proxy` is a native HTTP and WebSocket server on `127.0.0.1` (Swift and
  Kotlin). It answers 404 to a path without the session's random token and reads only HTTP and
  WebSocket frames. `viewer-proxy.ts` sends each request to the host as a Team API request, and
  rewrites `/v1/remote-screen` in HTML and JavaScript as `RemoteViewerProxy` does on desktop. It
  takes only the routes of its own session.
- The viewer's signaling socket goes over the peer's desktop channel. The hidden peer page
  (`remote-desktop-relay.ts`) relays it with the `remote-stream-v1` frames; the browser live view
  reads the same channel and leaves frames of other streams alone.
- The proxy reads the viewer's `viewer-state` reports on their way to the host, so the screen
  knows when the first frame arrives (the desktop's 60 s limit) and whether the video is direct or
  relayed. A failure report does not close the page: after a display change the host closes the
  stream socket with 4410, and the viewer loads again by itself. During a display change the screen
  says "Switching to <display>…" and keeps the old stream's end report. It shows that report, or a
  switch failure, only when the new stream shows no picture within 30 s.
- The app's page script sets Moonlight's `mlSettings` before the page starts: H.264, a stream no
  wider than 1920 px (Fast, 120 fps, 20 Mbit/s; Smooth, 60 fps, 10 Mbit/s) or 1280 px (Data saver,
  30 fps, 3 Mbit/s), and Moonlight's `mouseRelative` (Trackpad mode) or `pointAndDrag` touch mode.
  Sunshine on macOS captures no faster than the display, so Fast sends more frames only from a
  display of 120 Hz or more. The script also puts the app's background in place of Moonlight's blue
  page, which is a `body::before` layer, and hides Moonlight's stats overlay.
- Connection stats is a sheet. While it is open, the page posts Moonlight's stats once a second to
  `moonlight/openbot-phone-stats`. The proxy answers that one path itself and sends it to no host,
  so the page gets no other way to reach the app. Moonlight's WebRTC values named "…Ms" are running
  totals in seconds, so the sheet shows the time per frame from the change between two samples. Copy
  in the sheet's header copies the shown values and Moonlight's raw values.
  OpenBot's patch hides Moonlight's sidebar, so the app adds a key bar above the phone keyboard.
- Typing sends `keydown` and `keyup` of a US keyboard to the document, as the paste script does.
  Sunshine on macOS does not type text ("Unicode input not yet implemented for MacOS"), so only a
  character with no key goes through Moonlight's `sendText`, which Windows and Linux hosts type.
- Zoom is a transform of Moonlight's `.video-stream` element. That element is `position: fixed`, so
  a transform of a parent would move it out of view. Moonlight's page animates every transform for
  0.25 s, so the script turns off the video's transition: each pan step reads the video's place,
  and a place in mid-animation made the view drift. Moonlight maps a touch through the video's
  bounding box, so a touch lands where the finger is.
- Trackpad mode is Moonlight's `localCursor` touch mode: the finger moves the pointer as on a
  trackpad, and Moonlight sends the pointer's position, so the page knows it. While zoomed in, the
  view follows the pointer when the pointer moves near an edge or under the app's bars. A view that
  the fingers moved away from the pointer stays there until the pointer moves. Moonlight's own pointer drawing is hidden, because
  the computer's pointer is in the video. A pinch zooms and moves the view with the fingers; three
  fingers move the view. For a gesture that the view takes, the script calls Moonlight's
  `onTouchCancel`, so a finger that Moonlight saw first does not click. At any zoom, a two-finger
  drag scrolls the computer and a two-finger tap right-clicks.
- Before a session the phone asks for Face ID, Touch ID or the phone unlock. It ends the session
  when the app leaves the foreground, covers the screen in the app switcher, keeps the phone awake,
  and sets `FLAG_SECURE` on Android.

### Codex tool approvals

Codex saves an “Always allow” tool decision only when the MCP server is in a file-backed
configuration layer. A thread configuration alone does not satisfy this check. Before starting or
resuming a thread with Computer Use, OpenBot registers `computer_use` in the Codex user
configuration through `config/batchWrite`. The new entry contains only a placeholder command
(`openbot-mcp`) and `enabled = false`. The write uses the user layer's version, and an existing entry is left unchanged.
OpenBot does not save the driver socket, environment, or credentials in that entry.

The thread configuration enables the running driver and supplies its current command, arguments,
and environment. It also carries the saved per-tool settings, including `set_value.approval_mode`.
Saved tool settings are also in the session fingerprint. When an approval changes, the next turn
replaces a loaded provider session that holds the old policy.
An agent with Full access does not ask: OpenBot accepts each Computer Use tool consent once and
saves nothing, as it does for other MCP tools. A Workspace only or Ask first agent shows the card,
and Codex keeps "Always allow" per tool and per provider account.
When Computer Use is off for the agent or the driver is unavailable, the thread keeps the saved
entry disabled. A registration failure stops the thread with steps to repair the configuration or
turn off Computer Use. The application-access questions from the driver still use their existing
approval flow.

### Codex's own Computer Use and browser plugins

Codex loads its bundled Computer Use plugins by default (`computer-use@openai-bundled`, which starts
`node_repl` and `cua_node`, and `unified-computer-use@openai-bundled`, which gives `cua_repl`). It also
loads browser plugins: `browser`, `chrome`, `chrome-dev` and `chrome-internal` (all `@openai-bundled`),
and `browser@openai-curated-remote` (the Browser connector `connector_openai_browser`, Codex 0.172).

Every Codex session sets `plugins.<id>.enabled = false` for all of them in the thread configuration,
also for an agent with Computer Use on. The browser part of these plugins needs a browser access host
that only the ChatGPT desktop app gives to the sessions that it starts. In an OpenBot session, each
browser call fails with "The browser access host is unavailable" (openai/codex#57641), also through
`cua_repl`. Their skills can also tell the model to write a `::browser-complete{title="…"}` line, which
only the Codex apps read. Agents use the OpenBot browser, the user's Chrome through the OpenBot
extension, and OpenBot Computer Use (`computer_use`), which stays for an agent with the setting on.
The thread value wins over the user's own Codex file. Codex (0.160 to 0.170) does not read
`features.computer_use`, so OpenBot does not use it.

A loaded session keeps the plugins of its start, so the session fingerprint has the value
`codex-computer-use-off`. A session that started with Codex's own Computer Use on is replaced once at
the next turn, with the usual handoff. Other sessions keep their fingerprint: a resumed session gets
the new browser value, and is not replaced.
