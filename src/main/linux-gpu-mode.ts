import { mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { app, type Details, powerMonitor } from "electron";
import { countCrashDumps } from "./run-marker";
const GPU_RECORD_VERSION = 2;
const GPU_EXIT_ON_CONTEXT_LOST = 34 << 8;
const GPU_RESTART_LOOP_LIMIT = 10;
const GPU_RESTART_LOOP_WINDOW_MS = 60_000;
interface GpuFailureRecord {
  chromium: string;
  retried: boolean;
}

interface UnfinishedStart extends GpuFailureRecord {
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
  server: boolean;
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
  if (runsWebGlOnCpu(mode, options.server)) app.commandLine.appendSwitch("enable-unsafe-swiftshader");
    app.commandLine.appendSwitch("disable-gpu-process-crash-limit");
    if (options.ownsInstance) quitOnGpuRestartLoop();
    if (options.ownsInstance && (mode.reason === "gpu-process-crash" || mode.reason === "unfinished-start")) {
          `Remove ${mode.reason === "gpu-process-crash" ? crashPath : startPath}` +
          `${options.server ? "" : " or set OPENBOT_DISABLE_GPU=0"} to try the GPU again.`,
  if (options.ownsInstance && mode.reason === "unfinished-start-retry") {
    logger.warn("The previous start stopped before it was confirmed, with no crash dump. The GPU gets one more start.");
  }
  if (mode.reason === "server") startGpuProcessOnSwiftShader(options.ownsInstance);
  if (mode.reason !== "server") {
    writeGpuFailure(startPath, chromiumMajor, mode.reason === "unfinished-start-retry");
    const confirmStart = () => removeFile(startPath);
    void app.whenReady().then(() => setTimeout(confirmStart, options.startConfirmMs ?? DEFAULT_START_CONFIRM_MS));
    app.once("before-quit", confirmStart);
  }
  let stopping = false;
  const stop = () => {
    stopping = true;
  };
  app.once("before-quit", stop);
  void app.whenReady().then(() => powerMonitor.on("shutdown", stop));
    if (stopping || details.type !== "GPU" || !GPU_FAILURE_REASONS.has(details.reason)) return;
    if (details.reason === "abnormal-exit" && details.exitCode === GPU_EXIT_ON_CONTEXT_LOST) return;
    writeGpuFailure(crashPath, chromiumMajor);
function runsWebGlOnCpu(mode: LinuxGpuMode, server: boolean): boolean {
  return server ? mode.reason === "server" : mode.reason !== "environment-off";
}

function startGpuProcessOnSwiftShader(ownsInstance: boolean): void {
  app.commandLine.appendSwitch("disable-gpu-compositing");
  app.commandLine.appendSwitch("use-gl", "angle");
  app.commandLine.appendSwitch("use-angle", "swiftshader-webgl");
  app.commandLine.appendSwitch("disable-gpu-process-crash-limit");
  if (ownsInstance) quitOnGpuRestartLoop();
}

function quitOnGpuRestartLoop(): void {
  const exits: number[] = [];
  let quitting = false;
  app.once("before-quit", () => {
    quitting = true;
  });
  app.on("child-process-gone", (_event, details) => {
    if (quitting || details.type !== "GPU" || details.reason === "clean-exit") return;
    if (details.reason === "abnormal-exit" && details.exitCode === GPU_EXIT_ON_CONTEXT_LOST) return;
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

    if (!isDynamicRecord(parsed) || parsed.version !== GPU_RECORD_VERSION || !isString(parsed.chromium))
      return undefined;
    return { chromium: parsed.chromium, retried: parsed.retried === true };
function readUnfinishedStart(path: string): UnfinishedStart | undefined {
  const record = readGpuFailure(path);
  if (!record) return undefined;
  let writtenAt = 0;
  try {
    writtenAt = statSync(path).mtimeMs;
  } catch (error) {
    logger.warn(`Unable to read the time of ${path}:`, toLogValue(error));
  }
  return { ...record, crashed: countCrashDumps(app.getPath("crashDumps"), writtenAt, Number.POSITIVE_INFINITY) > 0 };
}

function writeGpuFailure(path: string, chromiumMajor: string, retried = false): void {
    writeFileSync(
      path,
      JSON.stringify({ version: GPU_RECORD_VERSION, chromium: chromiumMajor, ...(retried ? { retried } : {}) }),
    );
