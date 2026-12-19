import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { Effect } from "effect";

const run = promisify(execFile);
const check = `
ObjC.import("AppKit");
function run(args) {
  const id = "com.caldis.Mos";
  const running = $.NSRunningApplication.runningApplicationsWithBundleIdentifier(id);
  if (!running.count) return false;
  const version = ObjC.unwrap($.NSBundle.bundleWithURL(running.firstObject.bundleURL).objectForInfoDictionaryKey("CFBundleShortVersionString"));
  if (typeof version !== "string" || !version.startsWith("3.")) return false;
  const settings = $.NSUserDefaults.alloc.initWithSuiteName(id);
  if (!settings.boolForKey("reverse")) return false;
  const data = settings.dataForKey("applications");
  if (!data || !data.length || data.length > 1048576) return false;
  const profiles = JSON.parse(ObjC.unwrap($.NSString.alloc.initWithDataEncoding(data, $.NSUTF8StringEncoding)));
  if (!Array.isArray(profiles)) return false;
  if (profiles.length) {
    const target = $.NSRunningApplication.runningApplicationWithProcessIdentifier(Number(args[0]));
    const bundle = ObjC.unwrap(target.bundleURL.path);
    const executable = ObjC.unwrap(target.executableURL.path);
    const profile = profiles.find(row => bundle && row.path === bundle) || profiles.find(row => executable && row.path === executable);
    if (profile) return !!profile.scrollBasic && profile.scrollBasic.reverse === true;
  }
  return !settings.boolForKey("allowlist");
}
`;

export const macWheelReversed = Effect.fn("ScreenAssistant.macWheelReversed")(function* (pid: number) {
  if (process.platform !== "darwin") return false;
  return yield* Effect.tryPromise({
    try: (signal) =>
      run("/usr/bin/osascript", ["-l", "JavaScript", "-e", check, String(pid)], {
        signal,
        timeout: 500,
        maxBuffer: 4096,
      }),
    catch: () => false,
  }).pipe(
    Effect.map(({ stdout }) => stdout.trim() === "true"),
    Effect.catch(() => Effect.succeed(false)),
  );
});
