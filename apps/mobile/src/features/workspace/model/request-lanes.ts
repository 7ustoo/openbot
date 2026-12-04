export const attachmentDownloadKey = (serverId: string, attachmentId: string) => `${serverId}\n${attachmentId}`;

export interface DownloadQueue {
  run<T>(key: string, task: () => Promise<T>, tapped?: boolean): Promise<T>;
  prioritize(key: string): void;
}

interface WaitingDownload {
  key: string;
  start: () => void;
}

export const SMALL_DOWNLOADS_IN_FLIGHT = 3;

export function createDownloadQueue(inFlight = 1): DownloadQueue {
  let running = 0;
  const tappedTasks: WaitingDownload[] = [];
  const otherTasks: WaitingDownload[] = [];
  const otherLimit = inFlight > 1 ? inFlight - 1 : inFlight;
  function startWaiting() {
    for (;;) {
      const next =
        running < inFlight && tappedTasks.length
          ? tappedTasks.shift()
          : running < otherLimit
            ? otherTasks.shift()
            : undefined;
      if (!next) return;
      running += 1;
      next.start();
    }
  }
  return {
    async run(key, task, tapped = false) {
      if (running >= (tapped ? inFlight : otherLimit))
        await new Promise<void>((start) => (tapped ? tappedTasks : otherTasks).push({ key, start }));
      else running += 1;
      try {
        return await task();
      } finally {
        running -= 1;
        startWaiting();
      }
    },
    prioritize(key) {
      const index = otherTasks.findIndex((waiting) => waiting.key === key);
      if (index < 0) return;
      tappedTasks.push(...otherTasks.splice(index, 1));
      startWaiting();
    },
  };
}

      const next = waiting.pop();
