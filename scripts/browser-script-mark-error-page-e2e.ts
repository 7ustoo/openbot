import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
const buildRoot = await mkdtemp(join(tmpdir(), "openbot-script-mark-"));
const reportPath = join(projectRoot, ".openbot-build/browser-script-mark-error-page-e2e/report.json");
const runId = randomUUID();
let sourceSha: string | undefined;
try {
  await mkdir(dirname(reportPath), { recursive: true });
  const entry = join(buildRoot, "browser-script-mark-error-page.mjs");
  await run(process.execPath, [
    "build",
    join(projectRoot, "scripts/browser-script-mark-error-page-electron.ts"),
    "--target=node",
      status: z.literal("passed"),
      cases: z.array(z.string()).length(4),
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
      if (timedOut) reject(new FixtureProcessTimeout("Browser script mark fixture timed out."));
      else if (code === 0 && signal === null) resolve();
      else reject(new Error(`Browser script mark fixture process failed (${code}).`));
    });
  });
}

    );
  });
}
