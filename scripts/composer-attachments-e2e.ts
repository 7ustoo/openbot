let passed = false;
// An inline image shows only in the text. Delete on its reference moves the file to the row above the
// draft, as for any attachment reference; the row's remove button discards the file.
async function removeImages(editor: Locator, name = "image.png"): Promise<void> {
  const reference = editor.getByRole("button", { name: `Open attached file ${name}`, exact: true });
  while (await reference.count()) {
    const count = await reference.count();
    await reference.first().press("Delete");
    await page.waitForFunction(
      (expected) =>
        document.querySelectorAll(".composer-editor-surface [data-attachment-reference-id]").length === expected,
      count - 1,
    );
  }
  const remove = page.getByRole("button", { name: `Remove ${name}`, exact: true });
}

  await removeImages(editor);
  // The copy of the app gives the text and HTML without the app styles, not the native rich text.
  const textCopy = await copy(source);
  assert.equal(textCopy["text/plain"], "Before  after");
  assert.ok(textCopy["text/html"]?.includes("Before"));
  assert.ok(!/style=|class=|data-openbot-composer-fragment/u.test(textCopy["text/html"] ?? ""));
  results.push("A selection without attachments copies its text without the app styles.");
  await removeImages(source);
  // A list in the right shape, with a path in place of the bytes.
  const pathItem = await page.evaluate(
    `window.openbot.agent.importAttachmentData([{ name: "passwd", mimeType: "text/plain", path: "/etc/passwd" }], "local").then(() => null, error => error.message)`,
  );
  assert.ok(typeof pathItem === "string", "An item without bytes must be refused.");

  // A picked file has no bytes in memory. The removal waits until the copy has read the file.
  const picked = [...png, 1];
  const pickedPath = resolve(out, "picked.png");
  writeFileSync(pickedPath, new Uint8Array(picked));
  await openAgent("Chief");
  await clearTestDraft(source);
  await source.fill("See the file");
  await page.locator("input[data-openbot-attachment-picker]").setInputFiles(pickedPath);
  const removePicked = page.getByRole("button", { name: "Remove picked.png", exact: true });
  await removePicked.waitFor();
  const pickedCopy = await copy(source);
  await removePicked.click();
  await removePicked.waitFor({ state: "detached" });
  await source.fill("");
  const pickedTarget = await openAgent("Launch");
  await clearTestDraft(pickedTarget);
  await pasteCopy(pickedTarget, pickedCopy);
  );
  assert.deepEqual(
    (await images(pickedTarget)).map((entry) => hash(entry.bytes)),
    [hash(picked)],
  );
  await removeImages(pickedTarget, "picked.png");
  await pickedTarget.fill("");
  results.push("A copied file from disk survives its removal from the source draft.");
  await openAgent("Builder");
  passed = true;
  writeFileSync(resolve(out, "report.json"), `${JSON.stringify({ results, passed }, null, 2)}\n`);
process.stdout.write(`${JSON.stringify({ results, passed }, null, 2)}\n`);
