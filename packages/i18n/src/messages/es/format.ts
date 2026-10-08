import type { PartialTranslation } from "../../message";
import type { messages as source } from "../en/format";

export const messages = {
  "format.list.pair": "{first} y {second}",
  "format.list.last": "{items} y {last}",
  "format.list.separator": ", ",
  "format.fileSize.bytes": "{size} B",
  "format.fileSize.kilobytes": "{size} KB",
} as const satisfies PartialTranslation<typeof source>;
