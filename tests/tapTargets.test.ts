import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";

const header = readFileSync("src/components/dashboard/DashboardHeader.tsx", "utf8");
const chat = readFileSync("src/components/dashboard/ChatTab.tsx", "utf8");

const buttonTag = (label: string) => {
  const i = header.indexOf(`aria-label="${label}"`);
  return header.slice(header.lastIndexOf("<button", i), header.indexOf(">", i) + 1);
};

describe("tracker #142: 48px tap targets on the website dashboard", () => {
  for (const label of ["Open user menu", "Open notifications"]) {
    it(`"${label}" is a 48x48 button around the 40px circle`, () => {
      const tag = buttonTag(label);
      expect(tag).toContain("h-12 w-12");
      expect(tag).toContain("-m-1");
      expect(tag).not.toContain("h-10 w-10");
    });
  }

  it("the drawn circles stay 40px", () => {
    const circles = header.match(/<span aria-hidden="true" className="(?:relative )?flex h-10 w-10 items-center justify-center rounded-full border/g) ?? [];
    expect(circles.length).toBe(2);
  });

  it("the Chat/Documents switch uses the default 48px button height", () => {
    const start = chat.indexOf('aria-label="Financial Chat sections"');
    const block = chat.slice(start, chat.indexOf("</div>", start));
    expect(block.match(/<Button\b/g)?.length).toBe(2);
    expect(block).not.toMatch(/size="(sm|icon)"/);
    expect(block).not.toMatch(/\bh-(8|9|10)\b/);
  });
});
