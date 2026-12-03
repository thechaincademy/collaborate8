import { supabase } from "@/integrations/supabase/client";

export interface RecordChatMessage {
  id: string;
  sender_id: string | null;
  recipient_id: string | null;
  body: string;
  created_at: string;
  attachment_name?: string | null;
  original_body?: string | null;
}

const PAGE = 1000;

/**
 * Every message between the two parents, for the downloadable chat record.
 * The chat screen only keeps the latest 200 in memory, so the record reads them all in pages.
 * Reads the caller-scoped view first (it returns the sender's own original wording) and
 * falls back to the messages table if that view is not available.
 * Returns null if the read fails, so the caller can fall back to the messages on screen.
 */
export async function fetchAllChatMessagesForRecord(me: string, coparentId: string): Promise<RecordChatMessage[] | null> {
  const pairFilter = `and(sender_id.eq.${me},recipient_id.eq.${coparentId}),and(sender_id.eq.${coparentId},recipient_id.eq.${me})`;
  for (const table of ["messages_caller", "messages"] as const) {
    const all: RecordChatMessage[] = [];
    let failed = false;
    for (let from = 0; from < 200_000; from += PAGE) {
      const { data, error } = await supabase
        .from(table as "messages")
        .select("*")
        .or(pairFilter)
        .order("created_at", { ascending: true })
        .order("id", { ascending: true })
        .range(from, from + PAGE - 1);
      if (error) {
        failed = true;
        break;
      }
      const rows = (data ?? []) as unknown as RecordChatMessage[];
      all.push(...rows);
      if (rows.length < PAGE) break;
    }
    if (!failed) {
      // Never show the other parent's private original wording, even if a legacy read returns it.
      return all.map((row) => (row.sender_id === me ? row : { ...row, original_body: null }));
    }
  }
  return null;
}
