import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import type { AgentModelOption } from "@openbot/contracts/ipc";
import { Effect } from "effect";
import { ProfileClients } from "../src/backend/agent/profile-clients";
import { automaticScreenModel, screenAssistantModel } from "../src/backend/agent/screen-assistant-model";
import { type ScreenAccountScope, WarmGenerations } from "../src/backend/agent/warm-generations";
import type { AgentProvider } from "../src/backend/agent-client";
import { CodexAppServerClient } from "../src/backend/app-server-client";
import { getString } from "../src/backend/protocol";

const output = resolve(".openbot-build/screen-assistant-threads");
const receiver = String.raw`
const assert = require("node:assert/strict");
const send = (message) => process.stdout.write(JSON.stringify(message) + "\n");
const threads = new Map();
let number = 0;
const config = ["a","b"];
let active;
let closing;
let held;
let late;
let refuseClose;
function finish(threadId, text) {
  send({method:"item/completed", params:{threadId,item:{type:"agentMessage",id:"message",text}}});
  send({method:"turn/completed", params:{threadId,turn:{id:threadId,status:"completed"}}});
}
function answer() {
  if (active.text==="tools") config.push("c");
  if (active.text==="immediate") late=active.id;
  if (active.text==="release failure") refuseClose=active.id;
  finish(active.id,active.text);
  active = undefined;
}
require("node:readline").createInterface({input:process.stdin}).on("line", (line) => {
  const {id,method,params:p} = JSON.parse(line);
  const reply = (result) => send({id,result});
  if (method === "initialize") return reply({});
  if (method === "config/read") {
    if (late) {
      send({method:"test/event",params:{event:"late "+late}});
      send({method:"item/agentMessage/delta",params:{threadId:late,itemId:"old",delta:"[]"}});
      finish(late,"previous answer");
      late=undefined;
    }
    config.reverse();
    return reply({config:{mcp_servers:Object.fromEntries(config.map(k=>[k,{}]))}});
  }
  if (method === "thread/start") {
    assert.ok(p.ephemeral && p.sandbox === "read-only" && p.approvalPolicy === "never" && !p.input);
    assert.ok(!p.dynamicTools.length && config.every(k=>p.config.mcp_servers[k].enabled===false));
    const key = String(++number);
    const screen = p.config.model_verbosity === "low";
    if (!screen) assert.ok(!("serviceTier" in p));
    threads.set(key,{screen,model:p.model,tier:p.serviceTier});
    send({method:"test/event",params:{event:(active?"spare ":"open ")+key}});
    if (holdSetup && number===1) {
      held = () => reply({thread:{id:key,turns:[]}});
      return send({method:"test/waiting",params:{}});
    }
    if (active?.text === "reject") {
      send({id,error:{code:-32603,message:"Cannot prepare"}});
      return answer();
    }
    if (active?.text === "stuck") return answer();
    reply({thread:{id:key,turns:[]}});
    if (active) {
      finish("unrelated","wrong answer");
      if (active.text==="expire") closing = key;
      send({method:"test/ready",params:{}});
    }
    return;
  }
  if (method === "test/open") {
    assert.ok(held);
    held();
    held = undefined;
    return;
  }
  if (method === "test/resume") return answer();
  if (method === "turn/start") {
    const thread = threads.get(p.threadId);
    assert.ok(thread && !thread.used && !active && thread.model===p.model);
    assert.equal(p.serviceTierForTurn,thread.tier??undefined);
    send({method:"test/tier",params:{tier:p.serviceTierForTurn??"standard"}});
    thread.used = true;
    active = {id:p.threadId,text:p.input[0].text};
    send({method:"test/event",params:{event:"use "+active.id}});
    reply({turn:{id:active.id,status:"inProgress"}});
    if (!thread.screen || active.text==="during setup" || active.text.startsWith("burst ")) return answer();
    return;
  }
  if (method === "thread/unsubscribe") {
    if (p.threadId===refuseClose) return send({id,error:{code:-32603,message:"Cannot release"}});
    assert.ok(threads.delete(p.threadId));
    send({method:"test/event",params:{event:"close "+p.threadId}});
    if (closing) {
      assert.ok(threads.delete(closing));
      send({method:"thread/closed",params:{threadId:closing}});
      closing = undefined;
    }
    return reply({status:"unsubscribed"});
  }
});
`;

