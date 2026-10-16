// patch release keeps the Chromium major version, so it does not make a failing computer stop again.
// A server (`OPENBOT_SERVER=1` or a hosted server) runs under a virtual display with no GPU, so it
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
  if (input.server) return { hardwareAcceleration: false, reason: "server" };
  /** `OPENBOT_SERVER=1` or a hosted server: a virtual display with no GPU. */
  server: boolean;
  const chromiumMajor = process.versions.chrome?.split(".")[0] ?? "";
    server: options.server,
    chromiumMajor,
    // A second instance can read the start file of a first instance that is still new.
    if (options.ownsInstance && (mode.reason === "gpu-process-crash" || mode.reason === "unfinished-start")) {
  writeGpuFailure(startPath, chromiumMajor);
  // Not `will-quit`: it fires only after the teardown, which can take longer than a stop allows
  // (the shutdown deadline ends with `app.exit`, and `dev:stop` sends SIGKILL after a few seconds).
  app.once("before-quit", confirmStart);
    if (details.reason === "abnormal-exit" && details.exitCode === GPU_EXIT_ON_CONTEXT_LOST) return;
    writeGpuFailure(crashPath, chromiumMajor);
    return { chromium: parsed.chromium };
function writeGpuFailure(path: string, chromiumMajor: string): void {
