import { parseBrowserToolText } from "./browser-snapshot-text";
  elements: z.array(z.object({ ref: z.string(), name: z.string(), tag: z.string().optional() })),
      return z.json().parse(parseBrowserToolText(text.text));
    const hiddenResult = (await fill(hidden)).result;
    assert(!hiddenResult.success && recorded(hidden.id).length === 0, "Hidden field preflight sent input.");
      outcomeSchema.parse(json(hiddenResult)).reason === "invalid_target",
      "Hidden field preflight reported the wrong reason.",
              snapshot: true,
