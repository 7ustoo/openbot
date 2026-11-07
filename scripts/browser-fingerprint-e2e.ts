import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";

/** The case count of `browser-fingerprint-electron.ts`. A case that stops running fails the check. */
const FINGERPRINT_CASES = 15;

const projectRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const buildRoot = await mkdtemp(join(tmpdir(), "openbot-fingerprint-"));
const reportPath = join(projectRoot, ".openbot-build/browser-fingerprint-e2e/report.json");
const runId = randomUUID();
let sourceSha: string | undefined;
try {
  await mkdir(dirname(reportPath), { recursive: true });
  // The QuickJS sandbox loads its WebAssembly file next to its own module, so it stays in
  // node_modules, and the entry sits in the project to resolve it.
  const entry = join(dirname(reportPath), "browser-fingerprint.mjs");
  // The tab preload, built as electron-vite builds it: one CommonJS file that requires only Electron.
  const pagePreload = join(dirname(reportPath), "browserPage.cjs");
  await run(process.execPath, [
    "build",
    join(projectRoot, "src/preload/browser-page.ts"),
    "--target=node",
    "--format=cjs",
    "--external=electron",
    `--outfile=${pagePreload}`,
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
      status: z.literal("passed"),
      cases: z.array(z.string()).min(FINGERPRINT_CASES),
      timings: z.record(z.string(), z.number()),
      runId: z.literal(runId),
      sourceSha: z.literal(sourceSha),
    })
    .parse(JSON.parse(await readFile(reportPath, "utf8")));
  // Machine-readable summary of the completed case count.
  process.stdout.write(
    `${JSON.stringify({ status: report.status, cases: report.cases.length, timings: report.timings, report: reportPath })}\n`,
  );
} catch (error) {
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
