import { chmod, mkdir, mkdtemp, readFile, realpath, rm, symlink, writeFile } from "node:fs/promises";
import { join, resolve, toNamespacedPath } from "node:path";
import { completeLines } from "./complete-lines";
const out = resolve(import.meta.dirname, "../.openbot-build/muse-workspace-roots-e2e", phase.slice(8));
  if (message.method === "task/list") {
    if (!sessionId || p.sessionId !== sessionId) return reject("session mismatch");
    result({ tasks: [] });
    return;
  }
  const canonical = (root) => {
    try { return path.toNamespacedPath(fs.realpathSync.native(root)); } catch { return null; }
  };
  if (!p.workspaceRoots.every((root) => canonical(root) === root)) {
    return reject("expected a canonical path");
  }
  return completeLines(await readFile(file, "utf8"))
  const linkedCwd = join(root, "linked-workspace");
  const linkedShared = join(root, "linked-shared");
  await symlink(cwd, linkedCwd, "junction");
  await symlink(shared, linkedShared, "junction");
  const realCwd = toNamespacedPath(await realpath(cwd));
  const realShared = toNamespacedPath(await realpath(shared));
    { name: "control", cwd, roots: [], expected: [realCwd] },
    { name: "duplicate-input", cwd, roots: [cwd, shared, shared], expected: [realCwd, realShared] },
    { name: "linked-roots", cwd: linkedCwd, roots: [linkedShared, shared], expected: [realCwd, realShared] },
              { cwd: scenario.cwd, runtimeWorkspaceRoots: scenario.roots, ...(threadId ? { threadId } : {}) },
            result.requests
              .filter((entry) => entry.event === "request" && entry.method !== "task/list")
              .map((entry) => entry.method),
          assert.equal(
            result.requests.filter((entry) => entry.event === "rejected").length,
            result.clientError ? 1 : 0,
  report.passed = report.failureCount === 0 && report.cases.length === 6 && report.tempRemoved;
