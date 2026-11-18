 * and the system can delete it when the device is low on storage. Channel images are kept the same
 * way, at `<server>/_channels/<channel>/<v>.<extension>`, so they share the size limit and go with
 * the server.
const CHANNELS = "_channels";
const channelFolder = (serverId: string, channelId: string) =>
  new Directory(Paths.cache, ROOT, segment(serverId), CHANNELS, segment(channelId));
  return savedImage(() => agentFolder(serverId, agentId), avatarUrl);
}

/** The saved channel image as a `file://` URI, or `null` when this phone has no copy of this version. */
export function savedChannelImage(serverId: string, channelId: string, imageUrl: string): string | null {
  return savedImage(() => channelFolder(serverId, channelId), imageUrl);
}

/** Saves a channel image that the host sent as a data URL, as `saveAgentAvatar` saves a photo. */
export function saveChannelImage(serverId: string, channelId: string, imageUrl: string, dataUrl: string): string {
  return saveImage(() => channelFolder(serverId, channelId), imageUrl, dataUrl);
}

function savedImage(folderOf: () => Directory, url: string): string | null {
    const v = version(url);
    const folder = folderOf();
  const uri = saveImage(() => agentFolder(serverId, agentId), avatarUrl, dataUrl);
  if (uri !== dataUrl && savedAgentAvatarNotice === null)
    savedAgentAvatarNotice = setTimeout(noticeSavedAgentAvatars, SAVED_NOTICE_DELAY_MS);
  return uri;
}

/**
 * A burst of saves, such as the photos of all agents at the first start, gives one notice. Each notice
 * makes the workspace and the parts that give pictures to the system compute again.
 */
const SAVED_NOTICE_DELAY_MS = 1_000;
let savedAgentAvatars = 0;
let savedAgentAvatarNotice: ReturnType<typeof setTimeout> | null = null;
const savedAgentAvatarListeners = new Set<() => void>();

function noticeSavedAgentAvatars() {
  savedAgentAvatarNotice = null;
  savedAgentAvatars += 1;
  for (const listener of savedAgentAvatarListeners) listener();
}

/**
 * Tells the parts that give agent pictures to the system (notifications, the share extension, the
 * shortcuts) that a new photo is on this phone, so they use it in place of the plush.
 */
export function subscribeSavedAgentAvatars(listener: () => void): () => void {
  savedAgentAvatarListeners.add(listener);
  return () => savedAgentAvatarListeners.delete(listener);
}

/** The count of photos saved in this session. It changes when a new photo is saved. */
export function savedAgentAvatarCount() {
  return savedAgentAvatars;
}

function saveImage(folderOf: () => Directory, url: string, dataUrl: string): string {
  const v = version(url);
    const folder = folderOf();
    temporary.writeSync(match[2], { encoding: "base64" });
