  const storage = await frame.locator("body").evaluate(() => {
    localStorage.removeItem("file-preview-e2e");
    const cleared = localStorage.length;
    localStorage.setItem("file-preview-e2e", "saved");
    sessionStorage.setItem("file-preview-e2e", "2");
    return {
      saved: localStorage.getItem("file-preview-e2e"),
      session: sessionStorage.getItem("file-preview-e2e"),
      added: localStorage.length - cleared,
    };
  });
  assert.deepEqual(storage, { saved: "saved", session: "2", added: 1 });
  results.push("A page in the opaque origin can use localStorage and sessionStorage.");
  writeFileSync(resolve(out, "report.json"), `${JSON.stringify({ results, passed: results.length === 5 }, null, 2)}\n`);
