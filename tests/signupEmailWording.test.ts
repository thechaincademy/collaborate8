import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";

const src = readFileSync("supabase/functions/_shared/email-templates/signup.tsx", "utf8");

describe("sign-up confirmation email wording", () => {
  it("reads 'Thanks for signing up for Collabor8!' with no link or raw address", () => {
    expect(src).toContain("Thanks for signing up for <strong>{siteName}</strong>!");
    // The site name must not be wrapped in a link to site_url: in plain text that printed the Supabase address.
    expect(src).not.toMatch(/<Link href=\{siteUrl\}/);
  });

  it("has no em dash", () => {
    expect(src).not.toContain("\u2014");
  });
});
