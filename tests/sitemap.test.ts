import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";

const sitemap = readFileSync("public/sitemap.xml", "utf8");
const entries = [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => {
  const body = m[1];
  const loc = body.match(/<loc>https:\/\/collaborate8\.com([^<]*)<\/loc>/)?.[1] || "/";
  const lastmod = body.match(/<lastmod>([^<]*)<\/lastmod>/)?.[1];
  return { loc, lastmod };
});

describe("sitemap", () => {
  it("does not list the sign-in, sign-up or splash screens", () => {
    for (const p of ["/splash", "/signup", "/login"]) {
      expect(entries.map((e) => e.loc)).not.toContain(p);
    }
  });

  it("gives every URL one valid, non-future lastmod", () => {
    expect(entries.length).toBeGreaterThan(10);
    // Dubai calendar date (UTC+4, no daylight saving), matching the repo's commit dates.
    const today = new Date(Date.now() + 4 * 3600_000).toISOString().slice(0, 10);
    for (const e of entries) {
      expect(e.lastmod, e.loc).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(Number.isNaN(Date.parse(e.lastmod!)), e.loc).toBe(false);
      expect(e.lastmod! <= today, `${e.loc} lastmod ${e.lastmod} is in the future`).toBe(true);
    }
  });

  it("lists each URL once", () => {
    const locs = entries.map((e) => e.loc);
    expect(new Set(locs).size).toBe(locs.length);
  });
});
