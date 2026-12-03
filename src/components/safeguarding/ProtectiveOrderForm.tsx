import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  CONTACT_PREFERENCES,
  ORDER_TYPES,
  loadProtectiveOrder,
  saveProtectiveOrder,
  type ContactPreference,
  type OrderType,
} from "@/lib/safeguarding/protectiveOrders";

export const protectiveOrderCopy = {
  title: "Record a court order (private)",
  intro:
    "If there is a court order or undertaking, you can record it here. Only you and the Collabor8 safeguarding lead can see this. Your co-parent is not told and cannot see it.",
  typesLabel: "What kind of order is it?",
  preferenceLabel: "How should contact work?",
  preferenceNote:
    "Recording a preference does not pause anything by itself and does not tell your co-parent. The safeguarding lead decides whether shared tools pause.",
  expiryLabel: "When does it end? (optional)",
  save: "Save privately",
  saved: "Saved privately.",
  notAvailable: "Private order records are not switched on yet. Nothing was saved.",
  failed: "We could not save this. Please try again.",
} as const;

export function ProtectiveOrderForm({ preview = false }: { preview?: boolean }) {
  const [types, setTypes] = useState<OrderType[]>([]);
  const [preference, setPreference] = useState<ContactPreference>("not_set");
  const [expiresOn, setExpiresOn] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (preview) return;
    let cancelled = false;
    loadProtectiveOrder().then((result) => {
      if (cancelled || result.status !== "loaded" || !result.record) return;
      setTypes(result.record.orderTypes);
      setPreference(result.record.contactPreference);
      setExpiresOn(result.record.expiresOn ?? "");
    });
    return () => {
      cancelled = true;
    };
  }, [preview]);

  const toggle = (key: OrderType) =>
    setTypes((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));

  const save = async () => {
    setMessage(null);
    if (preview) {
      setMessage(protectiveOrderCopy.notAvailable);
      return;
    }
    setBusy(true);
    const result = await saveProtectiveOrder({
      orderTypes: types,
      contactPreference: preference,
      expiresOn: expiresOn || null,
    });
    setBusy(false);
    if (result.status === "saved") setMessage(protectiveOrderCopy.saved);
    else if (result.status === "not_available") setMessage(protectiveOrderCopy.notAvailable);
    else setMessage(protectiveOrderCopy.failed);
  };

  const optionClass = (selected: boolean) =>
    `min-h-11 rounded-2xl border px-4 py-3 text-left text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
      selected ? "border-foreground bg-muted" : "border-border bg-card"
    }`;

  return (
    <section aria-labelledby="protective-order-heading" className="rounded-2xl border border-border bg-card p-4 text-left">
      <h2 id="protective-order-heading" className="text-base font-semibold text-foreground">{protectiveOrderCopy.title}</h2>
      <p className="mt-2 text-sm text-foreground">{protectiveOrderCopy.intro}</p>

      <fieldset className="mt-4 space-y-2">
        <legend className="text-sm font-medium text-foreground">{protectiveOrderCopy.typesLabel}</legend>
        <div className="grid gap-2">
          {ORDER_TYPES.map((item) => (
            <button key={item.key} type="button" aria-pressed={types.includes(item.key)} onClick={() => toggle(item.key)} className={optionClass(types.includes(item.key))}>
              {item.label}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="mt-4 space-y-2">
        <legend className="text-sm font-medium text-foreground">{protectiveOrderCopy.preferenceLabel}</legend>
        <div className="grid gap-2">
          {CONTACT_PREFERENCES.map((item) => (
            <button key={item.key} type="button" aria-pressed={preference === item.key} onClick={() => setPreference(item.key)} className={optionClass(preference === item.key)}>
              {item.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">{protectiveOrderCopy.preferenceNote}</p>
      </fieldset>

      <label className="mt-4 block text-sm font-medium text-foreground">
        {protectiveOrderCopy.expiryLabel}
        <Input type="date" className="mt-1 min-h-11" value={expiresOn} onChange={(e) => setExpiresOn(e.target.value)} />
      </label>

      <Button type="button" variant="outline" className="mt-4 min-h-11 w-full" disabled={busy} onClick={() => void save()}>
        {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : protectiveOrderCopy.save}
      </Button>
      {message && <p className="mt-2 text-sm text-foreground" role="status">{message}</p>}
    </section>
  );
}
