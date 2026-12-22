const PROXY_VARIABLES = ["HTTP_PROXY", "HTTPS_PROXY", "ALL_PROXY"];
const LOOPBACK_HOST = /^(?:localhost|127(?:\.\d+){3}|\[::1\])$/u;
const LOOPBACK_BYPASSES = new Set(["*", "127.0.0.1", "127.0.0.0/8"]);

export function remoteProxyTakesLoopback(env: NodeJS.ProcessEnv): boolean {
  const bypasses = `${env.no_proxy ?? ""},${env.NO_PROXY ?? ""}`.split(/[\s,]+/u);
  if (bypasses.some((entry) => LOOPBACK_BYPASSES.has(entry))) return false;
  return PROXY_VARIABLES.flatMap((name) => [env[name.toLowerCase()], env[name]]).some(isRemoteProxy);
}

function isRemoteProxy(value: string | undefined): boolean {
  const address = value?.trim();
  if (!address) return false;
  const host = URL.parse(address.includes("://") ? address : `http://${address}`)?.hostname;
  return host === undefined || !LOOPBACK_HOST.test(host);
}
