export function configureLinuxPasswordStore(): boolean {
  if (process.platform !== "linux" || app.commandLine.hasSwitch("password-store")) return false;
  if (!chromiumPicksBasic(process.env)) return false;
