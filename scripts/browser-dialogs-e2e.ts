import { runBrowserFixture } from "./browser-fixture";

await runBrowserFixture({ name: "dialogs", title: "dialog", cases: { minimum: 62 }, quickJs: true, pagePreload: true });
