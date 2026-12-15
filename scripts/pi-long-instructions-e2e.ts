import { referenceRequest } from "./provider-fakes/api-reference";
  referenceProviders: string[];
const report: Report = { passed: false, referenceProviders: [] };
async function open(provider: "pi" | "inception" | "deepseek" | "openrouter" = "pi"): Promise<AgentClient> {
  const client = requireProviderDriver(provider).createClient(
    { executable, version: "1.4.0", source: "managed" },
    10_000,
    {
      apiKey: () => (provider === "pi" ? null : "local-test-key"),
      customProviders: () => [],
      mcpServers: () => [],
    },
  );
  for (const provider of ["pi", "deepseek", "inception", "openrouter"] as const) {
    const driver = provider === "pi" ? client : await open(provider);
    const session = await startThread(driver, { cwd: root });
    const request = await referenceRequest(driver);
    const result = await runTurn(driver, session, { ...request, timeoutMs: 30_000 });
    assert.equal(result.status, "completed");
    const next = await runTurn(driver, session, { text: "continue", timeoutMs: 30_000 });
    assert.equal(next.status, "completed");
    const prompts = (await readJsonl<LogEntry>(join(root, "agent.jsonl"))).filter((row) => row.event === "prompt");
    const received = prompts.at(-2)?.text;
    assert.ok(received?.includes(request.openBotApiReference) && received.includes(request.text));
    assert.equal(prompts.at(-1)?.text, "continue");
    report.referenceProviders.push(provider);
  }
