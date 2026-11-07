import { parseBrowserToolText } from "./browser-snapshot-text";
  elements: z.array(z.object({ ref: z.string(), name: z.string(), tag: z.string().optional() })),
      return z.json().parse(parseBrowserToolText(text.text));
      // Each typed character posts its own event, so the events can arrive in any order.
      assert(
        typed.success && recorded(form.id).some((event) => event.values.f8 === "reverse"),
        "Single-field reverse input failed.",
      );
    const hiddenResult = (await fill(hidden)).result;
    assert(!hiddenResult.success && recorded(hidden.id).length === 0, "Hidden field preflight sent input.");
      outcomeSchema.parse(json(hiddenResult)).reason === "invalid_target",
      "Hidden field preflight reported the wrong reason.",
              snapshot: true,
        // A batch gives one input event per field. `type` gives one per character.
        const events = recorded(form.id);
          (batch ? events.length === 8 : new Set(events.map((event) => event.field)).size === 8) &&
            events.every((event) => event.trusted && !event.submitted),
      // Reverse input adds one event only in the interrupted cases. `type` sends one key per
      // character, so each prefix of "reverse" is reverse input too.
      const reverseInput = (value: string | undefined) => !!value && "reverse".startsWith(value);
        recorded(form.id).filter((event) => !reverseInput(event.values.f8)).length === 1,
