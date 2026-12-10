import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
const buildRoot = await mkdtemp(join(tmpdir(), "openbot-dock-overlay-"));
const reportPath = join(projectRoot, ".openbot-build/browser-dock-overlay-e2e/report.json");
const runId = randomUUID();
let sourceSha: string | undefined;
try {
  await mkdir(dirname(reportPath), { recursive: true });
  const entry = join(buildRoot, "browser-dock-overlay.mjs");
  await run(process.execPath, [
    "build",
    join(projectRoot, "scripts/browser-dock-overlay-electron.ts"),
    "--target=node",
      status: z.literal("passed"),
      cases: z.array(z.string()).min(7),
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
      if (timedOut) reject(new FixtureProcessTimeout("Browser dock overlay fixture timed out."));
      else if (code === 0 && signal === null) resolve();
      else reject(new Error(`Browser dock overlay fixture process failed (${code}).`));
    });
  });
}

    );
  });
}
