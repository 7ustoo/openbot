import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";

const EMPTY_RESPONSE_CASES = 5;

const projectRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const buildRoot = await mkdtemp(join(tmpdir(), "openbot-empty-response-"));
const reportPath = join(projectRoot, ".openbot-build/browser-empty-response-e2e/report.json");
const runId = randomUUID();
let sourceSha: string | undefined;
try {
  await mkdir(dirname(reportPath), { recursive: true });
  const entry = join(dirname(reportPath), "browser-empty-response.mjs");
  await run(process.execPath, [
    "build",
    join(projectRoot, "scripts/browser-empty-response-electron.ts"),
    "--target=node",
    "--format=esm",
    "--external=electron",
    "--external=quickjs-emscripten-core",
    "--external=@jitl/quickjs-wasmfile-release-sync",
      status: z.literal("passed"),
      cases: z.array(z.string()).min(EMPTY_RESPONSE_CASES),
      runId: z.literal(runId),
      sourceSha: z.literal(sourceSha),
    })
    .parse(JSON.parse(await readFile(reportPath, "utf8")));
  } catch {}
  if (error instanceof FixtureProcessTimeout) {
    await writeFile(
      reportPath,
      `${JSON.stringify(
        {
      `${JSON.stringify(
        {
      clearTimeout(force);
      reject(error);
    });
    child.once("exit", (code, signal) => {
      clearTimeout(timeout);
      clearTimeout(force);
      if (timedOut) reject(new FixtureProcessTimeout("Browser empty response fixture timed out."));
      else if (code === 0 && signal === null) resolve();
      else reject(new Error(`Browser empty response fixture process failed (${code}).`));
    });
  });
}

    );
  });
}
