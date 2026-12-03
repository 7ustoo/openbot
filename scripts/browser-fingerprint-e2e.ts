import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";

const FINGERPRINT_CASES = 21;

const projectRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const buildRoot = await mkdtemp(join(tmpdir(), "openbot-fingerprint-"));
const reportPath = join(projectRoot, ".openbot-build/browser-fingerprint-e2e/report.json");
const runId = randomUUID();
let sourceSha: string | undefined;
try {
  await mkdir(dirname(reportPath), { recursive: true });
  const entry = join(dirname(reportPath), "browser-fingerprint.mjs");
  const pagePreload = join(dirname(reportPath), "browserPage.cjs");
  await run(process.execPath, [
    "build",
    join(projectRoot, "src/preload/browser-page.ts"),
    "--target=node",
    "--format=cjs",
    "--external=electron",
    `--outfile=${pagePreload}`,
  ]);
  const armPagePreload = join(dirname(reportPath), "browserPageArm64.cjs");
  await run(process.execPath, [
    "build",
    join(projectRoot, "src/preload/browser-page.ts"),
    "--target=node",
    "--format=cjs",
    "--external=electron",
    '--define=process.arch="arm64"',
    `--outfile=${armPagePreload}`,
  ]);
  await run(process.execPath, [
    "build",
    join(projectRoot, "scripts/browser-fingerprint-electron.ts"),
    "--target=node",
    "--format=esm",
    "--external=electron",
    "--external=quickjs-emscripten-core",
    "--external=@jitl/quickjs-wasmfile-release-sync",
      `--page-preload=${pagePreload}`,
      `--arm-page-preload=${armPagePreload}`,
      status: z.literal("passed"),
      cases: z.array(z.string()).min(FINGERPRINT_CASES),
      timings: z.record(z.string(), z.number()),
      runId: z.literal(runId),
      sourceSha: z.literal(sourceSha),
    })
    .parse(JSON.parse(await readFile(reportPath, "utf8")));
  process.stdout.write(
    `${JSON.stringify({ status: report.status, cases: report.cases.length, timings: report.timings, report: reportPath })}\n`,
  );
} catch (error) {
  } catch {}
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
      if (timedOut) reject(new FixtureProcessTimeout("Browser fingerprint fixture timed out."));
      else if (code === 0 && signal === null) resolve();
      else reject(new Error(`Browser fingerprint fixture process failed (${code}).`));
    });
  });
}

    );
  });
}
