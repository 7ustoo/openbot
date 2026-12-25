import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, utimesSync, writeFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join, relative, resolve, sep } from "node:path";
import type { AgentEvent, AttachmentSummary, ConversationMessage } from "@openbot/contracts/ipc";
import { LOCAL_SERVER_ID } from "@openbot/contracts/ipc";
import { translateFor } from "@openbot/i18n";
import { plugin } from "bun";
import { Effect } from "effect";
import { ConversationRuntime } from "../src/backend/agent/conversation-runtime";
import { AgentStore } from "../src/backend/agent-store";
import { AgentTasks } from "../src/backend/agent-tasks/agent-tasks";
import { AgentThreadStore } from "../src/backend/agent-threads/agent-thread-store";
import { runCauseEffect } from "../src/backend/effect-boundary";
import { MailboxStore } from "../src/backend/mailbox-store";
import { OpenBotDatabase } from "../src/backend/openbot-database";
import { StorageUsageScanner, StorageUsageService } from "../src/backend/storage-usage";
import { agentThreadModels } from "./agent-thread-models";

const OUT = join(resolve(import.meta.dirname, ".."), ".openbot-build", "branch-shared-files-e2e");
const BRANCHES = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

interface Step {
  name: string;
  passed: boolean;
  detail?: unknown;
  error?: string;
}

const report: { passed: boolean; steps: Step[] } = { passed: false, steps: [] };
const root = await mkdtemp(join(tmpdir(), "openbot-branch-shared-files-"));
const opened: string[] = [];

plugin({
  name: "branch-shared-files-electron-boundary",
  setup(build) {
    build.module("electron", () => ({
      loader: "object",
      exports: {
        app: { getPath: () => join(root, "user-data") },
        BrowserWindow: class {},
        dialog: {},
        ipcMain: {},
        protocol: {},
        shell: {
          openPath: async (path: string) => {
            opened.push(path);
            return "";
          },
          showItemInFolder: () => {},
        },
      },
    }));
  },
});

async function step(name: string, run: () => Promise<unknown>): Promise<void> {
  process.stdout.write(`- ${name}\n`);
  try {
    report.steps.push({ name, passed: true, detail: await run() });
  } catch (error) {
    report.steps.push({ name, passed: false, error: error instanceof Error ? error.message : String(error) });
    throw error;
  }
}

