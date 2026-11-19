import { app, BrowserWindow, crashReporter } from "electron";
crashReporter.start({ uploadToServer: false });
  server: process.argv.includes("--server"),
if (process.argv.includes("--hang-on-quit")) app.on("before-quit", (event) => event.preventDefault());
  if (process.argv.includes("--context-lost")) {
    app.emit("child-process-gone", {}, { type: "GPU", reason: "abnormal-exit", exitCode: 34 << 8 });
  }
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