const model: AgentModelOption = {
  provider: "codex",
  id: "gpt-6.1-terra",
  name: "Terra",
  description: "",
  defaultReasoningEffort: "low",
  supportedReasoningEfforts: ["low"],
  fastServiceTier: "priority",
};
const events: string[] = [];
const speeds: string[] = [];
const accounts: string[] = [];
const previews: string[] = [];
const checks: string[] = [];
const clients: CodexAppServerClient[] = [];
let holdNextSetup: ReturnType<typeof Promise.withResolvers<CodexAppServerClient>> | undefined;
let holdSetupGroup: ((client: CodexAppServerClient) => void) | undefined;
let cancel: AbortController | undefined;
function createClient(_provider?: AgentProvider, accountId = "default") {
  const held = holdNextSetup?.resolve ?? holdSetupGroup;
  const script = `const holdSetup = ${!!held};\n${receiver}`;
  holdNextSetup = undefined;
  const client = new CodexAppServerClient(process.execPath, 5_000, undefined, undefined, [], undefined, () =>
    spawn(process.execPath, ["-e", script], { stdio: "pipe" }),
  );
  client.on("notification", ({ method, params }) => {
    if (method === "test/event") events.push(getString(params, "event") ?? "");
    if (method === "test/tier") {
      speeds.push(getString(params, "tier") ?? "");
      accounts.push(accountId);
    }
    if (method === "test/waiting") held?.(client);
    if (method === "test/ready") {
      if (cancel) cancel.abort();
      else client.notify("test/resume");
    }
  });
  clients.push(client);
  return client;
}
let owner = createClient();
const warm = new WarmGenerations({ ownerFor: () => owner, createClient, profileClients: new ProfileClients() });
const step = async (
  label: string,
  mode: "screen" | "text" = "screen",
  selected = model,
  scope?: ScreenAccountScope,
  current?: () => boolean,
) => {
  const before = events.length;
  const generation = warm.generate(
    "codex",
    selected,
    label,
    (_, prefix) => {
      if (prefix) previews.push(prefix);
    },
    [],
    null,
    mode,
    scope,
    current,
  );
  const result = await Effect.runPromise(generation, {
    signal: cancel?.signal ?? AbortSignal.timeout(10_000),
  });
  assert.equal(result, label);
  return events.slice(before);
};
async function heldSetup(scope?: ScreenAccountScope) {
  const waiting = Promise.withResolvers<CodexAppServerClient>();
  holdNextSetup = waiting;
  const pending = new AbortController();
  const setup = Effect.runPromise(warm.prepareScreen(model, null, scope), { signal: pending.signal });
  const client = await Promise.race([waiting.promise, setup.then(() => assert.fail("Expected preparation to wait."))]);
  return { client, setup, pending };
}
async function checkSpareCapacity(first: ScreenAccountScope, second: ScreenAccountScope) {
  const scopes = [first, second, undefined];
  const paused = new Set<CodexAppServerClient>();
  const decided = Promise.withResolvers<void>();
  let decisions = 0;
  const report = () => {
    if (++decisions === scopes.length) decided.resolve();
  };
  holdSetupGroup = (client) => {
    paused.add(client);
    report();
  };
  try {
    const setups = scopes.map((scope) => Effect.runPromise(warm.prepareScreen(model, null, scope)).then(report));
    await decided.promise;
    assert.equal(paused.size, 2);
    for (const client of paused) client.notify("test/open");
    await Promise.all(setups);
    checks.push("Simultaneous account preparations leave one slot open for user input.");
  } finally {
    holdSetupGroup = undefined;
    await Effect.runPromise(warm.dispose());
  }
}
const check = (name: string, condition: boolean) => {
  assert.ok(condition, name);
  checks.push(name);
};
let passed = false;
try {
  const fast = screenAssistantModel({ provider: "codex", model: model.id, fastMode: false }, [model], {
    fastMode: true,
  });
  const standard = screenAssistantModel({ provider: "codex", model: model.id }, [model], { fastMode: false });
  assert.ok(fast && standard);
  const sonnet: AgentModelOption = {
    ...model,
    provider: "claude",
    id: "claude-sonnet-5-6",
    defaultReasoningEffort: "medium",
    supportedReasoningEfforts: ["low", "medium", "high"],
  };
  const haiku: AgentModelOption = { ...sonnet, id: "claude-haiku-5-5" };
  const listed = [model, haiku, sonnet];
  assert.equal(
    automaticScreenModel(listed, () => true),
    sonnet,
  );
  assert.equal(
    automaticScreenModel(listed, (provider) => provider !== "claude"),
    undefined,
  );
  assert.equal(
    automaticScreenModel([model, haiku], () => true),
    undefined,
  );
  assert.equal(screenAssistantModel({ provider: "claude", model: sonnet.id }, [sonnet])?.defaultReasoningEffort, "low");
  checks.push("Automatic uses Sonnet 5.6 with low effort only when Claude is available and lists it.");
  await Effect.runPromise(
    Effect.all([warm.prepareScreen(fast, null), warm.prepareScreen(fast, null)], { concurrency: "unbounded" }),
  );
  await Effect.runPromise(warm.prepareScreen(fast, null));
  assert.deepEqual(events, ["open 1"]);
  assert.deepEqual(speeds, []);
  assert.deepEqual(await step("first", "screen", fast), ["use 1", "spare 2", "close 1"]);
  assert.deepEqual(speeds, ["priority"]);
  checks.push("Repeated preparation opens one empty thread. The first request uses the advertised Fast tier.");
  assert.deepEqual(await step("tools"), ["use 2", "spare 3", "close 2"]);
  checks.push("Each turn uses a different thread even when the tool list changes order.");
  checks.push("A response for an unused thread cannot complete the active turn.");
  assert.deepEqual(await step("changed"), ["close 3", "open 4", "use 4", "spare 5", "close 4"]);
  checks.push("A new tool invalidates the spare thread before input.");
  assert.deepEqual(await step("different", "screen", { ...model, id: "gpt-5.6-terra" }), [
    "close 5",
    "open 6",
    "use 6",
    "spare 7",
    "close 6",
  ]);
  checks.push("A different model gets a new thread.");
  assert.deepEqual(await step("workflow", "text"), ["close 7", "open 8", "use 8", "close 8"]);
  assert.equal(speeds.at(-1), "standard");
  checks.push("Workflow text has no spare thread.");
  await step("expire");
  assert.deepEqual(await step("before disconnect"), ["open 11", "use 11", "spare 12", "close 11"]);
  checks.push("If Codex closes a spare thread, a later request starts a new one.");
  const old = clients.at(-1);
  await Effect.runPromise(warm.ownerStopped(owner));
  check("Disconnect closes the process and its empty thread.", old?.running === false);
  owner = createClient();
  assert.deepEqual(await step("next account"), ["open 1", "use 1", "spare 2", "close 1"]);
  checks.push("A new account starts with a new process.");
  for (const label of ["reject", "stuck"]) {
    await step(label);
    check(`The current answer arrives when preparation fails (${label}).`, clients.at(-1)?.running === false);
  }
  cancel = new AbortController();
  await assert.rejects(step("stop"));
  check("Cancellation closes both threads.", cancel.signal.aborted && clients.at(-1)?.running === false);
  cancel = undefined;
  assert.deepEqual(await step("resume"), ["open 1", "use 1", "spare 2", "close 1"]);
  checks.push("The next request works after Stop.");
  await Effect.runPromise(warm.dispose());
  check(
    "Shutdown leaves no active test client.",
    clients.every((c) => !c.running),
  );
  await Effect.runPromise(warm.prepareScreen(fast, null));
  assert.deepEqual(await step("standard", "screen", standard), ["close 1", "open 2", "use 2", "spare 3", "close 2"]);
  assert.equal(speeds.at(-1), "standard");
  assert.deepEqual(await step("fast again", "screen", fast), ["close 3", "open 4", "use 4", "spare 5", "close 4"]);
  assert.equal(speeds.at(-1), "priority");
  checks.push("After restart, Standard discards a prepared Fast thread. Fast discards a Standard thread.");
  const { fastServiceTier: _fast, ...unavailable } = model;
  await step("no fast tier", "screen", unavailable);
  assert.equal(speeds.at(-1), "standard");
  checks.push("A model without Fast uses Standard.");
  const count = clients.length;
  await Effect.runPromise(warm.prepareScreen({ ...model, provider: "claude" }, null));
  assert.equal(clients.length, count);
  checks.push("Claude does not start a Codex client.");
  await Effect.runPromise(warm.dispose());
  const joined = await heldSetup();
  const processes = clients.length;
  const immediate = step("immediate");
  joined.client.notify("test/open");
  await joined.setup;
  assert.deepEqual(await immediate, ["use 1", "spare 2", "close 1"]);
  check("A request during setup uses the same process and empty thread.", clients.length === processes);
  assert.deepEqual(await step("after late event"), ["late 1", "use 2", "spare 3", "close 2"]);
  check("Late events from a closed thread during setup cannot change a preview or answer.", previews.length === 0);
  await step("release failure");
  check("If a thread cannot close, the answer arrives and the client stops.", !joined.client.running);
  await Effect.runPromise(warm.prepareScreen(fast, null));
  const lost = clients.at(-1);
  assert.ok(lost?.running);
  await Effect.runPromise(lost.stop());
  await Effect.runPromise(warm.prepareScreen(fast, null));
  assert.deepEqual(await step("after idle exit"), ["use 1", "spare 2", "close 1"]);
  check("A new preparation replaces a client that exited while idle.", clients.at(-1) !== lost);
  await Effect.runPromise(warm.dispose());
  const changedAgent = await heldSetup();
  const beforeChange = speeds.length;
  let selected = true;
  const discarded = assert.rejects(step("changed agent", "screen", fast, undefined, () => selected));
  selected = false;
  changedAgent.client.notify("test/open");
  await changedAgent.setup;
  await discarded;
  check("Changing the default agent during preparation cancels the pending input.", speeds.length === beforeChange);
  await Effect.runPromise(warm.dispose());
  const slow = await heldSetup();
  await step("during setup");
  const followup = step("during setup");
  slow.client.notify("test/open");
  await slow.setup;
  assert.deepEqual(await followup, ["open 1", "use 1"]);
  assert.deepEqual(await step("after slow setup"), ["use 1", "spare 2", "close 1"]);
  checks.push("Only the first request waits for a stalled setup. A later request reuses the process when ready.");
  await Effect.runPromise(warm.dispose());
  const before = speeds.length;
  const { pending, setup, client: preparing } = await heldSetup();
  try {
    assert.deepEqual(await step("during setup", "screen", fast), ["open 1", "use 1"]);
    assert.deepEqual(speeds.slice(before), ["priority"]);
    assert.ok(preparing.running && !clients.at(-1)?.running);
    checks.push("A stalled setup does not block a request. One temporary process runs one Fast turn.");
  } finally {
    pending.abort();
    await assert.rejects(setup);
  }
  check(
    "Stop interrupts preparation and closes the temporary client.",
    clients.every((c) => !c.running),
  );
  await Effect.runPromise(warm.prepareScreen(fast, null));
  assert.deepEqual(await step("after setup cancellation"), ["use 1", "spare 2", "close 1"]);
  checks.push("A later request can use a new prepared thread after a cancelled start.");
  await Effect.runPromise(warm.dispose());
  const shared = await heldSetup();
  const beforeBurst = speeds.length;
  const waiting = new AbortController();
  const stopped = Effect.runPromise(warm.generate("codex", fast, "discard", undefined, [], null, "screen"), {
    signal: waiting.signal,
  });
  waiting.abort();
  await assert.rejects(stopped);
  check(
    "A cancelled wait sends no input and does not close the shared setup.",
    shared.client.running && speeds.length === beforeBurst,
  );
  const burst = Promise.all([step("burst 1"), step("burst 2"), step("burst 3")]);
  shared.client.notify("test/open");
  await shared.setup;
  await burst;
  assert.deepEqual(speeds.slice(beforeBurst), ["priority", "priority", "priority"]);
  checks.push("Three simultaneous requests each receive one answer on an isolated thread.");
  await Effect.runPromise(warm.dispose());
  let firstOwner: CodexAppServerClient | null = createClient();
  const secondOwner = createClient();
  const first: ScreenAccountScope = { accountId: "first", owner: () => firstOwner };
  const second: ScreenAccountScope = { accountId: "second", owner: () => secondOwner };
  await checkSpareCapacity(first, second);
  const beforeAccounts = accounts.length;
  await Effect.runPromise(warm.prepareScreen(fast, null, first));
  const firstClient = clients.at(-1);
  await Effect.runPromise(warm.prepareScreen(fast, null, second));
  const secondClient = clients.at(-1);
  await Effect.runPromise(warm.prepareScreen(fast, null));
  const defaultClient = clients.at(-1);
  const prepared = clients.length;
  assert.deepEqual(await step("second login", "screen", fast, second), ["use 1", "spare 2", "close 1"]);
  assert.deepEqual(await step("first login", "screen", fast, first), ["use 1", "spare 2", "close 1"]);
  assert.deepEqual(await step("default login"), ["use 1", "spare 2", "close 1"]);
  assert.deepEqual(await step("first again", "screen", fast, first), ["use 2", "spare 3", "close 2"]);
  assert.deepEqual(accounts.slice(beforeAccounts), ["second", "first", "default", "first"]);
  check("Each active account reuses only its own client.", clients.length === prepared);
  await Effect.runPromise(warm.ownerStopped(firstOwner));
  firstOwner = null;
  await assert.rejects(step("inactive", "screen", fast, first));
  check(
    "Disconnect closes only that account and does not send its work to the default login.",
    firstClient?.running === false &&
      secondClient?.running === true &&
      defaultClient?.running === true &&
      clients.length === prepared,
  );
  firstOwner = createClient();
  const changing = await heldSetup(first);
  const beforeSwitch = speeds.length;
  const switched = assert.rejects(step("revoked", "screen", fast, first));
  firstOwner = null;
  changing.client.notify("test/open");
  await changing.setup;
  await switched;
  check(
    "A removed account cannot send input after preparation.",
    speeds.length === beforeSwitch && !changing.client.running,
  );
  firstOwner = createClient();
  const delayed = await heldSetup(first);
  try {
    const opening = Promise.withResolvers<CodexAppServerClient>();
    holdNextSetup = opening;
    const revoked = assert.rejects(step("during setup", "screen", fast, first));
    const fallback = await Promise.race([
      opening.promise,
      revoked.then(() => assert.fail("Expected the temporary client to start.")),
    ]);
    firstOwner = null;
    fallback.notify("test/open");
    await revoked;
    check(
      "A temporary client cannot send input if the account disconnects during startup.",
      speeds.length === beforeSwitch && !fallback.running,
    );
  } finally {
    delayed.pending.abort();
    await assert.rejects(delayed.setup);
  }
  firstOwner = createClient();
  const shutdown = await heldSetup(first);
  const cancelled = assert.rejects(step("shutdown", "screen", fast, first));
  await Effect.runPromise(warm.dispose());
  await shutdown.setup;
  await cancelled;
  check(
    "Shutdown during setup stops all clients and cancels pending input.",
    speeds.length === beforeSwitch && clients.every((c) => !c.running),
  );
  await Effect.runPromise(warm.prepareScreen(fast, null, first));
  assert.deepEqual(await step("reconnected", "screen", fast, first), ["use 1", "spare 2", "close 1"]);
  check("After reconnect the account gets a fresh process.", accounts.at(-1) === "first");
  passed = true;
} finally {
  await Effect.runPromise(warm.dispose());
  await mkdir(output, { recursive: true });
  await writeFile(
    join(output, "report.json"),
    `${JSON.stringify({ passed, checks, events, speeds, accounts }, null, 2)}\n`,
  );
}
process.stdout.write(`${JSON.stringify({ passed, checks: checks.length })}\n`);