async function profile(name: string) {
  const folder = join(root, name);
  const database = new OpenBotDatabase(join(folder, "state"));
  const store = new AgentStore(join(folder, "state"), join(folder, "home"), database);
  const mailbox = new MailboxStore(join(folder, "state"), store.sharedRoot, database);
  const conversation = new ConversationRuntime(
    store,
    () => {},
    () => store.list(),
  );
  const threads = new AgentThreadStore(database);
  const tasks = new AgentTasks({
    store: threads,
    mailbox,
    conversation,
    models: agentThreadModels(store),
    hooks: {
      emit: (_event: AgentEvent) => {},
      agent: (agentId) => store.list().find((agent) => agent.id === agentId),
      defaultTaskLimit: () => 4,
      hold: () => null,
      queued: () => {},
      messagedTask: () => {},
      reportShown: () => Effect.void,
      turnActive: () => false,
      backgroundWork: () => false,
      waitsForUser: () => false,
      activeRoutineIds: () => new Set<string>(),
      archived: () => Effect.void,
      turnAnswer: () => null,
      closeTask: () => Effect.void,
      fork: () => {},
    },
  });
  await runCauseEffect(store.initialize());
  await runCauseEffect(mailbox.initialize());
  const createAgent = (agentName: string) =>
    runCauseEffect(
      store.createAgent({
        name: agentName,
        description: "Works on files",
        avatarSeed: agentName.toLowerCase(),
        avatarHue: null,
      }),
    );
  const agent = await createAgent("Lead");
  const mainThread = store.ensureThreadIdNow(agent.id);

  const source = (fileName: string, bytes: Uint8Array) => {
    const path = join(folder, fileName);
    writeFileSync(path, bytes);
    return path;
  };
  const show = async (id: string, attachments: AttachmentSummary[], staged: string[]) => {
    const snapshot = conversation.ensureSnapshot(agent.id, mainThread);
    const message: ConversationMessage = {
      id,
      turnId: `turn-${id}`,
      author: "assistant",
      source: "assistant",
      text: "The file is ready.",
      createdAt: new Date(Date.now() + snapshot.messages.length).toISOString(),
      status: "completed",
      attachments,
    };
    snapshot.messages.push(message);
    snapshot.revision = mailbox.persistGeneratedAttachmentsWithConversation(snapshot, "e2e.files", {}, staged).revision;
  };
  const attach = async (id: string, path: string) => {
    const copy = await runCauseEffect(
      mailbox.stageGeneratedCopy({
        sourcePath: path,
        name: basename(path),
        mimeType: "image/png",
        ownerAgentId: agent.id,
        ownerThreadId: mainThread,
      }),
    );
    await show(id, [copy], [copy.id]);
    return copy;
  };
  const branch = (messageId: string, requestId: string = crypto.randomUUID()) =>
    runCauseEffect(tasks.branch({ agentId: agent.id, taskId: null, messageId, requestId }));
  const filesOf = (threadId: string) =>
    conversation
      .ensureSnapshot(agent.id, threadId)
      .messages.flatMap((message) => message.attachments ?? [])
      .map((attachment) => attachment.id);
  const readable = async (ids: readonly string[]) =>
    (await Promise.all(ids.map((id) => runCauseEffect(mailbox.resolveAttachment(id))))).filter(Boolean).length;
  const generated = join(store.sharedRoot, "Transfers", "generated");
  const folders = () => (existsSync(generated) ? readdirSync(generated).length : 0);
  return {
    agent,
    attach,
    branch,
    createAgent,
    database,
    filesOf,
    folders,
    mailbox,
    mainThread,
    readable,
    show,
    source,
    store,
    tasks,
    threads,
  };
}

const image = randomBytes(1_960_000);

