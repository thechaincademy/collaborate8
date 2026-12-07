import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import {
  getHelpCopy,
  LEGAL_AID_CHECKER_URL,
  NCDV_EMAIL,
  NCDV_PHONE,
  NCDV_TEXT_NUMBER,
  quickExitCopy,
} from "../src/content/getHelp";
import {
  fetchAllPages,
  formatLondon,
  messageLines,
  wrapText,
} from "../supabase/functions/_shared/record-format";
import { neutralNotificationContent } from "../supabase/functions/_shared/neutral-notification";
import { chatRecordLines, ukStamp } from "../src/lib/chatRecordFormat";
import {
  isMissingFunction,
  normaliseContactPreference,
  normaliseOrderTypes,
} from "../src/lib/safeguarding/protectiveOrders";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

describe("get help signposting", () => {
  it("uses the NCDV contact routes and the legal aid checker", () => {
    expect(NCDV_PHONE).toBe("0800 970 2070");
    expect(NCDV_TEXT_NUMBER).toBe("60777");
    expect(NCDV_EMAIL).toBe("office@ncdv.org.uk");
    expect(getHelpCopy.ncdvText).toBe('Text "NCDV" to 60777 and they will call you back');
    expect(LEGAL_AID_CHECKER_URL).toBe("https://www.gov.uk/check-legal-aid");
    expect(getHelpCopy.emergencyLabel).toContain("999");
  });

  it("follows Collabor8 copy rules", () => {
    const strings = [...Object.values(getHelpCopy), ...Object.values(quickExitCopy)];
    for (const s of strings) {
      expect(s).not.toMatch(/\u2014/);
      expect(s.toLowerCase()).not.toContain("pol" + "ice");
      expect(s.toLowerCase()).not.toContain("vict" + "im");
    }
  });

  it("is reachable without the safeguarding switch", () => {
    const app = read("src/App.tsx");
    expect(app).toContain('<Route path="/get-help" element={<GetHelp />} />');
    expect(read("src/pages/GetHelp.tsx")).not.toContain("useSafeguarding");
    expect(read("src/pages/Settings.tsx")).toContain('to: "/get-help"');
    expect(read("src/components/dashboard/ResourcesTab.tsx")).toContain('link: "/get-help"');
    expect(read("src/pages/FAQ.tsx")).toContain("<GetHelpPanel />");
  });

  it("shows on Raise a concern before and after sending", () => {
    const form = read("src/components/safeguarding/ReportConcernForm.tsx");
    expect(form.match(/<GetHelpPanel/g)?.length).toBe(2);
  });

  it("shows near the court-order question", () => {
    const check = read("src/components/safeguarding/SuitabilityCheck.tsx");
    expect(check).toContain('question.key === "q3"');
    expect(check).toContain("<GetHelpPanel lead={getHelpCopy.nearOrderQuestion}");
  });
});

describe("private notifications", () => {
  it("uses neutral text", () => {
    expect(neutralNotificationContent()).toEqual({ title: "Collabor8", body: "You have a new update in Collabor8" });
  });

  it("replaces push, FCM and email content in the sender function", () => {
    const fn = read("supabase/functions/send-notification-email/index.ts");
    expect(fn).not.toContain("title: n.title, body: n.message");
    expect(fn).not.toContain("message: n.message");
    expect(fn.match(/neutralNotificationContent\(\)/g)?.length).toBeGreaterThanOrEqual(3);
  });
});

