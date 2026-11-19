import { writeClipboardText } from "../../clipboard";
import { keptSpaces } from "../../selection-copy";
  file: () => Promise<File>;
    files: attachments.map((attachment) => {
      let file: Promise<File> | undefined;
      return { attachment, file: () => (file ??= attachmentFile(attachment, preview)) };
    }),
}

export function copiedFileRead(id: string): Promise<void> {
  const entry = latestCopy?.files.find((file) => file.attachment.id === id);
  return entry
    ? entry.file().then(
        () => undefined,
        () => undefined,
      )
    : Promise.resolve();
  const element = document.createElement("div");
  element.setAttribute(HTML_ATTRIBUTE, encodeURIComponent(JSON.stringify({ version: 1, copyId: copy.id })));
  plainText.split("\n").forEach((line, index) => {
    if (index > 0) element.append(document.createElement("br"));
    element.append(keptSpaces(line));
  });
  return element.outerHTML;
): Promise<ReadonlySet<string>> {
  return Promise.allSettled(copy.files.map((entry) => entry.file())).then(
    (results) =>
      new Set(
        copy.files.filter((_, index) => results[index]?.status === "fulfilled").map((entry) => entry.attachment.id),
      ),
  );
  try {
      }),
    ]);
  } catch {
    await writeClipboardText(plainText);
  }
  if (!copy || value.copyId !== copy.id) return null;
    files: copy.files.map((entry) => entry.file()),
  };
}
