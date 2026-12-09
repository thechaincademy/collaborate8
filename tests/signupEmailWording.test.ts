import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";

const dir = "supabase/functions/_shared/email-templates/";
const read = (f: string) => readFileSync(dir + f, "utf8");

describe("auth email wording", () => {
  it("sign-up confirmation reads 'Thanks for signing up for Collabor8!' with no link to site_url", () => {
    const src = read("signup.tsx");
    expect(src).toContain("Thanks for signing up for <strong>{siteName}</strong>!");
    expect(src).not.toMatch(/<Link href=\{siteUrl\}/);
  });

  it("sign-up confirmation shows the recipient address once, not as a mailto link", () => {
    const src = read("signup.tsx");
    expect(src).toContain("Please confirm your email address ({recipient}) by clicking the button below:");
    expect(src).not.toContain("mailto:${recipient}");
  });

  it("invite names Collabor8 without a link to site_url", () => {
    const src = read("invite.tsx");
    expect(src).toContain("You've been invited to join <strong>{siteName}</strong>");
    expect(src).not.toMatch(/<Link href=\{siteUrl\}/);
  });

  it("magic-link template never links to site_url", () => {
    expect(read("magic-link.tsx")).not.toMatch(/siteUrl/);
  });

  it("has no em dash in these templates", () => {
    for (const f of ["signup.tsx", "invite.tsx", "security-notice.tsx", "magic-link.tsx"]) {
      expect(read(f), f).not.toContain("\u2014");
    }
  });
  it("security notice links Collabor8 to the live reset page, never site_url", () => {
    const src = read("security-notice.tsx");
    expect(src).toContain("const RESET_URL = 'https://collaborate8.com/forgot-password'");
    expect(src).toMatch(/<Link href=\{RESET_URL\} style=\{link\}>\s*\{siteName\}/);
    expect(src).not.toMatch(/\$\{siteUrl\}/);
  });

  it("email-change shows the old and new addresses once, not as mailto links", () => {
    const src = read("email-change.tsx");
    expect(src).not.toContain("mailto:");
    expect(src).toContain("{oldEmail}");
    expect(src).toContain("{newEmail}");
  });
});
