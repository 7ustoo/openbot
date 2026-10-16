//    A GPU process exit after a GPU context loss, which Chromium restarts, writes no crash file.
//    that starts confirms the start, also when the teardown is killed before it ends.
// 6. A server uses software rendering and writes no start file, also with `OPENBOT_DISABLE_GPU=0`.
  const contextLost = join(root, "context-lost");
  launch = await start(contextLost, 1_000, {}, ["--context-lost"]);
  assert.equal(existsSync(join(contextLost, GPU_CRASH_FILE)), false, "a context-loss exit writes no crash file");
  await quit(launch);
  launch = await start(contextLost, 1_000);
  steps.push({ step: "after a GPU context loss", ready: launch.ready });
  await quit(launch);
  const hung = join(root, "hung-quit");
  launch = await start(hung, 600_000, {}, ["--hang-on-quit"]);
  launch.child.stdin?.write("quit\n");
  await until(() => !existsSync(join(hung, GPU_START_FILE)), "a quit that starts removes the start file");
  await killTree(launch.ready.pid, launch.exited);
  launch = await start(hung, 1_000);
  steps.push({ step: "after a killed teardown", ready: launch.ready });
  await quit(launch);

  // 6. A server has no GPU: software rendering, and the environment value does not change it.
  const server = join(root, "server");
  launch = await start(server, 1_000, { OPENBOT_DISABLE_GPU: "0" }, ["--server"]);
  assert.deepEqual(launch.ready.mode, { hardwareAcceleration: false, reason: "server" });
  assert.equal(existsSync(join(server, GPU_START_FILE)), false, "a server writes no start file");
  steps.push({ step: "server", ready: launch.ready });
async function start(
  userData: string,
  confirmMs: number,
  environment: Record<string, string> = {},
  extraArguments: string[] = [],
): Promise<Launch> {
