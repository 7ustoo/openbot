/**
 * Runs at most `limit` tasks at a time. A free slot goes to the newest waiting task: a screen that
 * opens after a burst of reads waits for one read, not for the whole burst.
 */
      const next = waiting.pop();
