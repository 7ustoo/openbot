or the agent was not found.

When OpenBot restarts during a wait, the CLI reads the new URL and token and continues.`;
  /** @param {string} message @param {number} exitCode @param {boolean} [stale] */
  constructor(message, exitCode, stale = false) {
    this.stale = stale;
 * One request. When the URL or the token is old, it reads the automation folder again and tries one
 * more time. Each POST that the CLI sends can be repeated: a message has its retry key.
  try {
    return await requestOnce(target, method, path, body);
  } catch (error) {
    if (!(error instanceof CliError) || !error.stale) throw error;
    const fresh = await connection().catch(() => null);
    if (!fresh || (fresh.url === target.url && fresh.token === target.token)) throw error;
    Object.assign(target, fresh);
    return requestOnce(target, method, path, body);
  }
}

/**
 * @param {{ url: string, token: string }} target
 * @param {"GET" | "POST"} method
 * @param {string} path
 * @param {unknown} [body]
 * @returns {Promise<any>}
 */
async function requestOnce(target, method, path, body) {
    throw new CliError(`OpenBot does not answer at ${target.url}.`, EXIT.unreachable, true);
  } catch {}
  if (response.status === 401) throw new CliError(reason, EXIT.unreachable, true);
  throw new CliError(reason, response.status === 403 ? EXIT.unreachable : EXIT.failed);
    let delivery;
    try {
      delivery = await request(target, "GET", `${base}/deliveries/${encodeURIComponent(deliveryId)}`);
      if (delivery.status === "running" || delivery.status === "queued") {
    } catch (error) {
      if (!(error instanceof CliError) || !error.stale || Date.now() >= deadline) throw error;
  const timeout = flags.get("--timeout");
  const timeoutMs = duration(typeof timeout === "string" ? timeout : "30m");
    const target = await connection();
    const target = await connection();
    const waited = await waitForDelivery(target, agent, delivery.id, timeoutMs);
    const target = await connection();
      const target = await connection();
    const target = await connection();
 * @param {{ id: string, name: string }} agent
    return `${agent.name} waits for a person: answer in OpenBot, then run "openbot-cli status ${agent.id} ${delivery.id}".`;
