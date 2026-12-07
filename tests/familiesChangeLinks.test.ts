import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");

const CANONICAL = "https://collaborate8.com/families-change/";
const PATH = "/families-change/";

describe("Families Change pledge links and sitemap", () => {
  it("lists the trailing-slash URL in the static sitemap", () => {
    const sitemap = read("public/sitemap.xml");
    expect(sitemap).toContain(`<loc>${CANONICAL}</loc>`);
    expect(sitemap).not.toContain("<loc>https://collaborate8.com/families-change</loc>");
  });

  it("links from the website footer, hidden inside the app shell", () => {
    const footer = read("src/components/FooterResources.tsx");
    expect(footer).toContain('to="/families-change/"');
    expect(footer).toContain("Families Change pledge");
    expect(footer).toContain("WebsiteOnly");
    expect(footer).toMatch(/<WebsiteOnly>[\s\S]*families-change\/[\s\S]*<\/WebsiteOnly>/);

    const landing = read("src/pages/Landing.tsx");
    expect(landing).toContain('to="/families-change/"');
    expect(landing).toContain("Families Change pledge");
    expect(landing).toMatch(/<WebsiteOnly>[\s\S]*families-change\/[\s\S]*<\/WebsiteOnly>/);
  });

  it("links from the Resources page and the signed-in Resources tab, website only", () => {
    const resources = read("src/pages/ResourcesIndex.tsx");
    expect(resources).toContain('to="/families-change/"');
    expect(resources).toContain("Families Change pledge");
    expect(resources).toMatch(/<WebsiteOnly>[\s\S]*families-change\/[\s\S]*<\/WebsiteOnly>/);

    const tab = read("src/components/dashboard/ResourcesTab.tsx");
    expect(tab).toContain('navigate("/families-change/")');
    expect(tab).toContain("Families Change pledge");
    expect(tab).toMatch(/!inApp && \(/);
  });

  it("uses the trailing-slash canonical and is not noindexed", () => {
    const page = read("src/pages/FamiliesChange.tsx");
    expect(page).toContain(`href="${CANONICAL}"`);
    expect(page).toContain(`content="${CANONICAL}"`);
    expect(page).not.toMatch(/noindex/i);
    expect(page).not.toContain('href="https://collaborate8.com/families-change"');
    expect(page).not.toContain('content="https://collaborate8.com/families-change"');

    const meta = read("src/seo/routeMeta.ts");
    expect(meta).toContain(`"canonical": "${CANONICAL}"`);
    expect(meta).toContain(`"ogUrl": "${CANONICAL}"`);
    expect(meta).toContain(`"route": "/families-change"`);
  });

  it("includes a noscript link that goes straight to the trailing-slash URL", () => {
    const html = read("index.html");
    expect(html).toContain(`<a href="${PATH}">Families Change pledge</a>`);
  });
});
