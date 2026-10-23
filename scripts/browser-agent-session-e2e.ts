import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
const buildRoot = await mkdtemp(join(tmpdir(), "openbot-agent-session-"));
const reportPath = join(projectRoot, ".openbot-build/browser-agent-session-e2e/report.json");
const runId = randomUUID();
let sourceSha: string | undefined;
try {
  await mkdir(dirname(reportPath), { recursive: true });
  const entry = join(buildRoot, "browser-agent-session.mjs");
  await run(process.execPath, [
    "build",
    join(projectRoot, "scripts/browser-agent-session-electron.ts"),
    "--target=node",
      status: z.literal("passed"),
      cases: z.array(z.string()).length(16),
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
      if (timedOut) reject(new FixtureProcessTimeout("Browser agent session fixture timed out."));
      else if (code === 0 && signal === null) resolve();
      else reject(new Error(`Browser agent session fixture process failed (${code}).`));
    });
  });
}

    );
  });
}
