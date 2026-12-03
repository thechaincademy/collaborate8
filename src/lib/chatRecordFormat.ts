import { DELETED_USER_NAME } from "./profileDisplay";

interface Msg {
  id?: string;
  sender_id: string | null;
  body: string;
  created_at: string;
  attachment_name?: string | null;
  original_body?: string | null;
}
interface Agreement {
  description: string;
  amount: number;
  status: string;
  created_at: string;
}

const london = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/London",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** "3 Dec 2026, 21:40 (UK time)" so a reader knows which time zone the record uses. */
export function ukStamp(value: string | Date): string {
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return typeof value === "string" ? value : "";
  return `${london.format(d)} (UK time)`;
}

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** The exact text lines that go into the record, used for the integrity stamp. */
export function chatRecordLines(opts: { myId: string; myName: string; coparentName: string; messages: Msg[]; agreements: Agreement[] }): string[] {
  const lines: string[] = [];
  for (const m of opts.messages) {
    const who = m.sender_id === null ? DELETED_USER_NAME : m.sender_id === opts.myId ? opts.myName : opts.coparentName.trim() || DELETED_USER_NAME;
    lines.push(`${ukStamp(m.created_at)} | ${who}${m.id ? ` | Message ${m.id}` : ""}`);
    const original = m.sender_id === opts.myId ? m.original_body : null;
    if (original && original !== m.body) {
      lines.push("Sent wording:", m.body, "Original wording (before the calm check, private to the sender):", original);
    } else {
      lines.push(m.body);
    }
    if (m.attachment_name) lines.push(`[Attachment: ${m.attachment_name}]`);
  }
  for (const a of opts.agreements) {
    lines.push(`${ukStamp(a.created_at)} | ${a.description} | GBP ${Number(a.amount).toFixed(2)} | ${a.status === "rejected" ? "Declined" : "Agreed"}`);
  }
  return lines;
}

