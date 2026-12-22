import type { AgentModelOption } from "@openbot/contracts/ipc";
import type { DynamicRecord } from "@openbot/contracts/runtime-values";
import { sourceText } from "@openbot/i18n/source";
import { Cause, Deferred, Effect, Fiber, Option } from "effect";
import type { AgentClient, AgentProvider } from "../agent-client";
import { getString } from "../protocol";
import type { ProfileClients } from "./profile-clients";
import {
  type GenerationObserver,
  generateTextWithoutTools,
  keepsSpareScreenThread,
  makeToollessDirectory,
  ProfileGenerationFailed,
  prepareScreenThread,
  removeToollessDirectory,
  startToolless,
  stopToolless,
  toollessTurn,
  type WarmThreadState,
} from "./profile-generation";

const WARM_IDLE_MS = 5 * 60_000;
const SCREEN_SETUP_JOIN_MS = 150;

export interface ScreenAccountScope {
  readonly accountId: string;
  readonly owner: () => AgentClient | null;
}

interface ClientTarget {
  readonly key: string;
  readonly provider: AgentProvider;
  readonly accountId: string | undefined;
  readonly owner: AgentClient;
  readonly current: () => boolean;
}

function providerChanged() {
  return new ProfileGenerationFailed({ cause: new Error(sourceText("error.agent.profileEndpointsChanged")) });
}

function profileBusy() {
  return new ProfileGenerationFailed({ cause: new Error(sourceText("error.agent.sideQuestionBusy")) });
}

interface WarmClient extends WarmThreadState {
  readonly owner: AgentClient;
  readonly client: AgentClient;
  readonly cwd: string;
  readonly onNotification: GenerationObserver;
  current?: () => boolean;
  busy: boolean;
  timer: ReturnType<typeof setTimeout> | null;
  readonly releasing: Set<Fiber.Fiber<void>>;
}

function warmClient(owner: AgentClient, client: AgentClient, cwd: string): WarmClient {
  const warm: WarmClient = {
    owner,
    client,
    cwd,
    busy: false,
    stale: false,
    prepared: null,
    timer: null,
    releasing: new Set(),
    release: (id) => releaseThread(warm, id),
    onNotification: ({ method, params }) => {
      if (method === "thread/closed" && warm.prepared?.id === getString(params, "threadId")) warm.prepared = null;
    },
  };
  if (client.provider === "codex") client.on("notification", warm.onNotification);
  return warm;
}

function releaseThread(entry: WarmClient, id: string) {
  const release = entry.client.releaseThread?.(id);
  if (!release) return Effect.void;
  const released = release.pipe(
    Effect.catch(() =>
      Effect.sync(() => {
        entry.stale = true;
      }),
    ),
  );
  if (entry.client.provider !== "claude") return released;
  return Effect.sync(() => {
    const fiber = Effect.runFork(released);
    entry.releasing.add(fiber);
    fiber.addObserver(() => entry.releasing.delete(fiber));
  });
}

export interface WarmGenerationsOptions {
  readonly ownerFor: (provider: AgentProvider) => AgentClient | null;
  readonly createClient: (provider: AgentProvider, accountId?: string) => AgentClient;
  readonly profileClients: ProfileClients;
}

export class WarmGenerations {
  readonly #options: WarmGenerationsOptions;
  readonly #warm = new Map<string, WarmClient>();
  readonly #opening = new Set<string>();
  readonly #preparing = new Map<string, { owner: AgentClient; ready: Deferred.Deferred<void>; timedOut: boolean }>();
  readonly #stopping = new Set<Fiber.Fiber<void>>();
  #revision = 0;

  constructor(options: WarmGenerationsOptions) {
    this.#options = options;
  }

  #target(provider: AgentProvider, scope?: ScreenAccountScope, current?: () => boolean): ClientTarget | null {
    const getOwner = scope?.owner ?? (() => this.#options.ownerFor(provider));
    const owner = getOwner();
    if (!owner || owner.provider !== provider || (scope && (provider !== "codex" || !scope.accountId))) return null;
    const revision = this.#revision;
    return {
      key: scope ? `${provider}:${scope.accountId}` : provider,
      provider,
      accountId: scope?.accountId,
      owner,
      current: () => this.#revision === revision && getOwner() === owner && current?.() !== false,
    };
  }

