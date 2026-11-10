import { createHash } from "node:crypto";
import { emptyInstanceTransferService as service } from "./instance-transfer-e2e-fixture";
const sha256 = createHash("sha256").update(bytes).digest("hex");
  await run(previous.exportForMember(exportInput, "export-member"));
  // An upload in parts that the previous process did not finish, and one that it finished.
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
/** Parts of an upload and an export are files of the same folder: a restart removes them too. */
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

      ["parts-restart-and-owner", () => checkChunks(root)],
