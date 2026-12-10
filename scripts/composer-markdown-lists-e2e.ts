  exitEmptyItem?: CaseResult;
  mobileExitMention?: CaseResult;
  return pressShiftEnterAt(editor, value, secondBreak < 0 ? value.length : secondBreak);
}

async function pressShiftEnterAt(editor: Locator, value: string, offset: number): Promise<CaseResult> {
  await editor.fill(value);
  await placeCaret(editor, offset);
  report.exitEmptyItem = await pressShiftEnterAt(editor, "1. one\n2. \n3. two\n4. three", "1. one\n2. ".length);
  assert.equal(report.exitEmptyItem.after, "1. one\n\n2. two\n3. three");
  assert.equal(report.exitEmptyItem.caret, "1. one\n".length);
  await editor.press("ControlOrMeta+z");
  report.exitEmptyItem.undo = await editor.innerText();
  assert.equal(report.exitEmptyItem.undo, report.exitEmptyItem.before, "One Undo must revert the complete list exit.");

  const mobileExitSource = `1. one\n2. \n3. ${mention}\n4. four`;
  const mobileExitVisible = mentionDraft(mobileExitSource).text;
  const mobileExitCaret = mobileExitVisible.indexOf("\n3.");
  const mobileExitEdit = markdownListReturn(
    mobileExitVisible,
    `${mobileExitVisible.slice(0, mobileExitCaret)}\n${mobileExitVisible.slice(mobileExitCaret)}`,
    mobileExitCaret,
  );
  assert.ok(mobileExitEdit);
  const mobileExitAfter = applyMarkdownListEdit(mobileExitSource, mobileExitVisible, mobileExitCaret, mobileExitEdit);
  report.mobileExitMention = { before: mobileExitSource, after: mobileExitAfter };
  assert.equal(mobileExitAfter, `1. one\n\n2. ${mention}\n3. four`);

