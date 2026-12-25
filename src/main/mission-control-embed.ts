import { IPC_ENDPOINTS } from "@openbot/contracts/ipc";
import {
  isMissionControlBounds,
  MISSION_CONTROL_PARTITION,
  type MissionControlBounds,
  type MissionControlState,
  parseMissionControlUrl,
} from "@openbot/contracts/mission-control";
import { BrowserWindow, session, shell, type WebContents, WebContentsView } from "electron";
import { sendToRenderer } from "./renderer-ipc";

interface EmbedRecord {
  view: WebContentsView;
  window: BrowserWindow;
  url: string;
}

export class MissionControlEmbed {
  readonly #views = new Map<number, EmbedRecord>();
  #sessionReady = false;

  show(sender: WebContents, url: string, bounds: MissionControlBounds): void {
    const parsed = parseMissionControlUrl(url);
    if (parsed === null || !isMissionControlBounds(bounds)) throw new Error("Invalid Mission Control view.");
    const window = this.#windowOf(sender);
    const record = this.#record(sender, window);
    this.#place(record, window, bounds);
    if (record.url !== parsed) this.#load(record, parsed);
    record.view.setVisible(true);
  }

  hide(sender: WebContents): void {
    const record = this.#views.get(sender.id);
    if (!record) return;
    record.view.setVisible(false);
  }

  setBounds(sender: WebContents, bounds: MissionControlBounds): void {
    if (!isMissionControlBounds(bounds)) throw new Error("Invalid Mission Control bounds.");
    const record = this.#views.get(sender.id);
    if (!record || record.window.isDestroyed()) return;
    this.#place(record, record.window, bounds);
  }

  navigate(sender: WebContents, url: string): void {
    const parsed = parseMissionControlUrl(url);
    if (parsed === null) throw new Error("Invalid Mission Control URL.");
    const record = this.#views.get(sender.id);
    if (!record) return;
    this.#load(record, parsed);
  }

  reload(sender: WebContents): void {
    const record = this.#views.get(sender.id);
    if (!record || record.view.webContents.isDestroyed()) return;
    record.view.webContents.reload();
  }

  drop(senderId: number): void {
    const record = this.#views.get(senderId);
    if (!record) return;
    this.#views.delete(senderId);
    this.#destroy(record);
  }

  #windowOf(sender: WebContents): BrowserWindow {
    const window = BrowserWindow.fromWebContents(sender);
    if (!window || window.isDestroyed()) throw new Error("Mission Control needs an OpenBot window.");
    return window;
  }

  #record(sender: WebContents, window: BrowserWindow): EmbedRecord {
    const existing = this.#views.get(sender.id);
    if (existing && existing.window === window && !existing.view.webContents.isDestroyed()) return existing;
    if (existing) this.drop(sender.id);
    this.#prepareSession();
    const view = new WebContentsView({
      webPreferences: {
        partition: MISSION_CONTROL_PARTITION,
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
        nodeIntegrationInSubFrames: false,
        webviewTag: false,
        webSecurity: true,
        allowRunningInsecureContent: false,
      },
    });
    view.setBackgroundColor("#080a0f");
    view.setVisible(false);
    const contents = view.webContents;
    contents.setWindowOpenHandler(({ url }) => {
      const parsed = parseMissionControlUrl(url);
      if (parsed !== null) void shell.openExternal(parsed);
      return { action: "deny" };
    });
    contents.on("will-navigate", (event, targetUrl) => {
      if (parseMissionControlUrl(targetUrl) === null) event.preventDefault();
    });
    contents.on("did-navigate", () => this.#announce(sender, contents));
    contents.on("did-navigate-in-page", () => this.#announce(sender, contents));
    contents.on("did-start-loading", () => this.#announce(sender, contents));
    contents.on("did-stop-loading", () => this.#announce(sender, contents));
    window.contentView.addChildView(view);
    const record = { view, window, url: "" };
    this.#views.set(sender.id, record);
    sender.once("destroyed", () => this.drop(sender.id));
    window.once("closed", () => this.drop(sender.id));
    return record;
  }

  #prepareSession(): void {
    if (this.#sessionReady) return;
    this.#sessionReady = true;
    const embedSession = session.fromPartition(MISSION_CONTROL_PARTITION, { cache: true });
    embedSession.setPermissionCheckHandler(() => false);
    embedSession.setPermissionRequestHandler((_contents, _permission, callback) => {
      callback(false);
    });
  }

  #load(record: EmbedRecord, url: string): void {
    record.url = url;
    void record.view.webContents.loadURL(url);
  }

  #place(record: EmbedRecord, window: BrowserWindow, bounds: MissionControlBounds): void {
    const zoomFactor = window.webContents.getZoomFactor();
    record.view.setBounds({
      x: Math.round(bounds.x * zoomFactor),
      y: Math.round(bounds.y * zoomFactor),
      width: Math.round(bounds.width * zoomFactor),
      height: Math.round(bounds.height * zoomFactor),
    });
  }

  #announce(sender: WebContents, contents: WebContents): void {
    if (sender.isDestroyed() || contents.isDestroyed()) return;
    const state: MissionControlState = { url: contents.getURL(), loading: contents.isLoading() };
    sendToRenderer(BrowserWindow.fromWebContents(sender), IPC_ENDPOINTS.missionControl.state, state);
  }

  #destroy(record: EmbedRecord): void {
    if (!record.window.isDestroyed()) record.window.contentView.removeChildView(record.view);
    if (!record.view.webContents.isDestroyed()) record.view.webContents.close();
  }
}
