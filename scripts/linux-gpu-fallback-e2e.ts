//    A GPU process exit after a GPU context loss, which Chromium restarts, writes no crash file.
// 4. A start that is killed before it is confirmed leaves no crash dump, so the next start tries the GPU
//    once more. A kill of that start, or a crash of the main process, makes the next start use software
//    rendering. A quit that starts confirms the start, also when the teardown is killed before it ends.
// 6. A server composites on the CPU, has WebGL (#6404), and writes no start file, also with
//    `OPENBOT_DISABLE_GPU=0`. A GPU process crash turns off hardware acceleration at the next start,
//    and `OPENBOT_DISABLE_GPU=1` turns it off. Under `xvfb-run` on a computer with no GPU, the report
//    shows SwiftShader as the WebGL renderer of the server step.
import { countCrashDumps } from "../src/main/run-marker";
  webglRenderer: string | null;
  crashDumps: string;
  const contextLost = join(root, "context-lost");
  launch = await start(contextLost, 1_000, {}, ["--context-lost"]);
  assert.equal(existsSync(join(contextLost, GPU_CRASH_FILE)), false, "a context-loss exit writes no crash file");
  await quit(launch);
  launch = await start(contextLost, 1_000);
  steps.push({ step: "after a GPU context loss", ready: launch.ready });
  await quit(launch);
  // 4. A killed start (#6208) gets one retry. A second stop, or a crash (as with SIGTRAP in #992), turns off the GPU.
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

  // 6. A server has no GPU: it composites on the CPU, and the environment value does not change it.
  //    It keeps WebGL on SwiftShader for the sites that its agents open.
  const server = join(root, "server");
  launch = await start(server, 1_000, { OPENBOT_DISABLE_GPU: "0" }, ["--server"]);
  assert.deepEqual(launch.ready.mode, { hardwareAcceleration: true, reason: "server" });
  assert.equal(launch.ready.hardwareAccelerationEnabled, true);
  assert.equal(launch.ready.gpuCompositing.startsWith("enabled"), false, "a server composites on the CPU");
  assert.notEqual(launch.ready.webglRenderer, null, "a server page gets a WebGL context");
  assert.equal(existsSync(join(server, GPU_START_FILE)), false, "a server writes no start file");
  const serverGpuProcess = await until(() => descendantWithType(launch.ready.pid, "gpu-process"), "a GPU process");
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
