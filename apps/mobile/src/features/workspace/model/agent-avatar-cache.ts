const CHANNELS = "_channels";
const channelFolder = (serverId: string, channelId: string) =>
  new Directory(Paths.cache, ROOT, segment(serverId), CHANNELS, segment(channelId));
  return savedImage(() => agentFolder(serverId, agentId), avatarUrl);
}

export function savedChannelImage(serverId: string, channelId: string, imageUrl: string): string | null {
  return savedImage(() => channelFolder(serverId, channelId), imageUrl);
}

export function saveChannelImage(serverId: string, channelId: string, imageUrl: string, dataUrl: string): string {
  return saveImage(() => channelFolder(serverId, channelId), imageUrl, dataUrl);
}

function savedImage(folderOf: () => Directory, url: string): string | null {
    const v = version(url);
    const folder = folderOf();
  } catch {}
  const uri = saveImage(() => agentFolder(serverId, agentId), avatarUrl, dataUrl);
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

function saveImage(folderOf: () => Directory, url: string, dataUrl: string): string {
  const v = version(url);
    const folder = folderOf();
    temporary.writeSync(match[2], { encoding: "base64" });
  } catch {}
  } catch {}
