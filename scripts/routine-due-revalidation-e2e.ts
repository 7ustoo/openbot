//
// Run: bun scripts/routine-due-revalidation-e2e.ts
// It writes .openbot-build/routine-due-revalidation-e2e/report.json and exits non-zero on a failure.
import { type ChildProcess, spawn } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
const OUTPUT_BYTES = 256 * 1024;
      hooks: { emit: () => {}, ownsRoutine: () => true, hasRoutine: () => true, requireKnownAgent: () => {} },
        routineThread: () => null,
        routineDeleted: () => Effect.void,
async function crashChild(root: string, kind: ScheduleKind): Promise<never> {
const cases: CaseResult[] = [];
  cases.push(row);
  for (const child of children) child.kill("SIGKILL");
  for (const root of ownedRoots) await rm(root, { recursive: true, force: true });
  const passed = cases.length === CASES.length + 2 && cases.every((row) => row.passed);
  await mkdir(OUT, { recursive: true });
  await writeFile(join(OUT, "report.json"), `${safe(JSON.stringify({ passed, cases }, null, 2))}\n`);
  process.stdout.write(`${passed ? "PASS" : "FAIL"}: report in ${join(OUT, "report.json")}\n`);
  if (!passed) process.exitCode = 1;