try {
  await step("Branches of a chat add no copy of its files, and the files open after a restart", async () => {
    const app = await profile("branches");
    const path = app.source("image.png", image);
    const originals: string[] = [];
    for (let index = 0; index < 4; index += 1) originals.push((await app.attach(`answer-${index}`, path)).id);
    const before = app.folders();
    const branched: string[] = [];
    for (let index = 0; index < BRANCHES; index += 1)
      branched.push(...app.filesOf((await app.branch("answer-3")).threadId));
    assert.equal(before, 4);
    assert.equal(app.folders(), before, "A branch writes no file.");
    assert.equal(new Set([...originals, ...branched]).size, 4 * (BRANCHES + 1), "Each copy has its own ID.");
    assert.equal(await app.readable(branched), 4 * BRANCHES);
    const restarted = new MailboxStore(join(root, "branches", "state"), app.store.sharedRoot, app.database);
    await runCauseEffect(restarted.initialize());
    for (const id of branched) assert.ok(await runCauseEffect(restarted.resolveAttachment(id)));
    app.database.close();
    return { folders: before, branches: BRANCHES, files: branched.length };
  });

  await step("A delete keeps a file until the last chat that uses it", async () => {
    const app = await profile("deletes");
    const original = await app.attach("answer", app.source("image.png", image));
    const [first] = app.filesOf((await app.branch("answer")).threadId);
    const [second] = app.filesOf((await app.branch("answer")).threadId);
    assert.ok(first && second);
    const path = app.mailbox.attachmentPath(original.id);
    assert.ok(path);
    await runCauseEffect(app.mailbox.deleteStoredFiles([original.id]));
    assert.equal(await app.readable([original.id]), 0);
    assert.equal(await app.readable([first, second]), 2, "The branches keep the file of the source chat.");
    await runCauseEffect(app.mailbox.deleteStoredFiles([first]));
    assert.equal(await app.readable([second]), 1);
    await runCauseEffect(app.mailbox.deleteStoredFiles([second]));
    assert.equal(existsSync(path), false, "The last delete removes the file.");
    app.database.close();
  });

  await step("A branch that fails keeps the files of its source chat", async () => {
    const app = await profile("failed");
    const original = await app.attach("answer", app.source("image.png", image));
    const store = app.threads.branch.bind(app.threads);
    app.threads.branch = () => {
      throw new Error("The disk is full.");
    };
    await assert.rejects(app.branch("answer"));
    app.threads.branch = store;
    assert.equal(await app.readable([original.id]), 1);
    assert.equal(app.mailbox.listStoredFiles().length, 1, "The failed branch leaves no record.");
    app.database.close();
  });

  await step("A delete of the source during a branch keeps the file for the branch", async () => {
    const app = await profile("race");
    const original = await app.attach("answer", app.source("image.png", image));
    const shared = await runCauseEffect(
      app.mailbox.stageSharedFile({
        attachmentId: original.id,
        ownerAgentId: app.agent.id,
        ownerThreadId: "openbot-thread-race",
      }),
    );
    assert.ok(shared);
    await runCauseEffect(app.mailbox.deleteStoredFiles([original.id]));
    app.mailbox.persistGeneratedAttachmentsWith([shared.id], "e2e.branch", () => null);
    assert.equal(await app.readable([shared.id]), 1);
    const late = await runCauseEffect(
      app.mailbox.stageSharedFile({
        attachmentId: original.id,
        ownerAgentId: app.agent.id,
        ownerThreadId: "openbot-thread-late",
      }),
    );
    assert.equal(late, null, "A deleted file is not shared again.");
    app.database.close();
  });

  await step("The delete of an agent or a channel keeps a file that another chat uses", async () => {
    const app = await profile("owners");
    const other = await app.createAgent("Reviewer");
    const [kept, unused] = await runCauseEffect(
      app.mailbox.prepareAttachments([app.source("kept.png", image), app.source("unused.png", randomBytes(4000))]),
    );
    assert.ok(kept && unused);
    await runCauseEffect(
      app.mailbox.enqueue({
        sender: { kind: "user" },
        recipientAgentIds: [app.agent.id],
        text: "Look at these files.",
        draftIds: [kept.id, unused.id],
        idempotencyKey: "e2e-owner",
      }),
    );
    const delivery = app.mailbox.deliveryForKey("e2e-owner")?.delivery;
    assert.ok(delivery);
    const [keptFile, unusedFile] = delivery.attachments;
    assert.ok(keptFile && unusedFile);
    const share = async (ownerAgentId: string, ownerThreadId: string) => {
      const shared = await runCauseEffect(
        app.mailbox.stageSharedFile({ attachmentId: keptFile.id, ownerAgentId, ownerThreadId }),
      );
      assert.ok(shared);
      app.mailbox.persistGeneratedAttachmentsWith([shared.id], "e2e.branch", () => null);
      return shared.id;
    };
    const reviewer = await share(other.id, "openbot-thread-reviewer");
    const channel = await share(other.id, "openbot-thread-channel");
    const path = app.mailbox.attachmentPath(keptFile.id);
    const unusedPath = app.mailbox.attachmentPath(unusedFile.id);
    assert.ok(path && unusedPath);
    assert.equal(dirname(path), dirname(unusedPath), "One message folder holds both files.");
    await runCauseEffect(app.mailbox.deleteAgentData(app.agent.id));
    assert.equal(await app.readable([reviewer, channel]), 2, "The other agent keeps the file.");
    assert.equal(existsSync(unusedPath), false, "The file that no chat uses is deleted.");
    await runCauseEffect(app.mailbox.deleteChannelData("e2e-channel", ["openbot-thread-channel"]));
    assert.equal(await app.readable([channel]), 0);
    assert.equal(await app.readable([reviewer]), 1);
    await runCauseEffect(app.mailbox.deleteAgentData(other.id));
    assert.equal(existsSync(dirname(path)), false, "The last delete removes the folder.");
    app.database.close();
  });

  await step("The delete of a source thread or of one recipient keeps a file that another chat uses", async () => {
    const app = await profile("sources");
    const other = await app.createAgent("Reviewer");
    const send = async (key: string, recipientAgentIds: string[], taskId?: string) => {
      const [draft] = await runCauseEffect(app.mailbox.prepareAttachments([app.source(`${key}.png`, image)]));
      assert.ok(draft);
      await runCauseEffect(
        app.mailbox.enqueue({
          sender: { kind: "user" },
          recipientAgentIds,
          text: "Look at this file.",
          draftIds: [draft.id],
          idempotencyKey: key,
          ...(taskId ? { taskId } : {}),
        }),
      );
      const delivery = app.mailbox.deliveryForKey(key)?.delivery;
      const file = delivery?.attachments[0];
      assert.ok(delivery && file);
      const shared = await runCauseEffect(
        app.mailbox.stageSharedFile({
          attachmentId: file.id,
          ownerAgentId: app.agent.id,
          ownerThreadId: `openbot-thread-${key}`,
        }),
      );
      assert.ok(shared);
      app.mailbox.persistGeneratedAttachmentsWith([shared.id], "e2e.branch", () => null);
      return { deliveryId: delivery.id, file: file.id, shared: shared.id };
    };
    const task = app.threads.create({
      agentId: app.agent.id,
      origin: "user",
      title: "Source thread",
      titleSource: "agent",
    });
    const inThread = await send("thread", [app.agent.id], task.taskId);
    await runCauseEffect(app.mailbox.markStarting(inThread.deliveryId));
    await runCauseEffect(app.mailbox.markRunning(inThread.deliveryId, "turn-thread"));
    await runCauseEffect(app.mailbox.markTerminal(inThread.deliveryId, "completed"));
    await runCauseEffect(app.mailbox.deleteTaskMessages(app.agent.id, task.taskId));
    assert.equal(await app.readable([inThread.file]), 0);
    assert.equal(await app.readable([inThread.shared]), 1, "The branch keeps the file of the deleted thread.");
    const edited = await send("edited", [app.agent.id, other.id]);
    const queued = app.mailbox.listQueue(other.id).deliveries.at(-1);
    assert.ok(queued);
    await runCauseEffect(app.mailbox.updateQueuedMessage(other.id, queued.id, "No file is needed.", [], []));
    assert.equal(await app.readable([edited.file]), 0);
    assert.equal(await app.readable([edited.shared]), 1, "An edit of a queued message keeps the file of the branch.");
    const toBoth = await send("both", [app.agent.id, other.id]);
    await runCauseEffect(app.mailbox.deleteAgentData(app.agent.id));
    assert.equal(await app.readable([toBoth.shared]), 0, "The branch goes with its agent.");
    assert.equal(await app.readable([toBoth.file]), 1, "The other recipient keeps the file.");
    app.database.close();
  });

  await step("Storage counts a file that a branch shares once", async () => {
    const app = await profile("storage");
    const [draft] = await runCauseEffect(app.mailbox.prepareAttachments([app.source("sent.png", image)]));
    assert.ok(draft);
    await runCauseEffect(
      app.mailbox.enqueue({
        sender: { kind: "user" },
        recipientAgentIds: [app.agent.id],
        text: "Look at this file.",
        draftIds: [draft.id],
        idempotencyKey: "e2e-storage",
      }),
    );
    const sent = app.mailbox.deliveryForKey("e2e-storage")?.delivery.attachments[0];
    assert.ok(sent);
    const shared = await runCauseEffect(
      app.mailbox.stageSharedFile({
        attachmentId: sent.id,
        ownerAgentId: app.agent.id,
        ownerThreadId: "openbot-thread-storage",
      }),
    );
    assert.ok(shared);
    app.mailbox.persistGeneratedAttachmentsWith([shared.id], "e2e.branch", () => null);
    const answer = randomBytes(5000);
    await app.attach("answer", app.source("answer.png", answer));
    const folder = join(root, "storage");
    const { usage } = await runCauseEffect(
      new StorageUsageScanner({
        roots: {
          database: join(folder, "state", "openbot.db"),
          downloads: join(folder, "downloads"),
          caches: [],
          logs: [],
          runtimes: null,
          data: folder,
        },
        database: () => app.database.connection,
        mailbox: app.mailbox,
        agents: () => [],
      }).scan({ scope: "host" }),
    );
    const bytes = (category: string) => usage.breakdown.find((row) => row.category === category)?.bytes;
    assert.equal(bytes("attachments"), image.byteLength);
    assert.equal(bytes("generated"), answer.byteLength, "The shared file counts only as the sent file.");
    app.database.close();
    return { attachments: bytes("attachments"), generated: bytes("generated") };
  });

  await step("Open gives one copy in a visible folder, and keeps the edits of the user", async () => {
    const app = await profile("open");
    const original = await app.attach("answer", app.source("image.png", image));
    const second = await app.attach("second", app.source("second.png", randomBytes(4000)));
    const [branched] = app.filesOf((await app.branch("answer")).threadId);
    assert.ok(branched);
    const { openAttachmentForServer } = await import("../src/main/ipc/attachment-handlers");
    const { openedAttachmentsFolder } = await import("../src/main/opened-attachments");
    const openedAttachmentsRoot = openedAttachmentsFolder(app.store.downloadsRoot);
    const platform = Object.getOwnPropertyDescriptor(process, "platform");
    assert.ok(platform);
    Object.defineProperty(process, "platform", { ...platform, value: "darwin" });
    const open = async (attachmentId: string) => {
      const before = opened.length;
      await openAttachmentForServer(
        {
          mailbox: app.mailbox,
          remoteServers: { downloadAttachment: () => Effect.die(new Error("No joined server.")) },
          getMainWindow: () => null,
          translate: translateFor("en"),
          openedAttachmentsRoot,
        },
        LOCAL_SERVER_ID,
        { attachmentId, action: "open" },
      );
      const path = opened[before];
      assert.ok(path);
      return path;
    };
    const copies = () => readdirSync(openedAttachmentsRoot).length;
    try {
      const path = await open(original.id);
      assert.equal(basename(path), "image.png");
      assert.deepEqual(readFileSync(path), image);
      const inHome = relative(join(root, "open", "home"), path).split(sep);
      assert.equal(
        inHome.some((part) => part.startsWith(".")),
        false,
        "Sandboxed apps cannot read a hidden folder.",
      );
      await Promise.all([open(original.id), open(original.id)]);
      assert.equal(await open(original.id), path, "A second Open gives the same file.");
      assert.equal(copies(), 1, "Each Open of one file uses one copy.");

      writeFileSync(path, "My edit");
      assert.equal(await app.readable([original.id, branched]), 2, "A save in another app changes no stored file.");
      const caches = join(root, "open", "caches");
      mkdirSync(join(caches, "server-file"), { recursive: true });
      const sources = {
        roots: {
          database: join(root, "open", "state", "openbot.db"),
          downloads: app.store.downloadsRoot,
          caches: [caches],
          logs: [],
          runtimes: null,
          data: join(root, "open"),
        },
        database: () => app.database.connection,
        mailbox: app.mailbox,
        agents: () => [],
      };
      const storage = new StorageUsageService(new StorageUsageScanner(sources), sources);
      await runCauseEffect(storage.clear("caches"));
      await Effect.runPromise(storage.dispose());
      assert.equal(readdirSync(caches).length, 0);
      assert.equal(await open(original.id), path);
      assert.equal(readFileSync(path, "utf8"), "My edit", "Clear and Open keep the edit.");

      const unchanged = await open(second.id);
      const old = new Date(Date.now() - 8 * DAY_MS);
      for (const copy of [path, unchanged]) utimesSync(dirname(copy), old, old);
      await open(branched);
      assert.equal(existsSync(unchanged), false, "An old copy with no change is removed.");
      assert.equal(readFileSync(path, "utf8"), "My edit", "An old edited copy stays.");
      assert.ok(existsSync(await open(second.id)), "A removed copy is made again.");
    } finally {
      Object.defineProperty(process, "platform", platform);
    }
    app.database.close();
  });

  report.passed = true;
} finally {
  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, "report.json"), `${JSON.stringify(report, null, 2)}\n`);
  await rm(root, { recursive: true, force: true });
}

process.stdout.write(`Branch shared files E2E passed: ${join(OUT, "report.json")}\n`);