describe("dated record formatting", () => {
  it("wraps long lines without losing characters", () => {
    const text = "word ".repeat(80).trim() + " " + "x".repeat(250);
    const lines = wrapText(text, 92);
    expect(lines.every((l) => l.length <= 92)).toBe(true);
    expect(lines.join("").replace(/\s+/g, "")).toBe(text.replace(/\s+/g, ""));
  });

  it("keeps explicit line breaks", () => {
    expect(wrapText("one\ntwo")).toEqual(["one", "two"]);
  });

  it("formats times in UK time", () => {
    expect(formatLondon("2026-07-01T12:00:00Z")).toBe("1 Jul 2026, 13:00 (UK time)");
    expect(formatLondon("2026-12-01T12:00:00Z")).toBe("1 Dec 2026, 12:00 (UK time)");
    expect(ukStamp("2026-12-01T12:00:00Z")).toBe("1 Dec 2026, 12:00 (UK time)");
  });

  const names = { me: "Alex Smith", coparent: "Sam Jones" };

  it("shows the sender's original wording next to a calm check rewrite", () => {
    const lines = messageLines(
      { id: "m1", created_at: "2026-12-01T12:00:00Z", sender_id: "me", body: "Can we sort the school trip?" },
      "me",
      names,
      { message_id: "m1", sender_id: "me", original_body: "You never pay for the school trip", used_suggestion: true },
    );
    const text = lines.join("\n");
    expect(text).toContain("Alex Smith");
    expect(text).toContain("Sent wording:");
    expect(text).toContain("Original wording");
    expect(text).toContain("You never pay for the school trip");
  });

  it("never prints the other parent's private original", () => {
    const lines = messageLines(
      { id: "m2", created_at: "2026-12-01T12:00:00Z", sender_id: "them", body: "Sent version" },
      "me",
      names,
      { message_id: "m2", sender_id: "them", original_body: "Private draft", used_suggestion: true },
    );
    expect(lines.join("\n")).not.toContain("Private draft");
    expect(lines.join("\n")).toContain("Sam Jones");
  });

  it("reads every page beyond the API row cap", async () => {
    const rows = Array.from({ length: 2500 }, (_, i) => i);
    const calls: number[] = [];
    const all = await fetchAllPages<number>(async (from, to) => {
      calls.push(from);
      return { data: rows.slice(from, to + 1), error: null };
    }, 1000);
    expect(all.length).toBe(2500);
    expect(calls).toEqual([0, 1000, 2000]);
  });

  it("does not cut record lines at 110 characters and pages through rows", () => {
    const fn = read("supabase/functions/record-pdf/index.ts");
    expect(fn).not.toContain("slice(0, 110)");
    expect(fn).not.toContain(".limit(2000)");
    expect(fn).toContain("Integrity SHA-256");
  });

  it("adds an integrity stamp to the chat PDF", () => {
    const pdf = read("src/lib/chatPdf.ts");
    expect(pdf).toContain("Integrity SHA-256");
    const lines = chatRecordLines({
      myId: "me",
      myName: "Alex",
      coparentName: "Sam",
      messages: [{ id: "m1", sender_id: "me", body: "Sent", created_at: "2026-12-01T12:00:00Z", original_body: "Original" }],
      agreements: [],
    });
    expect(lines.join("\n")).toContain("Original");
  });
});

describe("protective orders", () => {
  it("keeps only known order types and preferences", () => {
    expect(normaliseOrderTypes(["dapo", "nope", "dapo", "occupation"])).toEqual(["dapo", "occupation"]);
    expect(normaliseContactPreference("contact_only_in_app")).toBe("contact_only_in_app");
    expect(normaliseContactPreference("anything")).toBe("not_set");
  });

  it("detects when the migration is not applied", () => {
    expect(isMissingFunction({ code: "PGRST202" })).toBe(true);
    expect(isMissingFunction({ message: "Could not find the function public.sg_get_protective_order" })).toBe(true);
    expect(isMissingFunction({ code: "42501" })).toBe(false);
  });

  it("ships the migration marked as needing approval and keeps rows private", () => {
    const sql = read("supabase/migrations/20261203220000_ncdv_protective_orders.sql");
    expect(sql).toContain("NEEDS RAFA'S APPROVAL");
    expect(sql).toContain("ENABLE ROW LEVEL SECURITY");
    expect(sql).not.toMatch(/FOR\s+(INSERT|UPDATE|ALL)\s+TO\s+authenticated/i);
  });
});

describe("copy about direct contact and mediation", () => {
  it("no longer says the first step is always a direct conversation", () => {
    expect(read("src/pages/ChildMaintenanceGuide.tsx")).not.toContain("first step is always a direct conversation");
    expect(read("src/pages/FAQ.tsx")).not.toContain("attempt to reach a private financial arrangement before");
  });

  it("says mediation is not suitable where there is abuse or a protective order", () => {
    for (const f of [
      "src/pages/LetsChatTool.tsx",
      "src/pages/resources/ParentalConflictAndChildren.tsx",
      "src/pages/resources/WhatDoesChildMaintenanceCover.tsx",
    ]) {
      expect(read(f)).toContain("Mediation is not suitable where there is abuse or a protective order");
    }
    expect(read("src/pages/LetsChatTool.tsx")).toContain("this tool is not suitable where a court order limits contact");
  });

  it("gives Send my original the same button style as Send this", () => {
    const chat = read("src/components/dashboard/ChatTab.tsx");
    const original = chat.indexOf("Send my original");
    const block = chat.slice(original - 600, original);
    expect(block).toContain('variant="outline"');
    expect(block).not.toContain('variant="ghost"');
  });
});
