import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");

const cfScript = html
  .split("<!-- Cloudflare Web Analytics:")[1]
  ?.match(/<script>([\s\S]*?)<\/script>/)?.[1];

const setup = (opts: { internal?: boolean; host?: string; inApp?: boolean } = {}) => {
  const scripts: Array<{ src?: string; type?: string; attrs: Record<string, string> }> = [];
  const context: any = {
    navigator: { userAgent: opts.inApp ? "Mozilla/5.0 Collabor8App" : "Mozilla/5.0" },
    location: { search: opts.inApp ? "?app=1" : "" },
    sessionStorage: { getItem: () => null },
    document: {
      createElement: () => {
        const el: any = { attrs: {} };
        el.setAttribute = (k: string, v: string) => {
          el.attrs[k] = v;
        };
        return el;
      },
      documentElement: { classList: { contains: () => false } },
      body: { classList: { contains: () => false } },
      head: {
        appendChild: (s: any) => scripts.push(s),
      },
    },
    c8IsInternal: () => !!opts.internal,
    c8IsLiveHost: () => {
      const h = opts.host ?? "collaborate8.com";
      return h === "collaborate8.com" || h === "www.collaborate8.com";
    },
  };
  context.window = context;
  if (!cfScript) throw new Error("Cloudflare Web Analytics script missing");
  runInNewContext(cfScript, context);
  return { context, scripts };
};

describe("Cloudflare Web Analytics loader", () => {
  it("is in index.html after the auth-token strip, with a 32-character site token", () => {
    expect(cfScript).toBeTruthy();
    const strip = html.indexOf("c8_auth_confirm");
    const loader = html.indexOf("c8LoadCfWebAnalytics");
    expect(strip).toBeGreaterThan(0);
    expect(loader).toBeGreaterThan(strip);
    expect(html).toContain("https://static.cloudflareinsights.com/beacon.min.js");
    const token = html.match(/data-cf-beacon', '\{"token": "([0-9a-fA-F]+)"/)?.[1];
    expect(token).toHaveLength(32);
  });

  it("loads the beacon on the live site", () => {
    const { scripts } = setup({ host: "collaborate8.com" });
    expect(scripts).toHaveLength(1);
    expect(scripts[0].src).toBe("https://static.cloudflareinsights.com/beacon.min.js");
    expect(scripts[0].type).toBe("module");
    const beacon = JSON.parse(scripts[0].attrs["data-cf-beacon"]);
    expect(beacon.token).toHaveLength(32);
    // version tells the beacon this host is proxied, so pageloads go to same-origin /cdn-cgi/rum
    expect(beacon.version).toBe("2024.11.0");
  });

  it("does not load on the test Worker host", () => {
    const { scripts } = setup({ host: "collabor8-uk-test.rafa-f1b.workers.dev" });
    expect(scripts).toHaveLength(0);
  });

  it("does not load on an internal device", () => {
    const { scripts } = setup({ host: "collaborate8.com", internal: true });
    expect(scripts).toHaveLength(0);
  });

  it("does not load inside the phone-app web view", () => {
    const { scripts } = setup({ host: "collaborate8.com", inApp: true });
    expect(scripts).toHaveLength(0);
  });

  it("loads only once if called again", () => {
    const { context, scripts } = setup({ host: "www.collaborate8.com" });
    expect(scripts).toHaveLength(1);
    context.c8LoadCfWebAnalytics();
    expect(scripts).toHaveLength(1);
  });
});

describe("Clarity stays behind analytics consent", () => {
  it("defines c8LoadClarity with the existing project id and only auto-loads after Accept All", () => {
    expect(html).toContain('window.c8LoadClarity = function');
    expect(html).toContain('"yszafltuee"');
    expect(html).toContain("https://www.clarity.ms/tag/");
    const clarityBlock = html.split("<!-- Microsoft Clarity")[1]?.split("<!-- Google Consent Mode")[0] ?? "";
    expect(clarityBlock).toContain('localStorage.getItem("medi8-cookie-consent") === "accepted"');
    expect(clarityBlock.split("window.c8LoadClarity()")).toHaveLength(2);
    expect(clarityBlock.slice(0, clarityBlock.lastIndexOf("window.c8LoadClarity()"))).toContain("=== \"accepted\"");
  });
});

const hotjarScript = html
  .split("<!-- Hotjar Tracking Code")[1]
  ?.match(/<script>([\s\S]*?)<\/script>/)?.[1];

const clarityScript = html
  .split("<!-- Microsoft Clarity")[1]
  ?.match(/<script[^>]*>([\s\S]*?)<\/script>/)?.[1];

const runLoader = (source: string | undefined, host: string, accepted = true) => {
  const scripts: Array<{ src?: string }> = [];
  const storage = new Map<string, string>();
  if (accepted) storage.set("medi8-cookie-consent", "accepted");
  const head = {
    appendChild: (s: any) => scripts.push(s),
    parentNode: { insertBefore: (s: any) => scripts.push(s) },
  };
  const context: any = {
    document: {
      createElement: () => {
        const el: any = {};
        el.setAttribute = () => {};
        return el;
      },
      getElementsByTagName: (name: string) => (name === "head" ? [head] : [head]),
      head,
    },
    localStorage: { getItem: (k: string) => storage.get(k) ?? null },
    c8IsInternal: () => false,
    c8IsLiveHost: () => host === "collaborate8.com" || host === "www.collaborate8.com",
    location: { hostname: host },
  };
  context.window = context;
  if (!source) throw new Error("loader script missing");
  runInNewContext(source, context);
  return { context, scripts };
};

describe("Clarity and Hotjar stay off the test Worker", () => {
  it("do not load on collabor8-uk-test even after Accept All", () => {
    const host = "collabor8-uk-test.rafa-f1b.workers.dev";
    expect(runLoader(clarityScript, host).scripts).toHaveLength(0);
    const hotjar = runLoader(hotjarScript, host);
    hotjar.context.c8LoadHotjar();
    expect(hotjar.scripts).toHaveLength(0);
  });

  it("still load on the live site after Accept All", () => {
    expect(runLoader(clarityScript, "collaborate8.com").scripts.length).toBeGreaterThan(0);
    const hotjar = runLoader(hotjarScript, "collaborate8.com");
    hotjar.context.c8LoadHotjar();
    expect(hotjar.scripts.length).toBeGreaterThan(0);
  });
});
