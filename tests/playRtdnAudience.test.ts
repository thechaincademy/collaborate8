import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { DEFAULT_AUD, rtdnAudience } from "../supabase/functions/google-play-rtdn/audience";

describe("google-play-rtdn push token audience", () => {
  it("defaults to the London function URL", () => {
    expect(DEFAULT_AUD).toBe("https://byrwtxdalhsmvktuzoya.supabase.co/functions/v1/google-play-rtdn");
    expect(rtdnAudience(undefined)).toBe(DEFAULT_AUD);
    expect(rtdnAudience("")).toBe(DEFAULT_AUD);
    expect(rtdnAudience("  ")).toBe(DEFAULT_AUD);
  });

  it("uses the configured audience when one is set", () => {
    expect(rtdnAudience("https://example.test/push")).toBe("https://example.test/push");
  });

  it("no longer names the old project", () => {
    for (const f of ["supabase/functions/google-play-rtdn/index.ts", "supabase/functions/google-play-rtdn/audience.ts"]) {
      expect(readFileSync(f, "utf8")).not.toContain("eycpkzbjylzzynkfggis");
    }
  });
});
