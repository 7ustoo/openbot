// 6. A server uses software rendering and writes no start file, also with `OPENBOT_DISABLE_GPU=0`.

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
