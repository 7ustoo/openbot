import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { withoutElectronRuntimeFlags } from "./electron-spawn-env";

const CASES = 6;

const projectRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const buildRoot = await mkdtemp(join(tmpdir(), "openbot-onepassword-proxy-"));
const reportPath = join(projectRoot, ".openbot-build/onepassword-proxy-e2e/report.json");
const runId = randomUUID();
try {
  await mkdir(dirname(reportPath), { recursive: true });
  await rm(reportPath, { force: true });
  const entry = join(buildRoot, "onepassword-proxy.mjs");
  await run(process.execPath, [
    "build",
    join(projectRoot, "scripts/onepassword-proxy-electron.ts"),
    "--target=node",
    "--format=esm",
    "--external=electron",
    `--outfile=${entry}`,
  ]);
  const sourceSha = (await output("git", ["rev-parse", "HEAD"])).trim();
  await run(
    join(projectRoot, "node_modules/.bin/electron"),
    [
      ...(process.platform === "linux" ? ["--no-sandbox", "--ozone-platform=headless"] : []),
      entry,
    ],
    true,
  );
  const report = z
    .object({
      status: z.literal("passed"),
      cases: z.array(z.string()).length(CASES),
      runId: z.literal(runId),
      sourceSha: z.literal(sourceSha),
    })
    .parse(JSON.parse(await readFile(reportPath, "utf8")));
  process.stdout.write(`${JSON.stringify({ status: report.status, cases: report.cases, report: reportPath })}\n`);
    });
    const timeout = setTimeout(() => child.kill("SIGKILL"), 120_000);
    child.once("error", (error) => {
      clearTimeout(timeout);
      reject(error);
    });
    child.once("exit", (code, signal) => {
      clearTimeout(timeout);
      if (code === 0 && signal === null) resolve();
      else reject(new Error(`1Password proxy fixture process failed (${code ?? signal}).`));
    });
  });
}

    child.once("exit", (code) => (code === 0 ? resolve(text) : reject(new Error("Unable to read the source SHA."))));
  });
}
