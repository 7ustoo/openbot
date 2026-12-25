import { randomUUID } from "node:crypto";
import { chmod, copyFile, mkdir, readdir, rename, rm, stat, utimes } from "node:fs/promises";
import { join } from "node:path";
import { runCauseEffect } from "../backend/effect-boundary";
import { sha256File } from "../backend/file-hash";

const UNCHANGED_COPY_KEPT_MS = 7 * 24 * 60 * 60 * 1000;
const VERSION_CHARACTERS = 12;

interface OpenedAttachment {
  id: string;
  path: string;
  fileName: string;
}

const runningCopies = new Map<string, Promise<string>>();
let lastTurn: Promise<void> = Promise.resolve();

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
  const folderName = `${attachment.id.replace(/[^a-z0-9_-]/gi, "-")}-${await contentVersion(attachment.path)}`;
  const folder = join(root, folderName);
  const target = join(folder, attachment.fileName);
  await inTurn(async () => {
    await touch(folder);
    if (!(await isFile(target))) await copyTo(folder, target, attachment.path);
  });
  void removeOldOpenedCopies(root, folderName);
  return target;
}

async function copyTo(folder: string, target: string, source: string): Promise<void> {
  const partial = join(folder, `.${randomUUID()}`);
  await mkdir(folder, { recursive: true, mode: 0o700 });
  try {
    await copyFile(source, partial);
    await chmod(partial, 0o600);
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
  const copy = join(folder, file);
  if (!(await isOld(folder, copy)) || !name.endsWith(`-${await contentVersion(copy)}`)) return;
  await inTurn(async () => {
    if (await isOld(folder, copy)) await rm(folder, { recursive: true, force: true });
  });
}

async function isOld(...paths: string[]): Promise<boolean> {
  const infos = await Promise.all(paths.map((path) => stat(path)));
  return infos.every((info) => Date.now() - info.mtimeMs > UNCHANGED_COPY_KEPT_MS);
}

function inTurn(work: () => Promise<void>): Promise<void> {
  const turn = lastTurn.then(work);
  lastTurn = turn.catch(() => undefined);
  return turn;
}

async function contentVersion(path: string): Promise<string> {
  const { size } = await stat(path);
  return (await runCauseEffect(sha256File(path, size))).slice(0, VERSION_CHARACTERS);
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
