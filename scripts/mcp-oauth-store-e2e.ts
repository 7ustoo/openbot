// Checks that an MCP sign-in can recover a server whose saved row is unread, without deleting the
// file and without dropping the rows of other servers. The first cases call the real
// `McpOAuthStore` directly. The sign-in cases run the real `McpOAuth` and the real SDK flow
// (discovery, registration, browser, token exchange) against a local OAuth server on the loopback
// address, so the store sees the writes in the order Connect makes them. The last case signs in to
// two accounts of one server, with `#account-…` addresses, and checks that each keeps its own row.
// The cipher is fake, so this does not open Keychain or a browser.
import { chmod, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { mcpAccountUrl } from "@openbot/contracts/mcp-accounts";
import {
  McpOAuth,
  type McpOAuthRecord,
  mcpOAuthAccountKey,
  mcpOAuthRecordSchema,
  normalizeResource,
} from "../src/backend/mcp-oauth-provider";
const REDIRECT_URL = "http://127.0.0.1:28417/mcp-auth";
    client: { client_id: `${name}-client`, redirect_uris: [REDIRECT_URL] },
}

/** Asserts that the file holds exactly `expected`, in any order. */
async function expectRows(path: string, expected: Record<string, string>): Promise<void> {
  const actual = await servers(path);
  assert.deepEqual(Object.keys(actual).sort(), Object.keys(expected).sort());
  for (const [resource, encrypted] of Object.entries(expected)) assert.equal(actual[resource], encrypted);
/** An authorization server and the protected-resource metadata of the MCP server at `/mcp`. */
async function startAuthorizationServer() {
  /** Each request line and body, so a case can check what left the computer. */
  const seen: string[] = [];
  const server = createServer(async (request, response) => {
    const url = new URL(request.url ?? "/", base);
    const body = await readBody(request);
    seen.push(`${request.url ?? ""} ${body}`);
    answer(url.pathname, request, response, body);
  });
  function answer(path: string, request: IncomingMessage, response: ServerResponse, body: string) {
    if (path === "/.well-known/oauth-authorization-server")
      return json(response, 200, {
        issuer: base,
        authorization_endpoint: `${base}/authorize`,
        token_endpoint: `${base}/token`,
        registration_endpoint: `${base}/register`,
        response_types_supported: ["code"],
        code_challenge_methods_supported: ["S256"],
        token_endpoint_auth_methods_supported: ["none"],
      });
    if (path === "/.well-known/oauth-protected-resource/mcp")
      return json(response, 200, { resource: `${base}/mcp`, authorization_servers: [base] });
    if (path === "/register")
      return json(response, 201, {
        client_id: "registered",
        redirect_uris: [REDIRECT_URL],
        token_endpoint_auth_method: "none",
      });
    if (path === "/token" && request.method === "POST") {
      // The token names the code, so a case can tell the sign-ins apart.
      const code = new URLSearchParams(body).get("code") ?? "";
      return json(response, 200, {
        access_token: `access-${code}`,
        token_type: "Bearer",
        expires_in: 3600,
        refresh_token: `refresh-${code}`,
      });
    }
    json(response, 404, {});
  }
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const address = server.address();
  assert.ok(address && typeof address === "object");
  const base = `http://127.0.0.1:${address.port}`;
  return { base, seen, close: () => new Promise<void>((done) => server.close(() => done())) };
}

function readBody(request: IncomingMessage): Promise<string> {
  return new Promise((done) => {
    let text = "";
    request.setEncoding("utf8");
    request.on("data", (chunk: string) => {
      text += chunk;
    });
    request.on("end", () => done(text));
  });
}

function json(response: ServerResponse, status: number, value: unknown) {
  response.writeHead(status, { "content-type": "application/json" });
  response.end(JSON.stringify(value));
}

/**
 * Runs one Connect on `store`: the browser page opens, and `finish` says whether the user signs in.
 * The server answers `code` with the access token `access-<code>`.
 */
async function connect(
  store: McpOAuthStore,
  url: string,
  finish: "sign-in" | "cancel",
  code = "signed-in",
): Promise<void> {
  let state: string | null = null;
  const oauth = new McpOAuth({
    storage: store,
    openExternal: async (page) => {
      state = new URL(page).searchParams.get("state");
    },
    redirectUrl: REDIRECT_URL,
  });
  try {
    const signIn = oauth.signIn(url);
    assert.ok(signIn);
    assert.equal(await runCauseEffect(signIn.begin()), true);
    assert.ok(state);
    if (finish === "cancel") {
      assert.equal(oauth.cancelSignIn(url), true);
      await assert.rejects(runCauseEffect(signIn.complete()));
      return;
    }
    assert.equal(oauth.receiveAuthorizationCode(state, code), true);
    await runCauseEffect(signIn.complete());
  } finally {
    await runCauseEffect(oauth.close());
  }
}

const auth = await startAuthorizationServer();
  // 1. A registration while every row is unread stays in memory; the file keeps every row.
  const lockedRows = {
  };
  await writeEnvelope(lockedPath, lockedRows);
  await runCauseEffect(locked.write(NOTION, registration("notion")));
  assert.equal(locked.read(NOTION)?.client?.client_id, "notion-client");
  await expectRows(lockedPath, lockedRows);
  // The failed sign-in clears the record, as `invalidateCredentials("all")` does.
  await runCauseEffect(locked.clear(NOTION));
  await expectRows(lockedPath, lockedRows);
  const registrationKeepsRows = { ok: true, servers: Object.keys(lockedRows).sort() };
  await runCauseEffect(locked.write(NOTION, registration("notion")));
  await runCauseEffect(locked.write(NOTION, { ...registration("notion"), ...tokens("notion-new") }));
  const recovered = await servers(lockedPath);
  assert.equal(recovered[VERCEL], lockedRows[VERCEL]);
  assert.notEqual(recovered[NOTION], lockedRows[NOTION]);
  assert.equal(reread.read(NOTION)?.client?.client_id, "notion-client");
  // server keeps its ciphertext, and only a completed sign-in replaces it.
  await runCauseEffect(mixed.write(STRIPE, registration("stripe")));
  assert.equal((await servers(mixedPath))[STRIPE], stripeRow);
  // 6. A file the operating system refuses to read is never replaced. Root reads every file.
  let refusedFile: { ok: boolean; skipped?: string } = { ok: true, skipped: "running as root" };
  if (process.getuid?.() !== 0) {
    const refusedPath = join(root, "refused.json");
    await writeEnvelope(refusedPath, lockedRows);
    await chmod(refusedPath, 0o000);
    const refused = new McpOAuthStore(refusedPath, current);
    assert.ok(await Effect.runPromise(refused.load()));
    await expectUnreadable(refused.write(NOTION, tokens("notion")));
    await runCauseEffect(refused.clear(NOTION));
    await chmod(refusedPath, 0o600);
    await expectRows(refusedPath, lockedRows);
    refusedFile = { ok: true };
  }

  // 7. Connect through the real SDK while every row is unread: a cancel keeps every row, and a
  // completed sign-in recovers that server and keeps the other row.
  const mcpUrl = `${auth.base}/mcp`;
  const resource = normalizeResource(mcpUrl);
  assert.ok(resource);
  const connectPath = join(root, "connect.json");
  const connectRows = {
    [resource]: encryptRecord("previous", tokens("local")),
  };
  await writeEnvelope(connectPath, connectRows);
  const connectStore = new McpOAuthStore(connectPath, current);
  assert.equal((await Effect.runPromise(connectStore.load()))?.message, UNREADABLE);
  await connect(connectStore, mcpUrl, "cancel");
  await expectRows(connectPath, connectRows);
  await connect(connectStore, mcpUrl, "sign-in");
  const afterConnect = new McpOAuthStore(connectPath, current);
  assert.equal(await Effect.runPromise(afterConnect.load()), null);
  assert.equal(afterConnect.read(resource)?.tokens?.access_token, "access-signed-in");
  assert.equal(afterConnect.read(resource)?.client?.client_id, "registered");
  assert.equal(afterConnect.read(resource)?.discovery?.authorizationServerUrl, auth.base);
  assert.equal((await servers(connectPath))[VERCEL], connectRows[VERCEL]);
  const connectRecovers = { ok: true, cancelKeptRows: 2, recovered: "local", kept: VERCEL };

  // 8. Connect through the real SDK for the unread server of a mixed file: a cancel keeps both
  // rows, and the sign-in keeps the readable row.
  const mixedConnectPath = join(root, "mixed-connect.json");
  const mixedConnectRows = {
    [resource]: encryptRecord("previous", tokens("local")),
  };
  await writeEnvelope(mixedConnectPath, mixedConnectRows);
  await connect(mixedConnect, mcpUrl, "cancel");
  await expectRows(mixedConnectPath, mixedConnectRows);
  await connect(mixedConnect, mcpUrl, "sign-in");
  assert.equal(afterMixedConnect.read(resource)?.tokens?.access_token, "access-signed-in");
  const mixedConnectRecovers = { ok: true, kept: NOTION, recovered: "local" };

  // 9. Two accounts of one server, and the row from before accounts: each sign-in keeps its own row.
  // A cancel and a removal of one account keep the others, and no address leaves with its fragment.
  const work = mcpAccountUrl(mcpUrl, "work");
  const personal = mcpAccountUrl(mcpUrl, "personal");
  const workKey = mcpOAuthAccountKey(work);
  const personalKey = mcpOAuthAccountKey(personal);
  assert.ok(workKey && personalKey);
  assert.equal(mcpOAuthAccountKey(mcpUrl), resource);
  assert.equal(new Set([resource, workKey, personalKey]).size, 3);
  const accountsPath = join(root, "accounts.json");
  const accounts = new McpOAuthStore(accountsPath, current);
  assert.equal(await Effect.runPromise(accounts.load()), null);
  const sentBefore = auth.seen.length;
  await connect(accounts, mcpUrl, "sign-in", "plain");
  await connect(accounts, work, "sign-in", "work");
  await connect(accounts, personal, "sign-in", "personal");
  const signedIn = await servers(accountsPath);
  // A third account that the user does not finish gets no token, and the other rows do not change.
  // Its client registration stays, as for any server whose first sign-in was cancelled.
  const third = mcpAccountUrl(mcpUrl, "third");
  await connect(accounts, third, "cancel");
  const afterCancel = await servers(accountsPath);
  for (const [key, row] of Object.entries(signedIn)) assert.equal(afterCancel[key], row);
  const thirdKey = mcpOAuthAccountKey(third);
  assert.ok(thirdKey);
  assert.equal(accounts.read(thirdKey)?.tokens, undefined);
  const accountsRead = new McpOAuthStore(accountsPath, current);
  assert.equal(await Effect.runPromise(accountsRead.load()), null);
  assert.equal(accountsRead.read(resource)?.tokens?.access_token, "access-plain");
  assert.equal(accountsRead.read(workKey)?.tokens?.access_token, "access-work");
  assert.equal(accountsRead.read(personalKey)?.tokens?.access_token, "access-personal");
  // Removing the Work account forgets only its row, as the gateway does when its server is removed.
  await runCauseEffect(accountsRead.clear(workKey));
  const afterRemove = new McpOAuthStore(accountsPath, current);
  assert.equal(await Effect.runPromise(afterRemove.load()), null);
  assert.equal(afterRemove.read(workKey), null);
  assert.equal(afterRemove.read(resource)?.tokens?.access_token, "access-plain");
  assert.equal(afterRemove.read(personalKey)?.tokens?.access_token, "access-personal");
  const sent = auth.seen.slice(sentBefore);
  assert.ok(sent.some((line) => line.startsWith("/token")));
  assert.ok(sent.every((line) => !line.includes("account-") && !line.includes("%23")));
  const accountsSeparate = {
    ok: true,
    rows: [resource, workKey, personalKey],
    afterRemove: [resource, personalKey],
    requests: sent.length,
  };

    registrationKeepsRows,
    refusedFile,
    connectRecovers,
    mixedConnectRecovers,
    accountsSeparate,
  await auth.close();
