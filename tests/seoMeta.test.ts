import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import routeMeta from "../src/seo/routeMeta";
import { relatedGuides } from "../src/seo/relatedGuides";
import { replaceRouteHead } from "../scripts/routeHeadPlugin";
import worker from "../cloudflare/web-worker.js";

const sitemap = readFileSync("public/sitemap.xml", "utf8");
const read = (path: string) => readFileSync(path, "utf8");

describe("public route metadata", () => {
  test("the retargeted pages have titles of 60 characters or fewer and descriptions of 155 or fewer", () => {
    const retargeted = ["/", "/child-maintenance-calculator", "/resources/is-my-child-maintenance-fair", "/resources/finances-after-separation", "/resources/what-does-child-maintenance-cover", "/resources/how-long-do-you-pay-child-maintenance"];
    for (const m of routeMeta.filter((r) => retargeted.includes(r.route))) {
      expect(m.title.length).toBeLessThanOrEqual(60);
      expect(m.description.length).toBeLessThanOrEqual(155);
    }
  });

  test("canonical URLs have no trailing slash (except home) and match the route", () => {
    for (const m of routeMeta) {
      expect(m.canonical).toBe(`https://collaborate8.com${m.route}`);
      expect(m.ogUrl).toBe(m.canonical);
    }
  });

  test("every sitemap URL has route metadata with the same canonical", () => {
    const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    const canon = new Set(routeMeta.map((m) => m.canonical));
    for (const u of urls) expect(canon.has(u)).toBe(true);
  });

  test("no em or en dashes in the SEO copy", () => {
    for (const m of routeMeta) expect(`${m.title}${m.description}${m.h1 ?? ""}`).not.toMatch(/[\u2013\u2014]/);
  });

  test("target keywords sit in the page titles", () => {
    const by = (r: string) => routeMeta.find((m) => m.route === r)!;
    expect(by("/child-maintenance-calculator").title.toLowerCase()).toContain("child maintenance calculator");
    expect(by("/child-maintenance-calculator").title.toLowerCase()).toContain("how much");
    expect(by("/").title.toLowerCase()).toContain("child maintenance app");
    expect(by("/").description.toLowerCase()).toContain("co-parent expense tracker");
    expect(by("/").title).toContain("Collabor8");
  });

  test("pages read their head tags from the route metadata, so the two cannot drift", () => {
    for (const f of ["src/pages/Landing.tsx", "src/pages/ChildMaintenanceCalculator.tsx"]) expect(read(f)).toContain("metaFor(");
    for (const f of ["IsMyChildMaintenanceFair", "FinancesAfterSeparation", "WhatDoesChildMaintenanceCover", "HowLongDoYouPayChildMaintenance"]) {
      expect(read(`src/pages/resources/${f}.tsx`)).toContain("metaFor(");
    }
  });

  test("the prerendered no-JavaScript heading is per route", () => {
    const tpl = "<html><head><title>x</title></head><body><noscript><h1>Home</h1></noscript></body></html>";
    const calc = routeMeta.find((m) => m.route === "/child-maintenance-calculator")!;
    expect(replaceRouteHead(tpl, calc)).toContain(`<h1>${calc.h1}</h1>`);
    const guide = routeMeta.find((m) => m.route === "/resources/child-maintenance-guide")!;
    expect(replaceRouteHead(tpl, guide)).toContain("<h1>Child Maintenance Guide UK</h1>");
  });
});

describe("interlinks", () => {
  test("every resource article links to the calculator and only to real routes", () => {
    const routes = new Set([...routeMeta.map((m) => m.route)]);
    for (const [route, links] of Object.entries(relatedGuides)) {
      expect(routes.has(route)).toBe(true);
      expect(links.some((l) => l.to === "/child-maintenance-calculator")).toBe(true);
      for (const l of links) {
        expect(routes.has(l.to)).toBe(true);
        expect(l.to).not.toBe(route);
        expect(l.anchor).not.toMatch(/[\u2013\u2014]|click here/i);
      }
    }
  });
});

describe("web worker trailing slash", () => {
  const env = { ASSETS: { fetch: async () => new Response("asset") } };
  const run = (url: string, method = "GET") => (worker as any).fetch(new Request(url, { method }), env, { waitUntil() {} });

  test("301s /page/ to /page and keeps the query", async () => {
    const res: Response = await run("https://collaborate8.com/resources/what-does-child-maintenance-cover/?a=1");
    expect(res.status).toBe(301);
    expect(res.headers.get("location")).toBe("https://collaborate8.com/resources/what-does-child-maintenance-cover?a=1");
  });

  test("leaves / and slash-less paths alone", async () => {
    expect((await run("https://collaborate8.com/")).status).toBe(200);
    expect((await run("https://collaborate8.com/child-maintenance-calculator")).status).toBe(200);
  });
});
