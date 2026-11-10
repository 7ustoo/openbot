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
  return saveImage(() => agentFolder(serverId, agentId), avatarUrl, dataUrl);
}

function saveImage(folderOf: () => Directory, url: string, dataUrl: string): string {
  const v = version(url);
    const folder = folderOf();
    temporary.writeSync(match[2], { encoding: "base64" });
