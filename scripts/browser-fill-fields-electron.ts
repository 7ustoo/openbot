import { parseBrowserToolText } from "./browser-snapshot-text";
  elements: z.array(z.object({ ref: z.string(), name: z.string(), tag: z.string().optional() })),
  snapshot: snapshotSchema.pick({ tabId: true, revision: true }).optional(),
      return z.json().parse(parseBrowserToolText(text.text));
      const result = await call("snapshot", { tabId: form.tab.id, image: "never", full: true });
      assert(
        typed.success && recorded(form.id).some((event) => event.values.f8 === "reverse"),
        "Single-field reverse input failed.",
      );
    const hiddenResult = (await fill(hidden)).result;
    assert(!hiddenResult.success && recorded(hidden.id).length === 0, "Hidden field preflight sent input.");
      outcomeSchema.parse(json(hiddenResult)).reason === "invalid_target",
      "Hidden field preflight reported the wrong reason.",
          let revision = form.snapshot.revision;
            const ref = form.snapshot.elements.find((element) => element.name === `Field ${index + 1}`)?.ref;
              target: { kind: "ref", ref, revision },
              snapshot: true,
            revision = snapshotSchema.pick({ revision: true }).parse(json(result)).revision;
        const events = recorded(form.id);
          (batch ? events.length === 8 : new Set(events.map((event) => event.field)).size === 8) &&
            events.every((event) => event.trusted && !event.submitted),
    if (!mode.startsWith("owned-")) {
      if (form.contents.debugger.isAttached()) form.contents.debugger.detach();
      form.contents.debugger.attach("1.3");
    }
        if (mode === "takeover") lifecycle = Effect.runFork(host.beginTakeover(form.tab.id).pipe(Effect.asVoid));
      const reverseInput = (value: string | undefined) => !!value && "reverse".startsWith(value);
        recorded(form.id).filter((event) => !reverseInput(event.values.f8)).length === 1,
