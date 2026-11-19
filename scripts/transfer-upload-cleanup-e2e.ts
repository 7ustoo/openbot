import { createHash } from "node:crypto";
import { emptyInstanceTransferService as service } from "./instance-transfer-e2e-fixture";
const sha256 = createHash("sha256").update(bytes).digest("hex");
  await run(previous.exportForMember(exportInput, "export-member"));
  const upload = await run(previous.chunks.beginUpload({ size: bytes.length, sha256 }, "parts-owner"));
  await run(
    previous.chunks.writePart({ uploadId: upload.uploadId, index: 0, sha256 }, async () => bytes, "parts-owner"),
  );
  await run(previous.chunks.beginExport(exportInput, "parts-owner"));
  assert.equal(orphans.length, 5);
  if (firstWriter === "export") exported = await run(current.exportForMember(exportInput, "export-member"));
  if (!exported) exported = await run(current.exportForMember(exportInput, "export-member"));
    run(current.exportForMember(exportInput, "export-member")),
    run(current.exportForMember(exportInput, "export-member")),
async function checkChunks(root: string): Promise<void> {
  const directory = join(root, "chunks", "instance-transfer-uploads");
  const orphans = await restart(directory);
  const current = service(directory);
  const upload = await run(current.chunks.beginUpload({ size: bytes.length, sha256 }, "alice"));
  for (const orphan of orphans) {
    await assert.rejects(readFile(join(directory, orphan)), { code: "ENOENT" }, `Old file remains: ${orphan}`);
  }
  assert.deepEqual(await names(directory), [`${upload.uploadId}.part`]);
  const part = { uploadId: upload.uploadId, index: 0, sha256 };
  await assert.rejects(run(current.chunks.writePart(part, async () => bytes, "bob")));
  await run(current.chunks.writePart(part, async () => bytes, "alice"));
  await assert.rejects(run(current.chunks.finishUpload(upload.uploadId, "bob")));
  const preview = await run(current.chunks.finishUpload(upload.uploadId, "alice"));
  await verifyArchives(directory, 1);
  await run(current.apply({ token: preview.token, keys: [], includeSettings: false }, "alice"));
  assert.deepEqual(await names(directory), []);
  const exported = await run(current.chunks.beginExport(exportInput, "alice"));
  await verifyArchives(directory, 1);
  await run(current.chunks.finishExport(exported.exportId, "bob"));
  await verifyArchives(directory, 1);
  await run(current.chunks.finishExport(exported.exportId, "alice"));
  assert.deepEqual(await names(directory), []);
}

async function checkOverlappingUploads(root: string): Promise<void> {
  const directory = join(root, "overlapping", "instance-transfer-uploads");
  const current = service(directory);
  const part = (uploadId: string) => ({ uploadId, index: 0, sha256 });
  const first = await run(current.chunks.beginUpload({ size: bytes.length, sha256 }, "alice"));
  const second = await run(current.chunks.beginUpload({ size: bytes.length, sha256 }, "alice"));
  assert.equal(second.uploadId, first.uploadId);
  await run(current.chunks.writePart(part(first.uploadId), async () => bytes, "alice"));
  const [preview, joined] = await Promise.all([
    run(current.chunks.finishUpload(first.uploadId, "alice")),
    run(current.chunks.finishUpload(second.uploadId, "alice")),
  ]);
  assert.equal(joined.token, preview.token);
  const late = await run(current.chunks.writePart(part(second.uploadId), async () => bytes, "alice"));
  assert.equal(late.receivedBytes, bytes.length);
  assert.equal((await run(current.chunks.finishUpload(second.uploadId, "alice"))).token, preview.token);
  const third = await run(current.chunks.beginUpload({ size: bytes.length, sha256 }, "alice"));
  assert.deepEqual([third.uploadId, third.received], [first.uploadId, [0]]);
  await assert.rejects(run(current.chunks.writePart(part(first.uploadId), async () => bytes, "bob")));
  await assert.rejects(run(current.chunks.finishUpload(first.uploadId, "bob")));
  await verifyArchives(directory, 1);
  await run(current.apply({ token: preview.token, keys: [], includeSettings: false }, "alice"));
  assert.deepEqual(await names(directory), []);
  const afterApply = await run(current.chunks.beginUpload({ size: bytes.length, sha256 }, "alice"));
  assert.notEqual(afterApply.uploadId, first.uploadId);
  assert.deepEqual(afterApply.received, []);
  await assert.rejects(run(current.chunks.finishUpload(first.uploadId, "alice")));
  await run(current.chunks.abortUpload(afterApply.uploadId, "alice"));
  const wrong = createHash("sha256").update("another file").digest("hex");
  const failed = await run(current.chunks.beginUpload({ size: bytes.length, sha256: wrong }, "carol"));
  await run(current.chunks.writePart(part(failed.uploadId), async () => bytes, "carol"));
  await assert.rejects(run(current.chunks.finishUpload(failed.uploadId, "carol")));
  await assert.rejects(run(current.chunks.writePart(part(failed.uploadId), async () => bytes, "carol")));
  const retried = await run(current.chunks.beginUpload({ size: bytes.length, sha256: wrong }, "carol"));
  assert.notEqual(retried.uploadId, failed.uploadId);
  assert.deepEqual(retried.received, []);
  await run(current.chunks.abortUpload(retried.uploadId, "carol"));
  assert.deepEqual(await names(directory), []);
}

      ["parts-restart-and-owner", () => checkChunks(root)],
      ["overlapping-uploads", () => checkOverlappingUploads(root)],
