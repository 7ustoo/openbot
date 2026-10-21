import { AVATAR_MIME_TYPES } from "@openbot/contracts/avatar-images";
import { AVATAR_IMAGE_LIMITS } from "@openbot/contracts/input-limits";
import type { AvatarImageInput } from "@openbot/contracts/ipc";
import { isOneOf } from "@openbot/contracts/runtime-values";
import { currentText } from "./text";

const OUTPUT_SIZES = [512, 448, 384, 320] as const;
const OUTPUT_QUALITIES = [0.88, 0.82, 0.76, 0.7] as const;

/**
 * The files a person can choose. A GIF is not a stored avatar type: it is read here and stored as
 * a WebP, as every other avatar is.
 */
const AVATAR_SOURCE_TYPES = [...AVATAR_MIME_TYPES, "image/gif"] as const;

export async function normalizeAvatarFile(file: File): Promise<AvatarImageInput> {
  if (!isOneOf(AVATAR_SOURCE_TYPES, file.type)) throw new Error(currentText().t("app.avatar.type"));
  if (file.size > AVATAR_IMAGE_LIMITS.sourceBytes) {
    throw new Error(currentText().t("app.avatar.size"));
  }
  const source = await createImageBitmap(file);
  // Without ImageDecoder (Safari before 26), a GIF keeps only its first frame.
  const animated = isAnimatedWebp(bytes) || (file.type === "image/gif" && typeof ImageDecoder !== "undefined");
  const source = animated ? null : await createImageBitmap(file);
  try {
    for (const [index, outputSize] of OUTPUT_SIZES.entries()) {
      const blob = await renderAvatar(source, outputSize, OUTPUT_QUALITIES[index] ?? 0.7);
      if (blob.size <= AVATAR_IMAGE_LIMITS.storedBytes) {
        : await renderAnimatedAvatar(bytes, file.type, outputSize, quality);
        return {
          mimeType: "image/webp",
          bytes: new Uint8Array(await blob.arrayBuffer()),
        };
      }
    }
  } finally {
    source.close();
  }
  throw new Error(currentText().t("app.avatar.tooLarge"));
}

/** A `data:` URL for a preview. The CSP `img-src` allows `data:` but not `blob:`. */
export function avatarImageDataUrl(image: AvatarImageInput): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let offset = 0; offset < image.bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...image.bytes.subarray(offset, offset + chunkSize));
  }
  return `data:${image.mimeType};base64,${btoa(binary)}`;
}

 * every frame again for each output size. A file with one frame, such as a still GIF, stays a
 * still WebP.
async function renderAnimatedAvatar(
  bytes: Uint8Array,
  type: string,
  outputSize: number,
  quality: number,
): Promise<Blob | null> {
  const decoder = new ImageDecoder({ data: bytes, type });
    const frameCount = decoder.tracks.selectedTrack?.frameCount ?? 0;
    for (let frameIndex = 0; frameIndex < frameCount; frameIndex++) {
        if (frameCount === 1) return still;
function avatarCrop(width: number, height: number): { sourceX: number; sourceY: number; sourceSize: number } {
  const sourceSize = Math.min(width, height);
  return {
    sourceX: Math.max(0, (width - sourceSize) / 2),
    sourceY: Math.max(0, (height - sourceSize) / 2),
    sourceSize,
  };
}

async function renderAvatar(source: ImageBitmap, outputSize: number, quality: number): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = outputSize;
  canvas.height = outputSize;
  const context = canvas.getContext("2d");
  if (!context) throw new Error(currentText().t("app.avatar.processingUnavailable"));
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  const crop = avatarCrop(source.width, source.height);
  context.drawImage(source, crop.sourceX, crop.sourceY, crop.sourceSize, crop.sourceSize, 0, 0, outputSize, outputSize);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", quality));
  if (!blob) throw new Error(currentText().t("app.avatar.processFailed"));
  return blob;
}
