import type { PartialTranslation } from "../../message";
import type { messages as source } from "../en/format";

export const messages = {
  "format.list.pair": "{first} และ {second}",
  "format.list.last": "{items} และ {last}",
  "format.list.separator": ", ",
  "format.fileSize.bytes": "{size} B",
  "format.fileSize.kilobytes": "{size} KB",
} as const satisfies PartialTranslation<typeof source>;
