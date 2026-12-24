import * as SecureStore from "expo-secure-store";
import { create } from "zustand";
import { writesInOrder } from "@/shared/lib/writes-in-order";

const key = "openbot.mobile.onboarding.computer.v1";
const MAX_ACCOUNTS = 20;

export const useComputerSetup = create<{ ready: boolean; waiting: readonly string[] }>(() => ({
  ready: false,
  waiting: [],
}));

function decodeWaitingAccounts(stored: string | null): string[] {
  let value: unknown = null;
  try {
    value = stored === null ? null : JSON.parse(stored);
  } catch {
    value = null;
  }
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

export async function loadComputerSetup(): Promise<void> {
  if (useComputerSetup.getState().ready) return;
  try {
    const stored = await SecureStore.getItemAsync(key);
    if (!useComputerSetup.getState().ready) useComputerSetup.setState({ waiting: decodeWaitingAccounts(stored) });
  } finally {
    useComputerSetup.setState({ ready: true });
  }
}

const write = writesInOrder(key);

export function setWaitsForComputer(userId: string, waits: boolean): void {
  const current = useComputerSetup.getState().waiting;
  if (current.includes(userId) === waits) return;
  const others = current.filter((item) => item !== userId);
  const waiting = waits ? [...others, userId].slice(-MAX_ACCOUNTS) : others;
  useComputerSetup.setState({ waiting });
  void write(() => JSON.stringify(waiting)).catch(() => undefined);
}
