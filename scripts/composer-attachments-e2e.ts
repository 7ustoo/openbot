let passed = false;
// An inline image shows only in the text. Delete on its reference moves the file to the row above the
// draft, as for any attachment reference; the row's remove button discards the file.
async function removeImages(editor: Locator, name = "image.png"): Promise<void> {
  const reference = editor.getByRole("button", { name: `Open attached file ${name}`, exact: true });
  while (await reference.count()) {
    const count = await reference.count();
    await reference.first().press("Delete");
    // Other files can stay in the draft, so count the references of this name only.
    await page.waitForFunction(
      ({ expected, name }) =>
        Array.from(
          document.querySelectorAll<HTMLElement>(".composer-editor-surface [data-attachment-reference-id]"),
        ).filter((node) => node.dataset.attachmentReferenceName === name).length === expected,
      { expected: count - 1, name },
    );
  }
  const remove = page.getByRole("button", { name: `Remove ${name}`, exact: true });
}

  await removeImages(editor);
  await removeImages(editor, "pasted-text.txt");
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
  await removeImages(nativeTarget);
  await nativeTarget.fill("");

  // A text paste longer than INPUT_LIMITS.pastedText becomes pasted-text.txt at the caret.
  const longText = `Ünïcödé 😀\ttab\r\nCRLF line\n  indented  \n${"log line 0123456789\n".repeat(300)}`;
  const longTarget = await openAgent("Chief");
  await clearTestDraft(longTarget);
  await longTarget.fill("Draft text ");
  await caretAtEnd(longTarget);
  await pasteCopy(longTarget, { "text/plain": "short paste" });
  assert.equal(await layout(longTarget), "Draft text short paste");
  results.push("A short text paste stays in the message.");
  await caretAtEnd(longTarget);
  await pasteCopy(longTarget, { "text/plain": longText });
  await page.waitForFunction(
    () => document.querySelectorAll(".composer-editor-surface [data-attachment-reference-id]").length === 1,
  );
  assert.equal(await layout(longTarget), "Draft text short paste[pasted-text.txt]");
  const stored = await longTarget.evaluate(async (element) => {
    const id = element.querySelector<HTMLElement>("[data-attachment-reference-id]")?.dataset.attachmentReferenceId;
    const response = await fetch(`openbot-attachment://file/${id}`);
    return { type: response.headers.get("content-type"), text: await response.text() };
  });
  assert.equal(stored.text, longText);
  assert.match(stored.type ?? "", /^text\/plain/u);
  results.push("A long text paste keeps the draft text and stores all its text as pasted-text.txt.");
  await page.screenshot({ path: resolve(out, "long-paste.png") });

  // At the attachment limit, the file cannot come: the error shows and the text goes in the message.
  await caretAtEnd(longTarget);
  await pasteImages(
    longTarget,
    Array.from({ length: 9 }, (_, index) => [...png, index]),
  );
  await page.waitForFunction(
    () => document.querySelectorAll(".composer-editor-surface [data-attachment-reference-id]").length === 10,
  );
  await caretAtEnd(longTarget);
  await pasteCopy(longTarget, { "text/plain": longText });
  await page.getByText("You can attach at most 10 files.", { exact: true }).waitFor();
  assert.ok((await layout(longTarget)).endsWith(longText.replace(/\r\n?/gu, "\n")));
  results.push("At the attachment limit, a long text paste shows the error and keeps the text in the message.");
  await page.screenshot({ path: resolve(out, "long-paste-limit.png") });
  await clearTestDraft(longTarget);
  passed = true;
  writeFileSync(resolve(out, "report.json"), `${JSON.stringify({ results, passed }, null, 2)}\n`);
process.stdout.write(`${JSON.stringify({ results, passed }, null, 2)}\n`);
