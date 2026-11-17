import { realpath } from "node:fs/promises";
import { extname, join, relative, sep } from "node:path";
import { runCauseEffect } from "../backend/effect-boundary";
import { isPathInside } from "../backend/path-containment";
import { attachmentDocumentHeaders, chatVisualResponse } from "./chat-visual-protocol";
import { fileResponse } from "./file-response";
/**
 * The files next to an HTML file that its page can load, such as `images/01.png` in a review page
 * (#11088). Scripts are not here: a page can read the values of a script that it loads.
 */
const PAGE_ASSET_TYPES: Readonly<Record<string, string>> = {
  ".avif": "image/avif",
  ".css": "text/css; charset=utf-8",
  ".gif": "image/gif",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
};

interface FilePreviewPage {
  bytes: Uint8Array;
  /** The real folder of the HTML file. The page can load the image and style files under it. */
  folder?: string;
}

/** A relative path with no hidden, parent or empty segment, and a file type that a page can load. */
function pageAssetType(path: string): string | undefined {
  if (/[\0\\:]/u.test(path) || path.split("/").some((segment) => !segment || segment.startsWith("."))) return undefined;
  return PAGE_ASSET_TYPES[extname(path).toLowerCase()];
}

 *
 * A page of a local file also gets its folder: `<address>/<relative path>` serves an image or a
 * style file under that folder, while the page is held. The path is checked again after links are
 * followed, so a link cannot reach a file outside the folder or a hidden file.
  readonly #pages = new Map<string, FilePreviewPage>();
  add(mimeType: string, bytes: Uint8Array, generation: number, folder?: string): string | undefined {
    this.#pages.set(address, { bytes: bytes.slice(), ...(folder ? { folder } : {}) });
    return this.#page(url)?.bytes;
  }

  #page(url: URL): FilePreviewPage | undefined {
  async response(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const page = request.method === "GET" ? this.#page(url) : undefined;
    if (page) {
      // Relative addresses resolve under the page's own address, where its folder is served. A
      // page that sets its own base address keeps it.
      const base =
        page.folder && !/<base\b[^>]*\bhref\s*=/iu.test(new TextDecoder().decode(page.bytes))
          ? `<base href="${url.protocol}//${url.host}${url.pathname}/">`
          : undefined;
      return chatVisualResponse(page.bytes, base ? { head: base } : {});
    }
    const asset = request.method === "GET" ? await this.#asset(url) : undefined;
    return asset ?? new Response("Not found", { status: 404 });
  }

  async #asset(url: URL): Promise<Response | undefined> {
    const match = /^\/([^/]+)\/(.+)$/u.exec(url.pathname);
    if (url.username || url.password || !match?.[1] || !match[2]) return undefined;
    const folder = this.#pages.get(`${url.protocol}//${url.host}/${match[1]}`)?.folder;
    if (!folder) return undefined;
    let path: string;
    try {
      path = decodeURIComponent(match[2]);
    } catch {
      return undefined;
    }
    if (!pageAssetType(path)) return undefined;
    try {
      const file = await realpath(join(folder, ...path.split("/")));
      const inside = relative(folder, file);
      const type = inside && isPathInside(folder, file) ? pageAssetType(inside.split(sep).join("/")) : undefined;
      if (!type) return undefined;
      // The stream reads from one open file, which must be a regular file, and keeps no copy in memory.
      return await runCauseEffect(
        fileResponse(file, {
          "Content-Type": type,
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
          ...attachmentDocumentHeaders(type),
        }),
      );
    } catch {
      return undefined;
    }
