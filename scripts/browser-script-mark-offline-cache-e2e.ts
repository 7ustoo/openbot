import { runBrowserFixture } from "./browser-fixture";

await runBrowserFixture({
  name: "script-mark-offline-cache",
  title: "script mark offline cache",
  cases: { exact: 3 },
  scratch: "script-mark-offline",
});
