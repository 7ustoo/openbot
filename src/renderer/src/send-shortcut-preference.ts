import type { QuoteShortcutModifier } from "@openbot/ui/features/conversation/SelectionActions";
function writeSendShortcutMode(mode: SendShortcutMode, storage?: PreferenceStorage): void {
function devicePlatform(userAgentDataPlatform?: string, fallbackPlatform?: string): "darwin" | "win32" | "linux" {

/** The modifier of the quote chord for selected text: Command on macOS, Control elsewhere. */
export function deviceQuoteShortcut(appPlatform?: "darwin" | "win32" | "linux"): QuoteShortcutModifier {
  return (appPlatform ?? currentDevicePlatform()) === "darwin" ? "meta" : "ctrl";
}
