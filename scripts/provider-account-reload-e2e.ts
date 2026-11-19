import { agentProviderName, type ProviderAccountState, type ProviderAccountStatus } from "@openbot/contracts/ipc";
import { sourceText } from "@openbot/i18n/source";
    // An account that lost its login after its check: the start of an agent on it must say so and
    // change the row, which stayed "connected" (#8277).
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

    // A login that ends while the agent's process runs: the turn fails, and the row must not stay
    // "connected" (#12479). A refusal without the sign-in expired text keeps it connected.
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

