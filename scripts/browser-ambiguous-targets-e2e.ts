import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";

/** The case count of `browser-ambiguous-targets-electron.ts`. A case that stops running fails the check. */
const AMBIGUOUS_TARGET_CASES = 11;

const projectRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const buildRoot = await mkdtemp(join(tmpdir(), "openbot-ambiguous-targets-"));
const reportPath = join(projectRoot, ".openbot-build/browser-ambiguous-targets-e2e/report.json");
const runId = randomUUID();
let sourceSha: string | undefined;
try {
  await mkdir(dirname(reportPath), { recursive: true });
  // run_script loads the QuickJS WebAssembly from node_modules, so the entry sits in the project to
  // resolve it.
  const entry = join(dirname(reportPath), "browser-ambiguous-targets.mjs");
  await run(process.execPath, [
    "build",
    join(projectRoot, "scripts/browser-ambiguous-targets-electron.ts"),
    "--target=node",
    "--external=quickjs-emscripten-core",
    "--external=@jitl/quickjs-wasmfile-release-sync",
      status: z.literal("passed"),
      cases: z.array(z.string()).min(AMBIGUOUS_TARGET_CASES),
      runId: z.literal(runId),
      sourceSha: z.literal(sourceSha),
    })
    .parse(JSON.parse(await readFile(reportPath, "utf8")));
  // Machine-readable summary of the completed case count.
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
      if (timedOut) reject(new FixtureProcessTimeout("Browser ambiguous target fixture timed out."));
      else if (code === 0 && signal === null) resolve();
      else reject(new Error(`Browser ambiguous target fixture process failed (${code}).`));
    });
  });
}

    );
  });
}
