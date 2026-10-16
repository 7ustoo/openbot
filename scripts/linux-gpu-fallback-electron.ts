  server: process.argv.includes("--server"),
// `--hang-on-quit`: a teardown that does not end, as when `dev:stop` or the shutdown deadline stops it.
if (process.argv.includes("--hang-on-quit")) app.on("before-quit", (event) => event.preventDefault());
