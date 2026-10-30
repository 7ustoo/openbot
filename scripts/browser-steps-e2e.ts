import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
const buildRoot = await mkdtemp(join(tmpdir(), "openbot-browser-steps-"));
const reportPath = join(projectRoot, ".openbot-build/browser-steps-e2e/report.json");
const runId = randomUUID();
let sourceSha: string | undefined;
try {
  await mkdir(dirname(reportPath), { recursive: true });
  // The QuickJS sandbox loads its WebAssembly file next to its own module, so it stays in
  // node_modules, and the entry sits in the project to resolve it.
  const entry = join(dirname(reportPath), "browser-steps.mjs");
  await run(process.execPath, [
    "build",
    join(projectRoot, "scripts/browser-steps-electron.ts"),
    "--target=node",
    "--format=esm",
    "--external=electron",
    "--external=quickjs-emscripten-core",
    "--external=@jitl/quickjs-wasmfile-release-sync",
      status: z.literal("passed"),
      cases: z.array(z.string()).min(25),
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
      if (timedOut) reject(new FixtureProcessTimeout("Browser steps fixture timed out."));
      else if (code === 0 && signal === null) resolve();
      else reject(new Error(`Browser steps fixture process failed (${code}).`));
    });
  });
}

    );
  });
}
