// Drives MuseAgentClient and the installed SDK over real child stdio for issues #2346 and #3356.
// Phase changes only the report folder. Both phases require unique, canonical workspace roots.
import { chmod, mkdir, mkdtemp, readFile, realpath, rm, symlink, writeFile } from "node:fs/promises";
import { join, resolve, toNamespacedPath } from "node:path";
  // As the Muse host: the real path, in the verbatim form on Windows.
  const canonical = (root) => {
    try { return path.toNamespacedPath(fs.realpathSync.native(root)); } catch { return null; }
  };
  if (!p.workspaceRoots.every((root) => canonical(root) === root)) {
    return reject("expected a canonical path");
  }
  // A junction needs no Windows privilege. Other platforms ignore the type.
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
          assert.equal(
            result.requests.filter((entry) => entry.event === "rejected").length,
            result.clientError ? 1 : 0,
  report.passed = report.failureCount === 0 && report.cases.length === 6 && report.tempRemoved;
