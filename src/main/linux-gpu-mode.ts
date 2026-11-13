// patch release keeps the Chromium major version, so it does not make a failing computer stop again.
// On a Wayland session, software rendering starts OpenBot again on XWayland (`linux-wayland-output.ts`).
// A server (`OPENBOT_SERVER=1` or a hosted server) runs under a virtual display with no GPU, so it
// always composites on the CPU. It keeps hardware acceleration for WebGL on SwiftShader (#6404): the
// browser of its agents opens sites such as the Figma editor, which stop without WebGL. A server
// records a GPU process crash and then turns off hardware acceleration, as a desktop does. It writes
// no start file: a server is often stopped soon after a start. `OPENBOT_DISABLE_GPU=1` turns off
// hardware acceleration on a server; `OPENBOT_DISABLE_GPU=0` does not change a server.
// The renderer sandbox stays on in all cases.
// `viz::ExitCode::RESULT_CODE_GPU_EXIT_ON_CONTEXT_LOST`: the GPU process stops on purpose when the GPU
// context is lost (for example after suspend and resume), and Chromium starts it again.
const GPU_EXIT_ON_CONTEXT_LOST = 34;
interface GpuFailureRecord {
  chromium: string;
type LinuxGpuModeReason =
  | "server"
interface LinuxGpuModeInput {
  server: boolean;
  chromiumMajor: string;
function resolveLinuxGpuMode(input: LinuxGpuModeInput): LinuxGpuMode {
  if (!input.server && input.disableGpu === "0") return { hardwareAcceleration: true, reason: "environment-on" };
  if (input.server) return { hardwareAcceleration: true, reason: "server" };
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
    unfinishedStart: linux ? readGpuFailure(join(userDataPath, GPU_START_FILE)) : undefined,
  });
}

  const chromiumMajor = chromiumMajorVersion();
  const mode = readLinuxGpuMode(options.userDataPath, options.server);
    // A second instance can read the start file of a first instance that is still new.
    if (options.ownsInstance && (mode.reason === "gpu-process-crash" || mode.reason === "unfinished-start")) {
          `Remove ${mode.reason === "gpu-process-crash" ? crashPath : startPath}` +
          `${options.server ? "" : " or set OPENBOT_DISABLE_GPU=0"} to try the GPU again.`,
  if (mode.reason === "server") {
    // `disableHardwareAcceleration()` also turns off WebGL, and Chromium has no automatic SwiftShader
    // WebGL fallback. Compositing, raster, 2D canvas and video stay on the CPU, as with that call.
    app.commandLine.appendSwitch("disable-gpu-compositing");
    app.commandLine.appendSwitch("enable-unsafe-swiftshader");
  }
  if (mode.reason !== "server") {
    writeGpuFailure(startPath, chromiumMajor);
    const confirmStart = () => removeFile(startPath);
    void app.whenReady().then(() => setTimeout(confirmStart, options.startConfirmMs ?? DEFAULT_START_CONFIRM_MS));
    // Not `will-quit`: it fires only after the teardown, which can take longer than a stop allows
    // (the shutdown deadline ends with `app.exit`, and `dev:stop` sends SIGKILL after a few seconds).
    app.once("before-quit", confirmStart);
  }
    if (details.reason === "abnormal-exit" && details.exitCode === GPU_EXIT_ON_CONTEXT_LOST) return;
    writeGpuFailure(crashPath, chromiumMajor);
function chromiumMajorVersion(): string {
  return process.versions.chrome?.split(".")[0] ?? "";
}

    return { chromium: parsed.chromium };
function writeGpuFailure(path: string, chromiumMajor: string): void {
