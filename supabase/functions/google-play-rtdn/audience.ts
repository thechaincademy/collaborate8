// Expected audience of the Pub/Sub push token. The London project is the
// default; the old project must never be accepted.
export const DEFAULT_AUD = "https://byrwtxdalhsmvktuzoya.supabase.co/functions/v1/google-play-rtdn";

export function rtdnAudience(configured: string | null | undefined): string {
  const v = (configured ?? "").trim();
  return v || DEFAULT_AUD;
}
