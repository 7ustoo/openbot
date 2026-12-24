import { randomUUID } from "node:crypto";
import { chmod, copyFile, mkdir, readdir, rename, rm, stat, utimes } from "node:fs/promises";
import { join } from "node:path";

const UNCHANGED_COPY_KEPT_MS = 7 * 24 * 60 * 60 * 1000;
const COPY_TIME_BEFORE_OPEN_MS = 60_000;
const FILE_TIME_PRECISION_SECONDS = 2;

interface OpenedAttachment {
  id: string;
  path: string;
  fileName: string;
}

const runningCopies = new Map<string, Promise<string>>();

export function openedAttachmentsFolder(downloadsRoot: string): string {
  return join(downloadsRoot, "Opened");
}

export function openedCopy(root: string, attachment: OpenedAttachment): Promise<string> {
  const running = runningCopies.get(attachment.id);
  if (running) return running;
  const copy = findOrCopy(root, attachment).finally(() => runningCopies.delete(attachment.id));
  runningCopies.set(attachment.id, copy);
  return copy;
}

export async function removeOldOpenedCopies(root: string, keptKey?: string): Promise<void> {
  const names = await folderNames(root);
  await Promise.allSettled(
    names.filter((name) => attachmentKey(name) !== keptKey).map((name) => removeOldCopy(root, name)),
  );
}

async function findOrCopy(root: string, attachment: OpenedAttachment): Promise<string> {
  const key = attachment.id.replace(/[^a-z0-9_-]/gi, "-");
  await removeOldOpenedCopies(root, key);
  for (const name of await folderNames(root)) {
    if (attachmentKey(name) !== key) continue;
    const folder = join(root, name);
    const target = join(folder, attachment.fileName);
    if (!(await isFile(target))) continue;
    await touch(folder);
    return target;
  }
  return copyTo(root, key, attachment.path, attachment.fileName);
}

async function copyTo(root: string, key: string, source: string, fileName: string): Promise<string> {
  const stored = await stat(source);
  const copySeconds = Math.max(0, Math.floor(Math.min(stored.mtimeMs, Date.now() - COPY_TIME_BEFORE_OPEN_MS) / 1000));
  const folder = join(root, `${key}-${copySeconds.toString(36)}`);
  const partial = join(folder, `.${randomUUID()}`);
  const target = join(folder, fileName);
  await mkdir(folder, { recursive: true, mode: 0o700 });
  try {
    await copyFile(source, partial);
    await chmod(partial, 0o600);
    await utimes(partial, copySeconds, copySeconds);
    await rename(partial, target);
  } catch (error) {
    await rm(partial, { force: true });
    throw error;
  }
  return target;
}

async function removeOldCopy(root: string, name: string): Promise<void> {
  const folder = join(root, name);
  const [file, ...others] = await readdir(folder);
  if (!file || others.length > 0) return;
  const [folderInfo, fileInfo] = await Promise.all([stat(folder), stat(join(folder, file))]);
  const copySeconds = Number.parseInt(name.slice(name.lastIndexOf("-") + 1), 36);
  const unchanged = Math.abs(fileInfo.mtimeMs / 1000 - copySeconds) <= FILE_TIME_PRECISION_SECONDS;
  if (unchanged && Date.now() - folderInfo.mtimeMs > UNCHANGED_COPY_KEPT_MS)
    await rm(folder, { recursive: true, force: true });
}

function attachmentKey(folderName: string): string {
  return folderName.slice(0, folderName.lastIndexOf("-"));
}

function folderNames(root: string): Promise<string[]> {
  return readdir(root).catch(() => []);
}

function isFile(path: string): Promise<boolean> {
  return stat(path).then(
    (info) => info.isFile(),
    () => false,
  );
}

async function touch(folder: string): Promise<void> {
  const now = new Date();
  await utimes(folder, now, now).catch(() => undefined);
}
