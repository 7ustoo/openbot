let passed = false;
  Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR4nGOw+Q8AAXoBPJdZhK8AAAAASUVORK5CYII=", "base64"),
async function removeImages(editor: Locator, name = "image.png"): Promise<void> {
  const reference = editor.getByRole("button", { name: `Open attached file ${name}`, exact: true });
  while (await reference.count()) {
    const count = await reference.count();
    await reference.first().press("Delete");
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
  const textCopy = await copy(source);
  assert.equal(textCopy["text/plain"], "Before  after");
  assert.ok(textCopy["text/html"]?.includes("Before"));
  assert.ok(!/style=|class=|data-openbot-composer-fragment/u.test(textCopy["text/html"] ?? ""));
  results.push("A selection without attachments copies its text without the app styles.");
  const release = await source.evaluateHandle((element, bytes) => {
    const file = new File([new Uint8Array(bytes)], "image.png", { type: "image/png" });
    const gate = Promise.withResolvers<void>();
    file.arrayBuffer = async () => {
      await gate.promise;
      return Blob.prototype.arrayBuffer.call(file);
    };
    const clipboard = new DataTransfer();
    clipboard.items.add(file);
    element.dispatchEvent(new ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData: clipboard }));
    return () => gate.resolve();
  }, png);
  try {
    const preview = page.getByRole("img", { name: "image.png", exact: true });
    await preview.evaluate((image: HTMLImageElement) => image.decode());
    assert.equal(await layout(source), "Before  after");
    results.push("The pasted image is visible before the file upload can read its bytes.");
  } finally {
    await release.evaluate((resume) => resume());
    await release.dispose();
  }
  await waitReady(source);
  await removeImages(source);
  const pathItem = await page.evaluate(
    `window.openbot.agent.importAttachmentData([{ name: "passwd", mimeType: "text/plain", path: "/etc/passwd" }], "local").then(() => null, error => error.message)`,
  );
  assert.ok(typeof pathItem === "string", "An item without bytes must be refused.");

  const picked = [...png, 1];
  const pickedPath = resolve(out, "picked.png");
  writeFileSync(pickedPath, new Uint8Array(picked));
  await openAgent("Chief");
  await clearTestDraft(source);
  await source.fill("See the file");
  await page.locator("input[data-openbot-attachment-picker]").setInputFiles(pickedPath);
  const removePicked = page.getByRole("button", { name: "Remove picked.png", exact: true });
  await page.getByRole("button", { name: "Preview picked.png", exact: true }).waitFor();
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
