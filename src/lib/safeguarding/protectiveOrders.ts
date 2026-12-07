import { supabase } from "@/integrations/supabase/client";

export const ORDER_TYPES = [
  { key: "non_molestation", label: "Non-molestation order" },
  { key: "prohibited_steps", label: "Prohibited steps order" },
  { key: "occupation", label: "Occupation order" },
  { key: "dapo", label: "Domestic abuse protection order (DAPO)" },
  { key: "undertaking", label: "Undertaking" },
  { key: "other", label: "Other order" },
  { key: "not_sure", label: "Not sure" },
] as const;

export type OrderType = (typeof ORDER_TYPES)[number]["key"];

export const CONTACT_PREFERENCES = [
  { key: "not_set", label: "No change for now" },
  { key: "contact_only_in_app", label: "Contact only through Collabor8" },
  { key: "pause_all", label: "I would like shared tools paused (the safeguarding lead decides)" },
] as const;

export type ContactPreference = (typeof CONTACT_PREFERENCES)[number]["key"];

export interface ProtectiveOrderRecord {
  orderTypes: OrderType[];
  contactPreference: ContactPreference;
  expiresOn: string | null;
}

export type ProtectiveOrderResult =
  | { status: "saved"; record: ProtectiveOrderRecord }
  | { status: "loaded"; record: ProtectiveOrderRecord | null }
  | { status: "not_available" }
  | { status: "error" };

const ORDER_KEYS = new Set<string>(ORDER_TYPES.map((o) => o.key));
const PREF_KEYS = new Set<string>(CONTACT_PREFERENCES.map((o) => o.key));

export function normaliseOrderTypes(values: unknown): OrderType[] {
  if (!Array.isArray(values)) return [];
  const out: OrderType[] = [];
  for (const v of values) {
    if (typeof v === "string" && ORDER_KEYS.has(v) && !out.includes(v as OrderType)) out.push(v as OrderType);
  }
  return out;
}

export function normaliseContactPreference(value: unknown): ContactPreference {
  return typeof value === "string" && PREF_KEYS.has(value) ? (value as ContactPreference) : "not_set";
}

function parseRecord(value: unknown): ProtectiveOrderRecord | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  if (row.recorded !== true) return null;
  return {
    orderTypes: normaliseOrderTypes(row.order_types),
    contactPreference: normaliseContactPreference(row.contact_preference),
    expiresOn: typeof row.expires_on === "string" ? row.expires_on : null,
  };
}

/** True when the database does not have the protective order functions yet (migration not applied). */
export function isMissingFunction(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  if (error.code === "PGRST202" || error.code === "42883") return true;
  return /could not find the function|does not exist/i.test(error.message ?? "");
}

type Rpc = (fn: string, args?: Record<string, unknown>) => Promise<{ data: unknown; error: { code?: string; message?: string } | null }>;
const rpc = (supabase as unknown as { rpc: Rpc }).rpc.bind(supabase);

export async function loadProtectiveOrder(): Promise<ProtectiveOrderResult> {
  const { data, error } = await rpc("sg_get_protective_order");
  if (error) return isMissingFunction(error) ? { status: "not_available" } : { status: "error" };
  return { status: "loaded", record: parseRecord(data) };
}

export async function saveProtectiveOrder(input: ProtectiveOrderRecord): Promise<ProtectiveOrderResult> {
  const { data, error } = await rpc("sg_save_protective_order", {
    p_order_types: input.orderTypes,
    p_contact_preference: input.contactPreference,
    p_expires_on: input.expiresOn || null,
  });
  if (error) return isMissingFunction(error) ? { status: "not_available" } : { status: "error" };
  const record = parseRecord(data);
  return record ? { status: "saved", record } : { status: "error" };
}
