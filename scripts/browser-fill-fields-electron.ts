import { parseBrowserToolText } from "./browser-snapshot-text";
  elements: z.array(z.object({ ref: z.string(), name: z.string(), tag: z.string().optional() })),
      return z.json().parse(parseBrowserToolText(text.text));
      assert(
        typed.success && recorded(form.id).some((event) => event.values.f8 === "reverse"),
        "Single-field reverse input failed.",
      );
    const hiddenResult = (await fill(hidden)).result;
    assert(!hiddenResult.success && recorded(hidden.id).length === 0, "Hidden field preflight sent input.");
      outcomeSchema.parse(json(hiddenResult)).reason === "invalid_target",
      "Hidden field preflight reported the wrong reason.",
              snapshot: true,
        const events = recorded(form.id);
          (batch ? events.length === 8 : new Set(events.map((event) => event.field)).size === 8) &&
            events.every((event) => event.trusted && !event.submitted),
        if (mode === "takeover") lifecycle = Effect.runFork(host.beginTakeover(form.tab.id).pipe(Effect.asVoid));
      const reverseInput = (value: string | undefined) => !!value && "reverse".startsWith(value);
        recorded(form.id).filter((event) => !reverseInput(event.values.f8)).length === 1,
