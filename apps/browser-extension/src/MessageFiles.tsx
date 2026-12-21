import type { AttachmentSummary } from "@openbot/contracts/ipc";
import { AttachmentCards, thumbnailLimitFor } from "@openbot/ui/features/conversation/AttachmentCards";
import { ImageGeneration } from "@openbot/ui/features/conversation/ImageGeneration";
import { ImageGallery, isLightboxImage } from "@openbot/ui/features/conversation/ImageLightbox";
import { createEffect, createMemo, createSignal, For, Match, Show, Switch } from "solid-js";
import type { AttachmentMedia } from "./attachment-media";

export function openAttachment(media: AttachmentMedia, attachment: AttachmentSummary): void {
  const url = media.url(attachment.id);
  if (url) window.open(url, "_blank", "noopener");
  else saveAttachment(media, attachment);
}

function saveAttachment(media: AttachmentMedia, attachment: AttachmentSummary): void {
  void media.save(attachment).catch(() => undefined);
}

export function MessageFiles(props: { attachments: AttachmentSummary[]; media: AttachmentMedia; mine: boolean }) {
  const [unloaded, setUnloaded] = createSignal<ReadonlySet<string>>(new Set());
  const loadedCopies = new Map<string, AttachmentSummary>();
  const shown = createMemo(() =>
    props.attachments.map((attachment) => {
      if (attachment.previewUrl || attachment.previewKind !== "image") return attachment;
      const url = props.media.url(attachment.id);
      if (!url) return attachment;
      const key = `${attachment.id}\0${url}`;
      const known = loadedCopies.get(key);
      if (known) return known;
      const copy = { ...attachment, previewUrl: url };
      loadedCopies.set(key, copy);
      return copy;
    }),
  );
  const arriving = (attachment: AttachmentSummary) =>
    attachment.previewKind === "image" &&
    !attachment.previewUrl &&
    attachment.size <= thumbnailLimitFor(props.media, attachment) &&
    !unloaded().has(attachment.id);
  const pictures = createMemo(() => {
    const ready = shown().filter(isLightboxImage);
    const waiting = shown().filter(arriving);
    return ready.length + waiting.length === 1 ? [...ready, ...waiting] : ready;
  });
  const files = createMemo(() => {
    const inPictures = new Set(pictures());
    return shown().filter((attachment) => !inPictures.has(attachment));
  });
  createEffect(
    () => pictures().filter((attachment) => !attachment.previewUrl),
    (waiting) => {
      for (const attachment of waiting) {
        void props.media
          .load(attachment)
          .catch(() => false)
          .then((loaded) => {
            if (!loaded) setUnloaded((current) => new Set(current).add(attachment.id));
          });
      }
    },
  );
  const open = (attachment: AttachmentSummary) => openAttachment(props.media, attachment);
  const save = (attachment: AttachmentSummary) => saveAttachment(props.media, attachment);

  return (
    <>
      <Show when={pictures().length > 0}>
        <div class={props.mine ? "ch-pictures ch-pictures-user" : "ch-pictures"}>
          <Switch>
            <Match when={pictures().length > 1}>
              <ImageGallery images={pictures()} onOpen={open} onDownload={save} />
            </Match>
            <Match when={pictures().length === 1}>
              <div class="message-image-attachments">
                <For each={pictures()} keyed={false}>
                  {(attachment) => (
                    <ImageGeneration
                      presentation="attachment"
                      status="completed"
                      prompt={attachment().name}
                      aspectRatio="square"
                      attachment={attachment()}
                      loading={!attachment().previewUrl}
                      onPreview={open}
                      onDownload={save}
                    />
                  )}
                </For>
              </div>
            </Match>
          </Switch>
        </div>
      </Show>
      <Show when={files().length > 0}>
        <div class={props.mine ? "ch-files ch-files-user" : "ch-files"}>
          <AttachmentCards attachments={files()} mediaSource={props.media} onPreview={open} onAction={save} />
        </div>
      </Show>
    </>
  );
}
