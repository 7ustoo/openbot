//   A stop with no crash dump since the file was written is a kill or a power loss, not the #992 crash,
//   which Crashpad records: the next start tries the GPU once more and marks its own file `retried`.
//   A start that stops again keeps software rendering on, so a stop that Crashpad misses costs one start (#6208).
// patch release keeps the Chromium major version, so it does not make a failing computer stop again.
// On a Wayland session, software rendering starts OpenBot again on XWayland (`linux-wayland-output.ts`).
// A server (`OPENBOT_SERVER=1` or a hosted server) runs under a virtual display with no GPU, so it
// always composites on the CPU. It keeps hardware acceleration for WebGL on SwiftShader (#6404): the
// browser of its agents opens sites such as the Figma editor, which stop without WebGL. A server
// records a GPU process crash and then turns off hardware acceleration, as a desktop does. It writes
// no start file: a server is often stopped soon after a start. `OPENBOT_DISABLE_GPU=1` turns off
// hardware acceleration on a server; `OPENBOT_DISABLE_GPU=0` does not change a server.
// Software rendering has no GPU mode left to fall back to. Chromium then ends the whole app after three
// recent GPU process exits ("GPU process isn't usable. Goodbye."), also when Linux kills the GPU process
// for memory (#12520). A start with software rendering turns that limit off, so Chromium starts the GPU
// process again each time. Many exits in a short time are a GPU process that cannot start: OpenBot then
// quits through its normal teardown, rather than restart the GPU process forever.
// A start with hardware acceleration keeps the limit: it makes Chromium fall back to software rendering.
// The renderer sandbox stays on in all cases.
import { mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { countCrashDumps } from "./run-marker";
// `viz::ExitCode::RESULT_CODE_GPU_EXIT_ON_CONTEXT_LOST`: the GPU process stops on purpose when the GPU
// context is lost (for example after suspend and resume), and Chromium starts it again. On Linux,
// `exitCode` is the raw `waitpid` status (#12262): an exit with code 34 is `34 << 8`.
const GPU_EXIT_ON_CONTEXT_LOST = 34 << 8;
/** With software rendering, this many GPU process exits in `GPU_RESTART_LOOP_WINDOW_MS` quit OpenBot. */
const GPU_RESTART_LOOP_LIMIT = 10;
const GPU_RESTART_LOOP_WINDOW_MS = 60_000;
interface GpuFailureRecord {
  chromium: string;
  /** Start file only: that start was the one retry after a stop with no crash dump. */
  retried: boolean;
}

/** A start file that an earlier start left. */
interface UnfinishedStart extends GpuFailureRecord {
  /** Crashpad wrote a dump after the file was written. */
  crashed: boolean;
type LinuxGpuModeReason =
  | "server"
  | "unfinished-start-retry"
interface LinuxGpuModeInput {
  server: boolean;
  chromiumMajor: string;
  unfinishedStart: UnfinishedStart | undefined;
function resolveLinuxGpuMode(input: LinuxGpuModeInput): LinuxGpuMode {
  if (!input.server && input.disableGpu === "0") return { hardwareAcceleration: true, reason: "environment-on" };
  if (input.server) return { hardwareAcceleration: true, reason: "server" };
    if (input.unfinishedStart.crashed || input.unfinishedStart.retried) {
      return { hardwareAcceleration: false, reason: "unfinished-start" };
    }
    return { hardwareAcceleration: true, reason: "unfinished-start-retry" };
  /** `OPENBOT_SERVER=1` or a hosted server: a virtual display with no GPU. */
  server: boolean;
/** Reads the evidence and decides if this start uses hardware acceleration. It changes nothing. */
export function readLinuxGpuMode(userDataPath: string, server: boolean): LinuxGpuMode {
  const linux = process.platform === "linux";
  return resolveLinuxGpuMode({
    platform: process.platform,
    server,
    disableGpu: process.env.OPENBOT_DISABLE_GPU,
    chromiumMajor: chromiumMajorVersion(),
    crash: linux ? readGpuFailure(join(userDataPath, GPU_CRASH_FILE)) : undefined,
    unfinishedStart: linux ? readUnfinishedStart(join(userDataPath, GPU_START_FILE)) : undefined,
  });
}

  const chromiumMajor = chromiumMajorVersion();
  const mode = readLinuxGpuMode(options.userDataPath, options.server);
    app.commandLine.appendSwitch("disable-gpu-process-crash-limit");
    if (options.ownsInstance) quitOnGpuRestartLoop();
    // A second instance can read the start file of a first instance that is still new.
    if (options.ownsInstance && (mode.reason === "gpu-process-crash" || mode.reason === "unfinished-start")) {
          `Remove ${mode.reason === "gpu-process-crash" ? crashPath : startPath}` +
          `${options.server ? "" : " or set OPENBOT_DISABLE_GPU=0"} to try the GPU again.`,
  if (options.ownsInstance && mode.reason === "unfinished-start-retry") {
    logger.warn("The previous start stopped before it was confirmed, with no crash dump. The GPU gets one more start.");
  }
  if (mode.reason === "server") {
    // `disableHardwareAcceleration()` also turns off WebGL, and Chromium has no automatic SwiftShader
    // WebGL fallback. Compositing, raster, 2D canvas and video stay on the CPU, as with that call.
    app.commandLine.appendSwitch("disable-gpu-compositing");
    app.commandLine.appendSwitch("enable-unsafe-swiftshader");
  }
  if (mode.reason !== "server") {
    writeGpuFailure(startPath, chromiumMajor, mode.reason === "unfinished-start-retry");
    const confirmStart = () => removeFile(startPath);
    void app.whenReady().then(() => setTimeout(confirmStart, options.startConfirmMs ?? DEFAULT_START_CONFIRM_MS));
    // Not `will-quit`: it fires only after the teardown, which can take longer than a stop allows
    // (the shutdown deadline ends with `app.exit`, and `dev:stop` sends SIGKILL after a few seconds).
    app.once("before-quit", confirmStart);
  }
    if (details.reason === "abnormal-exit" && details.exitCode === GPU_EXIT_ON_CONTEXT_LOST) return;
    writeGpuFailure(crashPath, chromiumMajor);
/**
 * Without the crash limit, Chromium starts a GPU process that cannot start again and again, and the
 * main process does nothing else. This listener does little per exit, so that such a loop cannot hold
 * the main process (a Linux patch of Claude Desktop shows the risk). It writes no crash file: the
 * start already uses software rendering.
 */
function quitOnGpuRestartLoop(): void {
  const exits: number[] = [];
  let quitting = false;
  app.once("before-quit", () => {
    quitting = true;
  });
  app.on("child-process-gone", (_event, details) => {
    if (quitting || details.type !== "GPU" || details.reason === "clean-exit") return;
    // Monotonic: a clock that goes back must not keep old exits in the window.
    const now = performance.now();
    while (exits.length > 0 && now - (exits[0] ?? now) >= GPU_RESTART_LOOP_WINDOW_MS) exits.shift();
    exits.push(now);
    if (exits.length < GPU_RESTART_LOOP_LIMIT) {
      logger.warn(`The GPU process stopped (${details.reason}, exit code ${details.exitCode}). It starts again.`);
      return;
    }
    quitting = true;
    logger.error(
      `The GPU process stopped ${GPU_RESTART_LOOP_LIMIT} times in ${GPU_RESTART_LOOP_WINDOW_MS / 1000} s, so OpenBot quits.`,
    );
    app.quit();
  });
}

function chromiumMajorVersion(): string {
  return process.versions.chrome?.split(".")[0] ?? "";
}

    return { chromium: parsed.chromium, retried: parsed.retried === true };
function readUnfinishedStart(path: string): UnfinishedStart | undefined {
  const record = readGpuFailure(path);
  if (!record) return undefined;
  // With no time, every dump counts: the start then keeps software rendering, as before #6208.
  let writtenAt = 0;
  try {
    writtenAt = statSync(path).mtimeMs;
  } catch (error) {
    logger.warn(`Unable to read the time of ${path}:`, toLogValue(error));
  }
  // No upper limit: a clock that goes back after a reboot must not hide a dump.
  return { ...record, crashed: countCrashDumps(app.getPath("crashDumps"), writtenAt, Number.POSITIVE_INFINITY) > 0 };
}

function writeGpuFailure(path: string, chromiumMajor: string, retried = false): void {
    writeFileSync(path, JSON.stringify({ version: 1, chromium: chromiumMajor, ...(retried ? { retried } : {}) }));
