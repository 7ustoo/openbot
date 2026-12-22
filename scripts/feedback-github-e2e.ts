import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { FEEDBACK_REPOSITORY, feedbackSearchTerms } from "@openbot/contracts/feedback";
import { Effect, Schema } from "effect";
import { feedbackOwner } from "../apps/auth-api/src/server/feedback-owner";
import { GitHubInstallationTokens } from "../apps/auth-api/src/server/github-installation-tokens";

const repo = FEEDBACK_REPOSITORY;
const repoUrl = `https://api.github.com/repos/${repo}`;
const key = generateKeyPairSync("rsa", { modulusLength: 2048 })
  .privateKey.export({ format: "pem", type: "pkcs8" })
  .toString();
const owner = await Effect.runPromise(feedbackOwner(key, "owner"));
const other = await Effect.runPromise(feedbackOwner(key, "other"));
const app = { login: "openbotgit[bot]" };
const request = {
  id: 39,
  author_association: "MEMBER",
  user: { login: "maintainer" },
  body: "What changed?\n<!-- openbot-request:regression -->",
};
const issue = {
  number: 17,
  html_url: `https://github.com/${repo}/issues/17`,
  user: app,
  state: "open",
  locked: false,
  repository_url: repoUrl,
  body: await Effect.runPromise(owner.mark("Report")),
  comments: 1,
};
const comments = [request];
const match = (number: number, title: string) => ({
  number,
  title,
  html_url: `https://github.com/${repo}/issues/${number}`,
});
const longTitle = "Conversation disappears during workspace synchronization following restart of chat";
const github = new GitHubInstallationTokens({
  clientId: "test",
  privateKey: key,
  fetch: async (url, init) => {
    if (url === `${repoUrl}/installation`) return Response.json({ id: 1 });
    if (url.endsWith("/installations/1/access_tokens"))
      return Response.json({ token: "local", expires_at: "2030-01-01T00:00:00Z" });
    assert.equal(init.method, "GET");
    if (url === `${repoUrl}/issues/17`) return Response.json(issue);
    if (url.startsWith(`${repoUrl}/issues/17/comments?`)) return Response.json(comments);
    const query = new URL(url).searchParams.get("q");
    if (query?.includes("is:open"))
      return Response.json({
        items: [
          match(5, "iOS setup"),
          match(17, "[Bug]: MCP 403 on iOS via VPN"),
          match(8, "Chat missing"),
          match(23, longTitle),
        ],
      });
    if (query?.includes("is:closed"))
      return Response.json({ items: [match(14, "MCP 403 on iOS via VPN"), match(9, "VPN settings")] });
    throw new Error("Unexpected request");
  },
});
assert.equal(feedbackSearchTerms(longTitle).length, 6);
const chat = await Effect.runPromise(github.searchIssues(repo, feedbackSearchTerms("Chat")));
assert.deepEqual(
  chat.map((item) => item.number),
  [8, 23],
);
const openOnly = await Effect.runPromise(github.searchIssues(repo, feedbackSearchTerms("iOS VPN MCP 403")));
assert.deepEqual(
  openOnly.map((item) => item.number),
  [17, 5],
);
const results = await Effect.runPromise(github.searchIssues(repo, feedbackSearchTerms("iOS VPN MCP 403"), true));
assert.deepEqual(
  results.map((item) => [item.number, !!item.closed]),
  [
    [17, false],
    [5, false],
    [14, true],
  ],
);
const check = (sender = owner) => Effect.runPromise(github.feedbackFollowUp(repo, 17, sender.sentBy));
assert.deepEqual(await check(), { id: 39, question: "regression" });
assert.equal(await check(other), null);
issue.repository_url = "https://api.github.com/repos/example/moved";
assert.equal(await check(), null);
issue.repository_url = repoUrl;
request.author_association = "NONE";
assert.equal(await check(), null);
request.author_association = "MEMBER";
request.body = "<!-- openbot-request:run commands -->";
assert.equal(await check(), null);
request.body = "<!-- openbot-request:steps -->";
comments.push({ id: 40, author_association: "NONE", user: app, body: await Effect.runPromise(owner.mark("Answer")) });
assert.equal(await check(), null);
comments.push({ ...request, id: 41 });
assert.deepEqual(await check(), { id: 41, question: "steps" });
issue.locked = true;
assert.equal(await check(), null);
const checkRefusal = async () => {
  const result = await Effect.runPromise(Effect.result(github.commentIssue(repo, 17, "answer")));
  assert.equal(result._tag, "Failure");
  assert.equal(result.failure.code, "issue_not_open");
};
await checkRefusal();
issue.locked = false;
issue.state = "closed";
await checkRefusal();
assert.equal(await check(), null);
const privateRepo = `${repo.split("/")[0]}/withdrawn-feedback`;
const tokenRequestSchema = Schema.Struct({
  repositories: Schema.Array(Schema.String),
  permissions: Schema.Record(Schema.String, Schema.String),
});
type TokenRequest = typeof tokenRequestSchema.Type;
const withdraw = async (issueSender: typeof owner, target: string | null) => {
  const minted: TokenRequest[] = [];
  const body = await Effect.runPromise(issueSender.mark("Report"));
  const comment = await Effect.runPromise(owner.mark("Same problem"));
  let moved = false;
  let deleted = false;
  const service = new GitHubInstallationTokens({
    clientId: "test",
    privateKey: key,
    fetch: async (url, init) => {
      if (url === `${repoUrl}/installation`) return Response.json({ id: 1 });
      if (url.endsWith("/installations/1/access_tokens")) {
        minted.push(Schema.decodeUnknownSync(tokenRequestSchema)(JSON.parse(String(init.body))));
        return Response.json({ token: `token-${minted.length}`, expires_at: "2030-01-01T00:00:00Z" });
      }
      const used = minted[Number(new Headers(init.headers).get("Authorization")?.split("token-")[1]) - 1];
      assert.ok(used);
      if (url === `${repoUrl}/issues/17`)
        return Response.json({ node_id: "issue", repository_url: repoUrl, body, user: app });
      if (url.startsWith(`${repoUrl}/issues/17/comments?`))
        return Response.json([{ id: 40, body: comment, user: app }]);
      if (url === `${repoUrl}/issues/comments/40` && init.method === "DELETE") {
        deleted = true;
        return new Response(null, { status: 204 });
      }
      if (url === `https://api.github.com/repos/${privateRepo}`) return Response.json({ node_id: "private" });
      if (url === "https://api.github.com/graphql") {
        const reachesBoth = [repo, privateRepo].every((name) => used.repositories.includes(name.split("/")[1] ?? ""));
        if (!reachesBoth || used.permissions.issues !== "write" || used.permissions.contents !== "write")
          return Response.json({ errors: [{ type: "FORBIDDEN", message: "Resource not accessible by integration" }] });
        moved = true;
        return Response.json({ data: { transferIssue: { issue: { number: 1 } } } });
      }
      throw new Error("Unexpected request");
    },
  });
  const result = await Effect.runPromise(Effect.result(service.withdrawFeedback(repo, 17, owner.sentBy, target)));
  return {
    outcome: result._tag === "Success" ? result.success : result.failure.code,
    moved,
    deleted,
    permissions: minted.map((token) => token.permissions),
  };
};
const issuesOnly = { issues: "write" };
const withdrawals = {
  issue: await withdraw(owner, privateRepo),
  issueWithoutPrivateRepository: await withdraw(owner, null),
  commentWithoutPrivateRepository: await withdraw(other, null),
};
assert.deepEqual(withdrawals, {
  issue: {
    outcome: "issue",
    moved: true,
    deleted: false,
    permissions: [issuesOnly, { issues: "write", contents: "write" }],
  },
  issueWithoutPrivateRepository: {
    outcome: "feedback_withdraw_unavailable",
    moved: false,
    deleted: false,
    permissions: [issuesOnly],
  },
  commentWithoutPrivateRepository: {
    outcome: "comment",
    moved: false,
    deleted: true,
    permissions: [issuesOnly],
  },
});
const out = resolve(".openbot-build/feedback-github-e2e");
mkdirSync(out, { recursive: true });
writeFileSync(
  resolve(out, "report.json"),
  JSON.stringify(
    {
      results,
      chat,
      verifiedRequest: true,
      withdrawals,
      ignored: [
        "outside reporter",
        "moved issue",
        "untrusted comment",
        "unknown question",
        "answered",
        "locked",
        "closed",
      ],
    },
    null,
    2,
  ),
);
process.stdout.write(`PASS ${out}/report.json\n`);