  readonly generate = Effect.fn("WarmGenerations.generate")(function* (
    this: WarmGenerations,
    provider: AgentProvider,
    model: AgentModelOption,
    prompt: string,
    observe?: GenerationObserver,
    images: readonly string[] = [],
    outputSchema: DynamicRecord | null = null,
    mode: "text" | "screen" = "text",
    scope?: ScreenAccountScope,
    current?: () => boolean,
  ) {
    const target = this.#target(provider, scope, current);
    if (current?.() === false || (scope && (!target || mode !== "screen"))) return yield* providerChanged();
    if (target && mode === "screen") {
      const preparing = this.#preparing.get(target.key);
      if (preparing?.owner === target.owner && !preparing.timedOut) {
        const joined = yield* Deferred.await(preparing.ready).pipe(Effect.timeoutOption(SCREEN_SETUP_JOIN_MS));
        if (Option.isNone(joined)) preparing.timedOut = true;
        if (!target.current()) return yield* providerChanged();
        if (this.#options.profileClients.busy()) return yield* profileBusy();
      }
    }
    const key = target?.key ?? provider;
    let warm = this.#warm.get(key);
    if (warm && !warm.busy && (warm.stale || warm.owner !== target?.owner || !warm.client.running)) {
      yield* this.#drop(key, warm);
      if (target && !target.current()) return yield* providerChanged();
      warm = this.#warm.get(key);
    }
    if (!target || warm?.busy || this.#opening.has(key) || (warm && warm.owner !== target.owner)) {
      const client = this.#options.createClient(provider, scope?.accountId);
      return yield* this.#options.profileClients.run(client, (cancelled) =>
        generateTextWithoutTools(
          client,
          model,
          prompt,
          () => cancelled() || (target ? !target.current() : current?.() === false),
          observe,
          mode,
          images,
          outputSchema,
        ),
      );
    }
    return yield* this.#useWarm(target, warm, "generate", (entry, prepare) =>
      toollessTurn(
        entry.client,
        entry.cwd,
        model,
        prompt,
        prepare,
        observe,
        mode,
        images,
        outputSchema,
        undefined,
        entry,
      ).pipe(
        Effect.tap(({ threadId }) => entry.release(threadId)),
        Effect.map((turn) => turn.text),
      ),
    );
  });

  readonly prepareScreen = Effect.fn("WarmGenerations.prepareScreen")(function* (
    this: WarmGenerations,
    model: AgentModelOption,
    outputSchema: DynamicRecord | null,
    scope?: ScreenAccountScope,
  ) {
    if (!keepsSpareScreenThread(model.provider) || !this.#options.profileClients.hasSpare()) return;
    const target = this.#target(model.provider, scope);
    if (!target) return;
    const { key, owner } = target;
    let warm = this.#warm.get(key);
    if (warm?.busy) return;
    if (warm && (warm.stale || warm.owner !== owner || !warm.client.running)) {
      yield* this.#drop(key, warm);
      if (!target.current() || this.#warm.has(key) || !this.#options.profileClients.hasSpare()) return;
      warm = undefined;
    }
    if (warm?.prepared || this.#opening.has(key) || this.#preparing.has(key)) return;
    const ready = Deferred.makeUnsafe<void>();
    this.#preparing.set(key, { owner, ready, timedOut: false });
    yield* this.#useWarm(target, warm, "prepare", (entry, prepare) =>
      Effect.gen(function* () {
        yield* prepare;
        entry.prepared = yield* prepareScreenThread(entry.client, entry.cwd, model, outputSchema);
      }),
    ).pipe(
      Effect.ensuring(
        Effect.sync(() => {
          this.#preparing.delete(key);
          Deferred.doneUnsafe(ready, Effect.void);
        }),
      ),
      Effect.ignore,
    );
  });

  #useWarm<A, E>(
    target: ClientTarget,
    warm: WarmClient | undefined,
    operation: "prepare" | "generate",
    use: (entry: WarmClient, prepare: Effect.Effect<void, ProfileGenerationFailed>) => Effect.Effect<A, E>,
  ) {
    const { key, owner } = target;
    return Effect.uninterruptibleMask((restore) =>
      Effect.gen({ self: this }, function* () {
        let entry = warm;
        if (!entry) {
          const client = this.#options.createClient(target.provider, target.accountId);
          this.#opening.add(key);
          const cwd = yield* makeToollessDirectory().pipe(
            Effect.ensuring(Effect.sync(() => this.#opening.delete(key))),
          );
          entry = warmClient(owner, client, cwd);
          if (!target.current()) {
            yield* this.#drop(key, entry);
            return yield* providerChanged();
          }
          if (operation === "prepare" && !this.#options.profileClients.hasSpare()) {
            yield* this.#drop(key, entry);
            return yield* profileBusy();
          }
          this.#warm.set(key, entry);
        }
        const current = entry;
        if (current.timer) clearTimeout(current.timer);
        current.timer = null;
        current.busy = true;
        current.current = target.current;
        const result = yield* restore(
          this.#options.profileClients.run(current.client, (cancelled) => {
            const start = warm
              ? Effect.void
              : Effect.suspend(() =>
                  cancelled() || !target.current() ? Effect.fail(providerChanged()) : startToolless(current.client),
                );
            return use(current, start);
          }),
        ).pipe(
          Effect.onError((cause) => {
            if (current.client.provider !== "claude") return this.#drop(key, current);
            return Effect.sync(() => {
              if (Cause.hasInterruptsOnly(cause) && current.prepared && this.#reusable(key, current, target))
                this.#arm(key, current);
              else this.#dropInBackground(key, current);
            });
          }),
          Effect.ensuring(
            Effect.sync(() => {
              current.busy = false;
              delete current.current;
            }),
          ),
        );
        if (!this.#reusable(key, current, target)) {
          if (current.client.provider === "claude") this.#dropInBackground(key, current);
          else yield* this.#drop(key, current);
        } else this.#arm(key, current);
        return result;
      }),
    );
  }

  readonly ownerStopped = Effect.fn("WarmGenerations.ownerStopped")(function* (
    this: WarmGenerations,
    owner: AgentClient,
  ) {
    for (const [key, warm] of this.#warm) {
      if (warm.owner !== owner) continue;
      if (warm.busy) warm.stale = true;
      else yield* this.#drop(key, warm);
    }
  });

  readonly stopIdle = Effect.fn("WarmGenerations.stopIdle")(function* (this: WarmGenerations, provider: AgentProvider) {
    for (const [key, warm] of this.#warm) {
      if (warm.client.provider !== provider) continue;
      if (warm.busy) warm.stale = true;
      else yield* this.#drop(key, warm);
    }
  });

  readonly dispose = Effect.fn("WarmGenerations.dispose")(function* (this: WarmGenerations) {
    this.#revision++;
    yield* Effect.forEach([...this.#warm], ([key, warm]) => this.#drop(key, warm), {
      concurrency: "unbounded",
      discard: true,
    });
    yield* Fiber.awaitAll([...this.#stopping]);
  });

  #reusable(key: string, warm: WarmClient, target: ClientTarget): boolean {
    return !warm.stale && target.current() && warm.client.running && this.#warm.get(key) === warm;
  }

  #arm(key: string, warm: WarmClient): void {
    warm.timer = setTimeout(() => {
      warm.timer = null;
      if (this.#warm.get(key) !== warm || warm.busy) return;
      this.#dropInBackground(key, warm);
    }, WARM_IDLE_MS);
    warm.timer.unref?.();
  }

  #dropInBackground(key: string, warm: WarmClient): void {
    const fiber = Effect.runFork(this.#drop(key, warm));
    this.#stopping.add(fiber);
    fiber.addObserver(() => this.#stopping.delete(fiber));
  }

  #drop(key: string, warm: WarmClient): Effect.Effect<void> {
    return Effect.suspend(() => {
      if (this.#warm.get(key) === warm) this.#warm.delete(key);
      if (warm.timer) clearTimeout(warm.timer);
      warm.timer = null;
      if (warm.client.provider === "codex") warm.client.off("notification", warm.onNotification);
      warm.prepared = null;
      return Fiber.awaitAll([...warm.releasing]).pipe(
        Effect.andThen(stopToolless(warm.client)),
        Effect.ignore,
        Effect.andThen(removeToollessDirectory(warm.cwd).pipe(Effect.ignore)),
      );
    });
  }
}
