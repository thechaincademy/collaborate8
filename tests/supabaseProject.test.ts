import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { LIVE_SUPABASE_REF, assertLiveSupabase } from "../vite.config";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
const OLD_REF = "eycpkzbjylzzynkfggis";

const anonRef = (env: string): string => {
  const key = env.match(/^VITE_SUPABASE_PUBLISHABLE_KEY="?([^"\n]+)"?/m)?.[1] ?? "";
  return JSON.parse(Buffer.from(key.split(".")[1] ?? "", "base64url").toString() || "{}").ref;
};

describe("web build points at the London Supabase project", () => {
  const env = read(".env");

  it("committed .env uses London for URL, project id and key", () => {
    expect(env).toContain(`VITE_SUPABASE_URL="https://${LIVE_SUPABASE_REF}.supabase.co"`);
    expect(env).toContain(`VITE_SUPABASE_PROJECT_ID="${LIVE_SUPABASE_REF}"`);
    expect(anonRef(env)).toBe(LIVE_SUPABASE_REF);
    expect(env).not.toContain(OLD_REF);
  });

  it("supabase/config.toml is London", () => {
    expect(read("supabase/config.toml")).toMatch(new RegExp(`^project_id = "${LIVE_SUPABASE_REF}"`, "m"));
  });

  it("the production build refuses the old project or a missing URL", () => {
    expect(() => assertLiveSupabase(`https://${OLD_REF}.supabase.co`)).toThrow();
    expect(() => assertLiveSupabase(undefined)).toThrow();
    expect(() => assertLiveSupabase(`https://${LIVE_SUPABASE_REF}.supabase.co`)).not.toThrow();
  });
});
