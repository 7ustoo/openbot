// does and opens a window with a blurred backdrop. It reports the WebGL renderer of the page.
// quits the app, so the app also quits when the test stops. A "crash" line crashes the main process.
import { app, BrowserWindow, crashReporter } from "electron";
// As `src/main/index.ts`, with its default `crashDumps` path: the next start reads the dumps.
crashReporter.start({ uploadToServer: false });
  server: process.argv.includes("--server"),
// `--hang-on-quit`: a teardown that does not end, as when `dev:stop` or the shutdown deadline stops it.
if (process.argv.includes("--hang-on-quit")) app.on("before-quit", (event) => event.preventDefault());
  // `--context-lost`: the exit of a GPU process that Chromium restarts after a GPU context loss.
  // A test cannot make the driver lose the context, so it sends the event that Electron sends. On
  // Linux, its `exitCode` is the raw `waitpid` status: exit code 34 is `34 << 8` (#12262).
  if (process.argv.includes("--context-lost")) {
    app.emit("child-process-gone", {}, { type: "GPU", reason: "abnormal-exit", exitCode: 34 << 8 });
  }
  // The renderer name shows if WebGL runs on the GPU driver or on SwiftShader, or is null without WebGL.
  const webglRenderer: string | null = await window.webContents.executeJavaScript(
    `(() => {
      const gl = document.createElement("canvas").getContext("webgl");
      if (!gl) return null;
      const info = gl.getExtension("WEBGL_debug_renderer_info");
      return String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
    })()`,
  );
      webglRenderer,
      crashDumps: app.getPath("crashDumps"),
    if (chunk.includes("crash")) process.crash();
