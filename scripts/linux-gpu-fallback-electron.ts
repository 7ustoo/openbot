  server: process.argv.includes("--server"),
// `--hang-on-quit`: a teardown that does not end, as when `dev:stop` or the shutdown deadline stops it.
if (process.argv.includes("--hang-on-quit")) app.on("before-quit", (event) => event.preventDefault());
  // `--context-lost`: the exit of a GPU process that Chromium restarts after a GPU context loss.
  // A test cannot make the driver lose the context, so it sends the event that Electron sends.
  if (process.argv.includes("--context-lost")) {
    app.emit("child-process-gone", {}, { type: "GPU", reason: "abnormal-exit", exitCode: 34 });
  }
