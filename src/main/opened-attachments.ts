import { randomUUID } from "node:crypto";
import { chmod, copyFile, mkdir, readdir, rename, rm, stat, utimes } from "node:fs/promises";
import { join } from "node:path";

const UNCHANGED_COPY_KEPT_MS = 7 * 24 * 60 * 60 * 1000;
const COPY_TIME_BEFORE_STORED_MS = 60_000;
const FILE_TIME_PRECISION_MS = 2000;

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

export async function removeOldOpenedCopies(root: string, keptFolder?: string): Promise<void> {
  const names = await folderNames(root);
  await Promise.allSettled(names.filter((name) => name !== keptFolder).map((name) => removeOldCopy(root, name)));
}

async function findOrCopy(root: string, attachment: OpenedAttachment): Promise<string> {
  const storedTime = Math.floor((await stat(attachment.path)).mtimeMs);
  const folderName = `${attachment.id.replace(/[^a-z0-9_-]/gi, "-")}-${storedTime.toString(36)}`;
  await removeOldOpenedCopies(root, folderName);
  const folder = join(root, folderName);
  const target = join(folder, attachment.fileName);
  if (await isFile(target)) await touch(folder);
  else await copyTo(folder, target, attachment.path, unchangedCopyTime(storedTime));
  return target;
}

async function copyTo(folder: string, target: string, source: string, copyTime: Date): Promise<void> {
  const partial = join(folder, `.${randomUUID()}`);
  await mkdir(folder, { recursive: true, mode: 0o700 });
  try {
    await copyFile(source, partial);
    await chmod(partial, 0o600);
    await utimes(partial, copyTime, copyTime);
    await rename(partial, target);
  } catch (error) {
    await rm(partial, { force: true });
    throw error;
  }
}

async function removeOldCopy(root: string, name: string): Promise<void> {
  const folder = join(root, name);
  const [file, ...others] = await readdir(folder);
  if (!file || others.length > 0) return;
  const [folderInfo, fileInfo] = await Promise.all([stat(folder), stat(join(folder, file))]);
  const storedTime = Number.parseInt(name.slice(name.lastIndexOf("-") + 1), 36);
  const unchanged = Math.abs(fileInfo.mtimeMs - unchangedCopyTime(storedTime).getTime()) <= FILE_TIME_PRECISION_MS;
  if (unchanged && Date.now() - folderInfo.mtimeMs > UNCHANGED_COPY_KEPT_MS)
    await rm(folder, { recursive: true, force: true });
}

function unchangedCopyTime(storedTime: number): Date {
  return new Date(storedTime - COPY_TIME_BEFORE_STORED_MS);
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
