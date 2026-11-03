import type { PartialTranslation } from "../../message";
import type { messages as source } from "../en/format";

export const messages = {
  "format.list.pair": "{first} و{second}",
  "format.list.last": "{items} و{last}",
  "format.list.separator": "، ",
  "format.fileSize.bytes": "{size} B",
  "format.fileSize.kilobytes": "{size} KB",
} as const satisfies PartialTranslation<typeof source>;
