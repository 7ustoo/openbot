import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
const buildRoot = await mkdtemp(join(tmpdir(), "openbot-element-notes-"));
const reportPath = join(projectRoot, ".openbot-build/browser-element-notes-e2e/report.json");
const runId = randomUUID();
let sourceSha: string | undefined;
try {
  await mkdir(dirname(reportPath), { recursive: true });
  const entry = join(buildRoot, "browser-element-notes.mjs");
  await run(process.execPath, [
    "build",
    join(projectRoot, "scripts/browser-element-notes-electron.ts"),
    "--target=node",
      status: z.literal("passed"),
      cases: z.array(z.string()).min(12),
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
      if (timedOut) reject(new FixtureProcessTimeout("Browser element notes fixture timed out."));
      else if (code === 0 && signal === null) resolve();
      else reject(new Error(`Browser element notes fixture process failed (${code}).`));
    });
  });
}

    );
  });
}
