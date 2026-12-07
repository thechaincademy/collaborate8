import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import routeMeta from "../src/seo/routeMeta";
import worker from "../cloudflare/web-worker.js";
import { EXACT_ROUTES, isKnownPath, NOT_FOUND_HTML, isStaticAsset } from "../cloudflare/knownRoutes.js";

const app = readFileSync("src/App.tsx", "utf8");
const sitemap = readFileSync("public/sitemap.xml", "utf8");

const routerPaths = () => {
  const paths = new Set<string>();
  for (const m of app.matchAll(/path=["']([^"'*]+)["']/g)) paths.add(m[1]);
  const tabs = app.match(/\["maintenance", "expenses", "chat", "benefits", "documents"\]/);
  expect(tabs).toBeTruthy();
  for (const t of ["maintenance", "expenses", "chat", "benefits", "documents"]) paths.add(`/${t}`);
  return paths;
};

const env = { ASSETS: { fetch: async (request: Request) => new Response("asset", { status: 200, headers: { "content-type": "text/html" } }) } };
const run = (url: string, method = "GET") => (worker as any).fetch(new Request(url, { method }), env, { waitUntil() {} });

describe("known route list", () => {
  test("covers every exact path in App.tsx, except the catch-all and parameterised routes", () => {
    // DEV-only /internal/safeguarding-preview is not on the production Worker list.
    const skipped = new Set(["/dashboard/:tab", "/statement/:type", "/internal/solana-audit/:arrangementId", "/internal/safeguarding-preview"]);
    for (const path of routerPaths()) {
      if (skipped.has(path) || path.includes(":")) continue;
      expect(EXACT_ROUTES, `missing ${path} from known routes`).toContain(path);
    }
  });

  test("covers every routeMeta path and every sitemap URL", () => {
    for (const m of routeMeta) expect(isKnownPath(m.route)).toBe(true);
    for (const loc of [...sitemap.matchAll(/<loc>https:\/\/collaborate8.com([^<]*)<\/loc>/g)].map((m) => m[1] || "/")) {
      expect(isKnownPath(loc)).toBe(true);
    }
  });

  test("parameterised app routes stay known, with only one extra segment", () => {
    expect(isKnownPath("/dashboard/home")).toBe(true);
    expect(isKnownPath("/dashboard/home/extra")).toBe(false);
    expect(isKnownPath("/statement/maintenance")).toBe(true);
    expect(isKnownPath("/internal/solana-audit/abc-123")).toBe(true);
  });
});

describe("worker 404 for unknown paths", () => {
  test("returns HTTP 404, noindex, no home canonical, and the useful links", async () => {
    const res: Response = await run("https://collaborate8.com/index.php");
    expect(res.status).toBe(404);
    expect(res.headers.get("x-robots-tag")).toBe("noindex, nofollow");
    const body = await res.text();
    expect(body).toContain("<h1");
    expect(body).toContain("Page not found");
    expect(body).toContain("Collabor8");
    expect(body).toContain('content="noindex, nofollow"');
    expect(body).not.toMatch(/rel=["']canonical["']/i);
    expect(body).not.toContain("collaborate8.com/");
    expect(body).toContain('href="/"');
    expect(body).toContain('href="/child-maintenance-calculator"');
    expect(body).toContain('href="/resources"');
    expect(body).not.toMatch(/[\u2013\u2014]/);
    expect(body).toBe(NOT_FOUND_HTML);
  });

  test("HEAD on an unknown path is 404 with no body", async () => {
    const res: Response = await run("https://collaborate8.com/missing-page", "HEAD");
    expect(res.status).toBe(404);
    expect(await res.text()).toBe("");
  });

  test("trailing-slash unknown paths still 301, then the slashless URL 404s", async () => {
    const res: Response = await run("https://collaborate8.com/missing-page/");
    expect(res.status).toBe(301);
    expect(res.headers.get("location")).toBe("https://collaborate8.com/missing-page");
  });

  test("known routes, deep links with query strings, and static files stay 200", async () => {
    const urls = [
      "https://collaborate8.com/",
      "https://collaborate8.com/login",
      "https://collaborate8.com/signup",
      "https://collaborate8.com/signup/invited?invite=abc",
      "https://collaborate8.com/reset-password?token_hash=x",
      "https://collaborate8.com/auth/confirm?token_hash=x&type=invite",
      "https://collaborate8.com/forgot-password",
      "https://collaborate8.com/dashboard",
      "https://collaborate8.com/dashboard/home",
      "https://collaborate8.com/families-change",
      "https://collaborate8.com/resources",
      "https://collaborate8.com/child-maintenance-calculator",
      "https://collaborate8.com/sitemap.xml",
      "https://collaborate8.com/robots.txt",
      "https://collaborate8.com/assets/app.js",
    ];
    for (const url of urls) {
      expect((await run(url)).status, url).toBe(200);
    }
  });

  test("trailing-slash 301s on a known page still keep the query", async () => {
    const res: Response = await run("https://collaborate8.com/families-change/?ref=nav");
    expect(res.status).toBe(301);
    expect(res.headers.get("location")).toBe("https://collaborate8.com/families-change?ref=nav");
  });

  test("file-like paths are treated as static assets", () => {
    expect(isStaticAsset("/sitemap.xml")).toBe(true);
    expect(isStaticAsset("/robots.txt")).toBe(true);
    expect(isStaticAsset("/favicon.png")).toBe(true);
    expect(isStaticAsset("/assets/index.js")).toBe(true);
    expect(isStaticAsset("/login")).toBe(false);
    expect(isStaticAsset("/index.php")).toBe(false);
  });
});

describe("client NotFound page", () => {
  test("matches the server copy: noindex, no home canonical, and the three links", () => {
    const page = readFileSync("src/pages/NotFound.tsx", "utf8");
    expect(page).toContain("Page not found");
    expect(page).toContain("noindex, nofollow");
    expect(page).not.toMatch(/canonical/i);
    expect(page).toContain('to="/"');
    expect(page).toContain('to="/child-maintenance-calculator"');
    expect(page).toContain('to="/resources"');
    expect(page).toContain("Collabor8");
    expect(page).not.toMatch(/[\u2013\u2014]/);
  });
});
