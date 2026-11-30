import { countCrashDumps } from "../src/main/run-marker";
  webglRenderer: string | null;
  crashDumps: string;
  const crashRecord = JSON.parse(readFileSync(join(data, GPU_CRASH_FILE), "utf8"));
  assert.equal(crashRecord.version, 2, "the crash file has the current record version");
  assert.notEqual(launch.ready.webglRenderer, null, "a desktop page gets a WebGL context in software rendering");
  let softwareGpuProcess = await until(() => descendantWithType(launch.ready.pid, "gpu-process"), "a GPU process");
  for (let exit = 0; exit < 3; exit += 1) softwareGpuProcess = await stopGpuProcess(launch, softwareGpuProcess);
  steps.push({ step: "software start after 3 GPU process exits", ready: launch.ready, gpuProcess: softwareGpuProcess });
  launch = await start(data, 1_000);
  assert.deepEqual(launch.ready.mode, { hardwareAcceleration: false, reason: "gpu-process-crash" });
  softwareGpuProcess = await until(() => descendantWithType(launch.ready.pid, "gpu-process"), "a GPU process");
  let looping = true;
  void launch.exited.then(() => {
    looping = false;
  });
  while (looping) {
    process.kill(softwareGpuProcess, "SIGKILL");
    const previous = softwareGpuProcess;
    const next = await until(
      () => !looping || descendantWithType(launch.ready.pid, "gpu-process", previous),
      "a new GPU process or the quit",
    );
    if (typeof next === "number") softwareGpuProcess = next;
  }
  assert.equal(await launch.exited, 0, "a GPU process restart loop ends with a clean quit");
  steps.push({ step: "software start with a GPU process restart loop", ready: launch.ready });
  await writeFile(join(data, GPU_CRASH_FILE), JSON.stringify({ version: 2, chromium: "0" }));
  const staleRecords = join(root, "stale-records");
  await mkdir(staleRecords, { recursive: true });
  const staleRecord = JSON.stringify({ version: 1, chromium: crashRecord.chromium });
  await writeFile(join(staleRecords, GPU_CRASH_FILE), staleRecord);
  await writeFile(join(staleRecords, GPU_START_FILE), staleRecord);
  launch = await start(staleRecords, 600_000);
  assert.deepEqual(launch.ready.mode, { hardwareAcceleration: true, reason: "default" });
  assert.equal(launch.ready.hardwareAccelerationEnabled, true);
  await quit(launch);
  steps.push({ step: "records from a version before the false-crash fixes", ready: launch.ready });
  const contextLost = join(root, "context-lost");
  launch = await start(contextLost, 1_000, {}, ["--context-lost"]);
  assert.equal(existsSync(join(contextLost, GPU_CRASH_FILE)), false, "a context-loss exit writes no crash file");
  await quit(launch);
  launch = await start(contextLost, 1_000);
  steps.push({ step: "after a GPU context loss", ready: launch.ready });
  await quit(launch);
  launch = await start(killed, 600_000);
  assert.deepEqual(launch.ready.mode, { hardwareAcceleration: true, reason: "unfinished-start-retry" });
  assert.equal(launch.ready.hardwareAccelerationEnabled, true);
  steps.push({ step: "retry after a killed start", ready: launch.ready });
  await killTree(launch.ready.pid, launch.exited);
  steps.push({ step: "after a killed retry", ready: launch.ready });
  await quit(launch);
  const crashed = join(root, "crashed-start");
  launch = await start(crashed, 600_000);
  launch.child.stdin?.write("crash\n");
  await launch.exited;
  const crashDumps = launch.ready.crashDumps;
  await until(
    () => countCrashDumps(crashDumps, 0, Number.POSITIVE_INFINITY) > 0,
    "the main process crash writes a dump",
  );
  launch = await start(crashed, 1_000);
  assert.deepEqual(launch.ready.mode, { hardwareAcceleration: false, reason: "unfinished-start" });
  steps.push({ step: "after a crashed start", ready: launch.ready });
  const hung = join(root, "hung-quit");
  launch = await start(hung, 600_000, {}, ["--hang-on-quit"]);
  launch.child.stdin?.write("quit\n");
  await until(() => !existsSync(join(hung, GPU_START_FILE)), "a quit that starts removes the start file");
  await killTree(launch.ready.pid, launch.exited);
  launch = await start(hung, 1_000);
  steps.push({ step: "after a killed teardown", ready: launch.ready });
  await quit(launch);
  assert.equal(launch.ready.webglRenderer, null, "OPENBOT_DISABLE_GPU=1 turns off WebGL");

  const server = join(root, "server");
  launch = await start(server, 1_000, { OPENBOT_DISABLE_GPU: "0" }, ["--server"]);
  assert.deepEqual(launch.ready.mode, { hardwareAcceleration: true, reason: "server" });
  assert.equal(launch.ready.gpuCompositing.startsWith("enabled"), false, "a server composites on the CPU");
  assert.notEqual(launch.ready.webglRenderer, null, "a server page gets a WebGL context");
  assert.equal(existsSync(join(server, GPU_START_FILE)), false, "a server writes no start file");
  assert.match(launch.ready.webglRenderer ?? "", /SwiftShader/iu, "a server runs WebGL on SwiftShader");
  const serverGpuProcess = await until(() => descendantWithType(launch.ready.pid, "gpu-process"), "a GPU process");
  assert.equal(
    processArguments(serverGpuProcess).includes("--use-angle=swiftshader-webgl"),
    true,
    "a server starts its GPU process on SwiftShader",
  );
  assert.equal(
    readFileSync(join(OUT, `electron-${launchCount}.log`), "utf8").includes("Exiting GPU process"),
    false,
    "a server GPU process starts with no failed hardware start",
  );
  steps.push({ step: "server", ready: launch.ready, gpuProcess: serverGpuProcess });
  process.kill(serverGpuProcess, "SIGSEGV");
  await until(() => existsSync(join(server, GPU_CRASH_FILE)), "a server GPU crash writes the crash file");
  await quit(launch);
  launch = await start(server, 1_000, {}, ["--server"]);
  assert.deepEqual(launch.ready.mode, { hardwareAcceleration: false, reason: "gpu-process-crash" });
  assert.equal(launch.ready.hardwareAccelerationEnabled, false);
  steps.push({ step: "server after gpu crash", ready: launch.ready });
  await quit(launch);
  launch = await start(join(root, "server-forced-software"), 1_000, { OPENBOT_DISABLE_GPU: "1" }, ["--server"]);
  assert.deepEqual(launch.ready.mode, { hardwareAcceleration: false, reason: "environment-off" });
  steps.push({ step: "server with OPENBOT_DISABLE_GPU=1", ready: launch.ready });
async function start(
  userData: string,
  confirmMs: number,
  environment: Record<string, string> = {},
  extraArguments: string[] = [],
): Promise<Launch> {
async function stopGpuProcess(launch: Launch, gpuProcess: number): Promise<number> {
  process.kill(gpuProcess, "SIGKILL");
  const next = await until(() => descendantWithType(launch.ready.pid, "gpu-process", gpuProcess), "a new GPU process");
  assert.equal(launch.child.exitCode ?? launch.child.signalCode, null, "the app runs after a GPU process exit");
  return next;
}

function processArguments(pid: number): string[] {
  return readFileSync(`/proc/${pid}/cmdline`, "utf8").split(/[\0 ]/u);
}

function descendantWithType(root: number, type: string, except?: number): number | undefined {
    if (pid === except) return false;
