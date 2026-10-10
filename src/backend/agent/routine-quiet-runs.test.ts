    expect(settleQuietRoutineTurn(value, "turn-1", false)).toBe(true);
    expect(settleQuietRoutineTurn(value, "turn-1", false)).toBe(false);
      expect(settleQuietRoutineTurn(value, "turn-1", false)).toBe(false);
  it("drops each text answer after a no-update tool call, also when there is none", () => {
    const answered = snapshot([
      message("thinking", "Reading the queue.", { itemType: "commentary" }),
      message("answer", "Nada acionável nesta varredura."),
    ]);
    expect(settleQuietRoutineTurn(answered, "turn-1", true)).toBe(true);
    expect(ids(answered)).toEqual([]);

    const silent = snapshot([message("thinking", "Reading the queue.", { itemType: "commentary" })]);
    expect(settleQuietRoutineTurn(silent, "turn-1", true)).toBe(true);
    expect(ids(silent)).toEqual([]);
  });

  it("is not quiet after a no-update tool call when the turn gave the user an image", () => {
    const value = snapshot([
      message("image", "", { imageGeneration: { resolution: "1024x1024", aspectRatio: "square" } }),
      message("answer", "Nothing new."),
    ]);

    expect(settleQuietRoutineTurn(value, "turn-1", true)).toBe(false);
    expect(ids(value)).toEqual(["image"]);
  });

    expect(settleQuietRoutineTurn(value, "turn-1", false)).toBe(false);
