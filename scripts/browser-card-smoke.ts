import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
const buildRoot = await mkdtemp(join(tmpdir(), "openbot-card-smoke-"));
const reportPath = join(projectRoot, ".openbot-build/browser-card-smoke/report.json");
const runId = randomUUID();
let sourceSha: string | undefined;
try {
  await mkdir(dirname(reportPath), { recursive: true });
  const entry = join(buildRoot, "browser-card.mjs");
  await run(process.execPath, [
    "build",
    join(projectRoot, "scripts/browser-card-electron.ts"),
    "--target=node",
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
      if (timedOut) reject(new FixtureProcessTimeout("Browser card fixture timed out."));
      else if (code === 0 && signal === null) resolve();
      else reject(new Error(`Browser card fixture process failed (${code}).`));
    });
  });
}

    );
  });
}
