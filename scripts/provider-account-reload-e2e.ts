import { agentProviderName, type ProviderAccountState, type ProviderAccountStatus } from "@openbot/contracts/ipc";
import { sourceText } from "@openbot/i18n/source";
    case "account/rateLimits/read":
      if (fs.existsSync(path.join(folder, "usage-refused"))) {
        fs.writeFileSync(path.join(folder, "usage-read"), "");
        return write({ id: message.id, error: { code: -32603, message: "Usage service refused the read" } });
      }
      result = { rateLimits: null, rateLimitsByLimitId: null };
      break;
  let claudeUsageRefused = false;
  let claudeUsageReads = 0;
            setPermissionMode: async () => undefined,
            usage_EXPERIMENTAL_MAY_CHANGE_DO_NOT_RELY_ON_THIS_API_YET: async () => {
              if (!claudeUsageRefused) return { rate_limits_available: false };
              claudeUsageReads += 1;
              return { rate_limits_available: true };
            },
    const lostLogin = new ProviderAccountStore(accountsPath, accountsRoot);
    await runCauseEffect(lostLogin.load());
    runtime = createRuntime(lostLogin);
    await runCauseEffect(runtime.start());
    await waitForAccounts(runtime, "connected");
    await runCauseEffect(agents.initialize());
    const agent = await runCauseEffect(
      agents.createAgent({ name: "Writer", description: "", avatarSeed: "account-a", avatarHue: null }),
    );
    for (const account of lostLogin.list()) await saveAccount(lostLogin.home(account), null);
    for (const provider of providersToCheck) {
      const accountId = lostLogin.list(provider)[0]?.id;
      assert.ok(accountId);
      await assert.rejects(
        runCauseEffect(runtime.ensureAgentClient({ ...agent, provider, providerAccountId: accountId })),
        /account is signed out\. Sign in again\./,
      );
    }
    await waitForAccounts(runtime, "signed-out");
    for (const account of lostLogin.list()) await saveAccount(lostLogin.home(account), "restored@example.invalid");
    results.push({ name: "an agent start that finds no login marks the account signed out", passed: true });
    await stop(runtime);
    runtime = undefined;

    const turnLostLogin = new ProviderAccountStore(accountsPath, accountsRoot);
    await runCauseEffect(turnLostLogin.load());
    runtime = createRuntime(turnLostLogin);
    await runCauseEffect(runtime.start());
    await waitForAccounts(runtime, "connected");
    for (const provider of providersToCheck) {
      const accountId = turnLostLogin.list(provider)[0]?.id;
      assert.ok(accountId);
      const client = await runCauseEffect(
        runtime.ensureAgentClient({ ...agent, provider, providerAccountId: accountId }),
      );
      assert.ok(client instanceof EventEmitter);
      const turnFailed = (message: string) =>
        client.emit("notification", { method: "error", params: { threadId: "thread", turnId: "turn", message } });
      turnFailed("API Error: 403 Forbidden");
      const row = () =>
        runtime
          ?.status()
          .providers?.find((status) => status.id === provider)
          ?.accounts?.find((a) => a.id === accountId);
      assert.equal(row()?.state, "connected");
      turnFailed(sourceText("error.provider.signInExpired", { provider: agentProviderName(provider) }));
      assert.equal(row()?.state, "signed-out");
    }
    results.push({ name: "a turn that finds no login marks the account signed out", passed: true });
    await stop(runtime);
    runtime = undefined;

    const refusedUsage = new ProviderAccountStore(accountsPath, accountsRoot);
    await runCauseEffect(refusedUsage.load());
    const codexSecondary = refusedUsage.list("codex")[0];
    assert.ok(codexSecondary);
    await writeFile(join(refusedUsage.home(codexSecondary), "usage-refused"), "");
    claudeUsageRefused = true;
    runtime = createRuntime(refusedUsage);
    await runCauseEffect(runtime.start());
    await waitForAccounts(runtime, "connected");
    assert.ok(claudeUsageReads > 0, "the Claude account check read the usage");
    await readFile(join(refusedUsage.home(codexSecondary), "usage-read"));
    claudeUsageRefused = false;
    await rm(join(refusedUsage.home(codexSecondary), "usage-refused"));
    results.push({ name: "a background check whose usage read fails keeps the account connected", passed: true });
    await stop(runtime);
    runtime = undefined;

