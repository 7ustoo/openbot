import { writeClipboardText } from "../../clipboard";
import { keptSpaces } from "../../selection-copy";
  /** Reads the bytes on the first call only. A draft copy or cut reads them at once; a message copy reads them at paste. */
  file: () => Promise<File>;
    files: attachments.map((attachment) => {
      let file: Promise<File> | undefined;
      return { attachment, file: () => (file ??= attachmentFile(attachment, preview)) };
    }),
}

/** Settles when the latest copy has read the file, so that a removal does not delete it before the read. */
export function copiedFileRead(id: string): Promise<void> {
  const entry = latestCopy?.files.find((file) => file.attachment.id === id);
  return entry
    ? entry.file().then(
        () => undefined,
        () => undefined,
      )
    : Promise.resolve();
// A `div` with line breaks and kept spaces, not a `pre`, so that another app pastes normal text, not code.
  const element = document.createElement("div");
  element.setAttribute(HTML_ATTRIBUTE, encodeURIComponent(JSON.stringify({ version: 1, copyId: copy.id })));
  plainText.split("\n").forEach((line, index) => {
    if (index > 0) element.append(document.createElement("br"));
    element.append(keptSpaces(line));
  });
  return element.outerHTML;
/**
 * Reads the bytes of the files at once, because the source draft can remove them before the paste.
 * The result gives the IDs of the files that it could read. A cut removes only those from the source.
 */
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
    // Without the async clipboard, as on a web client over HTTP, the text alone is copied.
    await writeClipboardText(plainText);
  }
  // A copy from another window, or one that a later copy replaced, pastes as its plain text.
  if (!copy || value.copyId !== copy.id) return null;
    files: copy.files.map((entry) => entry.file()),
  };
}
