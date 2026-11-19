  bytesReceived: number;
  limitMs: number;
function probeLeft(arm: ProbeArm, now: ProbeSample): boolean {
  const deadline = arm.at + Math.min(PROBE_DEADLINE_MS, arm.limitMs);
    const hostSends = now.bytesReceived > arm.bytesReceived;
    const answerBy = hostSends
      ? arm.at + Math.min(BUSY_HOST_DEADLINE_MS, arm.limitMs)
      : Math.min(deadline, left.at + answerWindowMs(arm));
