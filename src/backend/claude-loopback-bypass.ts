const PROXY_VARIABLES = ["http_proxy", "HTTP_PROXY", "https_proxy", "HTTPS_PROXY", "all_proxy", "ALL_PROXY"];
const LOOPBACK_HOST = "127.0.0.1";

export function claudeLoopbackBypass(value: (name: string) => string | undefined): Record<string, string> {
  if (!PROXY_VARIABLES.some((name) => value(name)?.trim())) return {};
  const lower = value("no_proxy")?.trim();
  const upper = value("NO_PROXY")?.trim();
  const withLoopback = (hosts: string | undefined) => {
    const entries = hosts?.split(/[\s,]+/u).filter(Boolean) ?? [];
    return entries.includes("*") || entries.includes(LOOPBACK_HOST)
      ? entries.join(",")
      : [...entries, LOOPBACK_HOST].join(",");
  };
  return { no_proxy: withLoopback(lower || upper), NO_PROXY: withLoopback(upper || lower) };
}
