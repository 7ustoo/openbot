export const OVERSIZED_REQUEST_SOURCE = `const BASE64 = /^[A-Za-z0-9+/]+=*$/;
const isMedia = (value) =>
  ArrayBuffer.isView(value) ||
  value?.type === "Buffer" ||
  (typeof value === "string" && (value.startsWith("data:") || (value.length > 1000 && BASE64.test(value))));
const oversizedRequest = (request, window) => {
  if (window === undefined) return null;
  const text = JSON.stringify(request, (_key, value) => (isMedia(value) ? "" : value));
  const tokens = Math.ceil(text.length / 4);
  return tokens <= window
    ? null
    : new Error("The request (" + tokens + " tokens) exceeds the available context size (" + window + " tokens)");
};
`;
