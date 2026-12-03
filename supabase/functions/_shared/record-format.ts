/**
 * Formatting for the dated record PDF (NCDV review, 3 December 2026).
 * Plain TypeScript so the same rules can be unit tested with bun.
 */

export const RECORD_LINE_WIDTH = 92;

export interface RecordMessage {
  id: string;
  created_at: string;
  sender_id: string | null;
  body: string | null;
  attachment_name?: string | null;
}

export interface TonePrivate {
  message_id: string;
  sender_id: string;
  original_body: string | null;
  used_suggestion: boolean | null;
}

export interface Names {
  me: string;
  coparent: string;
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

/** "3 Dec 2026, 21:40 (UK time)". Falls back to the raw value if it is not a date. */
export function formatLondon(value: string | null | undefined): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return `${london.format(d)} (UK time)`;
}

/** Wrap text at word boundaries. Never drops characters. Keeps explicit line breaks. */
export function wrapText(text: string, width = RECORD_LINE_WIDTH): string[] {
  const out: string[] = [];
  for (const paragraph of text.replace(/\r\n?/g, "\n").split("\n")) {
    if (paragraph.length <= width) {
      out.push(paragraph);
      continue;
    }
    let line = "";
    for (const word of paragraph.split(/(\s+)/)) {
      if (word === "") continue;
      if ((line + word).length <= width) {
        line += word;
        continue;
      }
      if (line.trim() !== "") out.push(line.replace(/\s+$/, ""));
      line = "";
      let rest = word.replace(/^\s+/, "");
      while (rest.length > width) {
        out.push(rest.slice(0, width));
        rest = rest.slice(width);
      }
      line = rest;
    }
    if (line !== "" || paragraph === "") out.push(line.replace(/\s+$/, ""));
  }
  return out;
}

export function authorName(senderId: string | null, viewerId: string, names: Names): string {
  if (senderId === null) return "Deleted user";
  return senderId === viewerId ? names.me : names.coparent;
}

/**
 * Message block. If the sender used a calm check suggestion, the sender's own copy shows
 * the original wording too. The original is private to the sender, so it is only added
 * when the downloader is the sender.
 */
export function messageLines(
  row: RecordMessage,
  viewerId: string,
  names: Names,
  tone: TonePrivate | undefined,
): string[] {
  const who = authorName(row.sender_id, viewerId, names);
  const header = `${formatLondon(row.created_at)} | ${who} | Message ${row.id}`;
  const lines = [header];
  const sent = row.body ?? "";
  const original = tone && tone.sender_id === viewerId && row.sender_id === viewerId ? tone.original_body : null;
  const changed = !!original && original.trim() !== "" && original !== sent;
  if (changed) {
    lines.push("  Sent wording:");
    for (const l of wrapText(sent)) lines.push(`    ${l}`);
    lines.push("  Original wording (before the calm check, private to the sender):");
    for (const l of wrapText(original as string)) lines.push(`    ${l}`);
  } else {
    for (const l of wrapText(sent)) lines.push(`  ${l}`);
  }
  if (row.attachment_name) lines.push(`  [Attachment: ${row.attachment_name}]`);
  return lines;
}

/** Read every row in pages, so records longer than the API row cap are complete. */
export async function fetchAllPages<T>(
  page: (from: number, to: number) => Promise<{ data: T[] | null; error: unknown }>,
  pageSize = 1000,
  hardCap = 200_000,
): Promise<T[]> {
  const all: T[] = [];
  for (let from = 0; from < hardCap; from += pageSize) {
    const { data, error } = await page(from, from + pageSize - 1);
    if (error) throw error;
    const rows = data ?? [];
    all.push(...rows);
    if (rows.length < pageSize) break;
  }
  return all;
}
