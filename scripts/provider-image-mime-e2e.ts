import { sourceText } from "@openbot/i18n/source";
import { completeLines } from "./complete-lines";
const out = resolve(import.meta.dirname, "../.openbot-build/provider-image-mime-e2e");
const [mode, logPath, sessionFile, fingerprint, modelInput] = process.argv.slice(2);
    if (mode === "acp") {
      send({ jsonrpc: "2.0", method: "session/update", params: { sessionId: params.sessionId,
        update: { sessionUpdate: "agent_message_chunk", content: { type: "text", text: "OK" } } } });
      reply({ stopReason: "end_turn" });
    }
  if (mode === "pi" && method === "get_state")
    return reply({ sessionFile, ...(modelInput ? { model: { input: modelInput.split(",") } } : {}) });
interface RefusalResult {
  passed: boolean;
  error: string | null;
  prompts: number;
}
  piTextModelRefusal: RefusalResult | null;
  piTextModelRefusal: null,
  return completeLines(content)
async function piTextModelRefusal(): Promise<RefusalResult> {
  const log = join(root, "pi-text.jsonl");
  const executable = join(root, "pi-text-fixture");
  const args = [
    process.execPath,
    join(root, "fixture.cjs"),
    "pi",
    log,
    join(root, "pi-text-session.jsonl"),
    EXPECTED_SCHEMA_FINGERPRINT,
    "text",
  ];
  await writeFile(executable, `#!/bin/sh\nexec ${args.map(shellQuote).join(" ")}\n`);
  await chmod(executable, 0o700);
  const client = new PiAgentClient(
    { executable, version: "fixture" },
    { requestTimeoutMs: 15_000, providerStateDirectory: root, profileGeneration: true },
  );
  client.start();
  let error: string | null = null;
  try {
    const opened = await runCauseEffect(client.request("thread/start", { cwd: root }, (value) => value));
    const threadId = isRecord(opened) ? getString(opened.thread, "id") : null;
    assert.ok(threadId, "thread/start must return an id.");
    const path = join(root, "text-model.png");
    await writeFile(path, Buffer.from(fixtures[0]?.data ?? "", "base64"));
    try {
      await runCauseEffect(
        client.request(
          "turn/start",
          {
            threadId,
            input: [
              { type: "text", text: "Inspect this local fixture." },
              { type: "localImage", path },
            ],
          },
          (value) => value,
        ),
      );
    } catch (cause) {
      error = cause instanceof Error ? cause.message : String(cause);
    }
  } finally {
    await runCauseEffect(client.stop());
  }
  const prompts = (await entries(log)).filter((entry) => getString(entry, "event") === "prompt").length;
  return {
    passed: error?.includes(sourceText("error.workflow.modelImageUnsupported")) === true && prompts === 0,
    error,
    prompts,
  };
}

              { id: "image-fixture", name: "Image fixture", command: executable, args: [], env: [], usagePrompt: null },
  report.piTextModelRefusal = await piTextModelRefusal();
    report.errors.length === 0 &&
    report.piTextModelRefusal?.passed === true &&
    consumers.every((consumer) => report.consumers[consumer].status === "PASS");
      piTextModelRefusal: report.piTextModelRefusal?.passed ?? false,
