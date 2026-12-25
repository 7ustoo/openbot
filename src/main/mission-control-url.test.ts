import { DEFAULT_MISSION_CONTROL_URL, parseMissionControlUrl } from "@openbot/contracts/mission-control";
import { describe, expect, it } from "vitest";

describe("parseMissionControlUrl", () => {
  it("keeps the default Mission Control address", () => {
    expect(parseMissionControlUrl(DEFAULT_MISSION_CONTROL_URL)).toBe(DEFAULT_MISSION_CONTROL_URL);
  });

  it("accepts http and https addresses", () => {
    expect(parseMissionControlUrl(" https://example.com/path ")).toBe("https://example.com/path");
    expect(parseMissionControlUrl("http://127.0.0.1:8787/")).toBe("http://127.0.0.1:8787/");
  });

  it("rejects empty, credentialed, and non-web addresses", () => {
    expect(parseMissionControlUrl("")).toBeNull();
    expect(parseMissionControlUrl("javascript:alert(1)")).toBeNull();
    expect(parseMissionControlUrl("file:///tmp/page.html")).toBeNull();
    expect(parseMissionControlUrl("https://user:secret@example.com/")).toBeNull();
  });
});
