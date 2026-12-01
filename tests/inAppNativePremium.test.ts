import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const globals = globalThis as Record<string, unknown>;
const posted: string[] = [];
const setEnv = (ua: string, channel = true) => {
  globals.window = {
    location: { href: "https://collaborate8.com/dashboard?tab=chat", search: "?tab=chat" },
    ...(channel ? { C8Premium: { postMessage: (m: string) => void posted.push(m) } } : {}),
  };
  globals.navigator = { userAgent: ua };
  globals.document = {
    documentElement: { classList: { contains: () => false } },
    body: { classList: { contains: () => false } },
  };
  globals.sessionStorage = { getItem: () => null, setItem: () => undefined };
};

setEnv("Mozilla/5.0");
const { canOpenNativePremium, openNativePremium, OPEN_SUBSCRIPTION_MESSAGE } = await import("../src/lib/inApp");

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");

describe("native Premium in the app (app build 36+)", () => {
  it("is off on the website", () => {
    setEnv("Mozilla/5.0");
    expect(canOpenNativePremium()).toBe(false);
    expect(openNativePremium()).toBe(false);
  });

  it("is off in older app builds (no C8IAP marker): they keep the neutral line", () => {
    setEnv("Mozilla/5.0 Collabor8App");
    expect(canOpenNativePremium()).toBe(false);
  });

  it("is off without the app channel", () => {
    setEnv("Mozilla/5.0 Collabor8App C8IAP/1", false);
    expect(canOpenNativePremium()).toBe(false);
  });

  it("posts open-subscription to the app", () => {
    posted.length = 0;
    setEnv("Mozilla/5.0 Collabor8App C8IAP/1");
    expect(canOpenNativePremium()).toBe(true);
    expect(openNativePremium()).toBe(true);
    expect(posted).toEqual([OPEN_SUBSCRIPTION_MESSAGE]);
    expect(OPEN_SUBSCRIPTION_MESSAGE).toBe("open-subscription");
  });

  it("app mode never shows Premium prices or website checkout; locked spots use InAppPremiumAction", () => {
    const action = read("src/components/InAppPremium.tsx");
    expect(action).toContain("See Premium plans");
    expect(action).not.toMatch(/£|create-checkout|stripe/i);
    const promo = read("src/components/dashboard/ConversationToolPromo.tsx");
    expect(promo).toContain("<InAppPremiumAction onOpened={() => onOpenChange(false)} />");
    expect(read("src/pages/Premium.tsx")).toContain("{inApp && <InAppPremiumAction />}");
    expect(read("src/pages/Settings.tsx")).toContain("inApp && canOpenNativePremium()");
  });
});
