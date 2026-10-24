  /** The data bytes that the selected pair received until now. */
  bytesReceived: number;
  /** The caller's request timeout. The probe never waits longer. */
  limitMs: number;
function probeLeft(arm: ProbeArm, now: ProbeSample): boolean {
 * When
 * the host sent data after the arm, such as the acknowledgement of the probe, the wait extends to
 * 60 s after the arm: the host has the probe and is only slow (#1954).
 * The caller's timeout limits each deadline.
  const deadline = arm.at + Math.min(PROBE_DEADLINE_MS, arm.limitMs);
    // Data from the host after the arm includes the acknowledgement of the probe: the host has it.
    const hostSends = now.bytesReceived > arm.bytesReceived;
    const answerBy = hostSends
      ? arm.at + Math.min(BUSY_HOST_DEADLINE_MS, arm.limitMs)
      : Math.min(deadline, left.at + answerWindowMs(arm));
