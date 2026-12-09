import { AppState } from "react-native";
const CHANNELS = "_channels";
const channelFolder = (serverId: string, channelId: string) =>
  new Directory(Paths.cache, ROOT, segment(serverId), CHANNELS, segment(channelId));
const EVICT_CHECK_BYTES = 2 * 1024 * 1024;
let knownBytes: number | null = null;
const savedUris = new Map<string, string | null>();

AppState.addEventListener("change", (state) => {
  if (state !== "active") return;
  savedUris.clear();
  knownBytes = null;
});

    if (total <= MAX_BYTES) break;
    savedUris.clear();
  knownBytes = total;
function evictAfterWrite(bytes: number) {
  if (knownBytes === null || knownBytes + bytes > MAX_BYTES - EVICT_CHECK_BYTES) evict();
  else knownBytes += bytes;
}

const agentKey = (serverId: string, agentId: string, url: string) =>
  `agent\u0000${serverId}\u0000${agentId}\u0000${url}`;
const channelKey = (serverId: string, channelId: string, url: string) =>
  `channel\u0000${serverId}\u0000${channelId}\u0000${url}`;

  return savedImage(agentKey(serverId, agentId, avatarUrl), () => agentFolder(serverId, agentId), avatarUrl);
}

export function savedChannelImage(serverId: string, channelId: string, imageUrl: string): string | null {
  return savedImage(channelKey(serverId, channelId, imageUrl), () => channelFolder(serverId, channelId), imageUrl);
}

export function saveChannelImage(serverId: string, channelId: string, imageUrl: string, dataUrl: string): string {
  return saveImage(
    channelKey(serverId, channelId, imageUrl),
    () => channelFolder(serverId, channelId),
    imageUrl,
    dataUrl,
  );
}

function savedImage(key: string, folderOf: () => Directory, url: string): string | null {
  const known = savedUris.get(key);
  if (known !== undefined) return known;
  const uri = findSavedImage(folderOf, url);
  savedUris.set(key, uri);
  return uri;
}

function findSavedImage(folderOf: () => Directory, url: string): string | null {
    const v = version(url);
    const folder = folderOf();
  } catch {}
  const uri = saveImage(
    agentKey(serverId, agentId, avatarUrl),
    () => agentFolder(serverId, agentId),
    avatarUrl,
    dataUrl,
  );
  if (uri !== dataUrl && savedAgentAvatarNotice === null)
    savedAgentAvatarNotice = setTimeout(noticeSavedAgentAvatars, SAVED_NOTICE_DELAY_MS);
  return uri;
}

const SAVED_NOTICE_DELAY_MS = 1_000;
let savedAgentAvatars = 0;
let savedAgentAvatarNotice: ReturnType<typeof setTimeout> | null = null;
const savedAgentAvatarListeners = new Set<() => void>();

function noticeSavedAgentAvatars() {
  savedAgentAvatarNotice = null;
  savedAgentAvatars += 1;
  for (const listener of savedAgentAvatarListeners) listener();
}

export function subscribeSavedAgentAvatars(listener: () => void): () => void {
  savedAgentAvatarListeners.add(listener);
  return () => savedAgentAvatarListeners.delete(listener);
}

export function savedAgentAvatarCount() {
  return savedAgentAvatars;
}

function saveImage(key: string, folderOf: () => Directory, url: string, dataUrl: string): string {
  const v = version(url);
    const folder = folderOf();
    temporary.writeSync(match[2], { encoding: "base64" });
    for (const [saved, uri] of savedUris) if (uri?.startsWith(folder.uri)) savedUris.delete(saved);
    savedUris.set(key, file.uri);
    evictAfterWrite(file.size);
    savedUris.clear();
    knownBytes = null;
  } catch {}
    savedUris.clear();
    knownBytes = null;
  } catch {}
