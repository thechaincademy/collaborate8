// Pure rules for the payer's Stripe Checkout (no Deno or Stripe imports, so bun tests can load it).
//
// The payer picks how to pay inside Collabor8, then goes to Stripe once. "card" also covers
// Apple Pay and Google Pay (wallets ride on card). "bank" is Bacs Direct Debit, the UK bank
// payment that can repeat. Collabor8 never sees or stores card or bank details.

export type PaymentChoice = "card" | "bank";

/** Anything other than "bank" is a card, so older callers that send nothing keep working. */
export function normalizePaymentChoice(value: unknown): PaymentChoice {
  return value === "bank" ? "bank" : "card";
}

export function checkoutPaymentMethodTypes(choice: PaymentChoice): ("card" | "bacs_debit")[] {
  return choice === "bank" ? ["bacs_debit"] : ["card"];
}

/**
 * Hide Stripe Link on this Checkout Session only. Link asks the customer to confirm
 * with a code, and that code can go to the phone on the Collabor8 Stripe account when
 * the email matches it. The Dashboard payment method settings are left as they are.
 */
export function checkoutWalletOptions(): { link: { display: "never" } } {
  return { link: { display: "never" } };
}

/** The Stripe customer this parent already owns. Never the first customer that merely shares an email. */
export function ownedStripeCustomerId(
  userId: string,
  customers: { id: string; metadata?: { collabor8_user_id?: string } | null }[],
): string | null {
  return customers.find((customer) => customer.metadata?.collabor8_user_id === userId)?.id ?? null;
}

/** Stripe refuses a payment method that is not switched on for the account. */
export function isBankPaymentUnavailableError(error: unknown): boolean {
  const e = (error ?? {}) as { message?: string; param?: string; code?: string };
  const text = `${e.message ?? ""} ${e.param ?? ""}`.toLowerCase();
  return text.includes("bacs_debit") && (text.includes("invalid") || text.includes("not") || text.includes("enable") || e.code === "parameter_invalid_enum" || e.code === "payment_method_unactivated");
}

export const BANK_PAYMENT_UNAVAILABLE_REPLY = {
  error: "Paying from a bank account isn't available yet. Please choose card.",
  code: "BANK_PAYMENTS_UNAVAILABLE",
} as const;

export interface CheckoutReturnUrls {
  success_url: string;
  cancel_url: string;
}

/**
 * Where Stripe sends the payer back to. Success always lands on the dashboard, which confirms the
 * session and refreshes the arrangement. Cancel goes back to the screen the payer started from:
 * Manage payments when the web asks for it, otherwise the same places as before.
 */
export function checkoutReturnUrls(origin: string, opts: { returnToMaintenance?: boolean; returnTo?: unknown }): CheckoutReturnUrls {
  const success_url = `${origin}/dashboard?${opts.returnToMaintenance ? "tab=maintenance&" : ""}subscription-checkout=success&session_id={CHECKOUT_SESSION_ID}`;
  const cancel_url = opts.returnTo === "manage-payments"
    ? `${origin}/manage-payments?subscription-checkout=cancelled`
    : opts.returnToMaintenance
      ? `${origin}/dashboard?tab=maintenance`
      : `${origin}/edit-payment?subscription-checkout=cancelled`;
  return { success_url, cancel_url };
}

/**
 * Where Stripe's hosted payout setup sends the receiver back to. The mobile apps send no returnTo and keep
 * the old addresses. The website asks for Manage payments, so the receiver lands on a screen that
 * shows the result. "refresh" is where Stripe sends an expired or reused link: the page makes a new one.
 */
export function onboardingReturnUrls(origin: string, returnTo?: unknown): { refresh: string; return: string } {
  if (returnTo === "manage-payments") {
    return { refresh: `${origin}/manage-payments?stripe=refresh`, return: `${origin}/manage-payments?stripe=return` };
  }
  return { refresh: `${origin}/profile?stripe-refresh=true`, return: `${origin}/profile?stripe-return=true` };
}

/** Stored co-parent payout state, read without calling Stripe and without exposing any account detail. */
export function coparentReadyReply(linked: boolean, row: { onboarding_status?: string | null; charges_enabled?: boolean | null } | null) {
  if (!linked) return { linked: false, ready: false };
  return { linked: true, ready: !!row && (!!row.charges_enabled || row.onboarding_status === "complete") };
}


export type BillingInterval = "day" | "week" | "month" | "year";

export const START_DATE_INVALID = "Invalid start date";
export const START_DATE_WINDOW = "Choose today or a start date at least three days from today, and no later than your first payment period (one week for weekly payments, one month for monthly).";

export type MaintenanceStartSchedule =
  | { kind: "immediate" }
  | { kind: "delayed"; billing_cycle_anchor: number }
  | { kind: "error"; error: string };

const londonDate = (date: Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);

/**
 * Latest moment Stripe Checkout will accept as billing_cycle_anchor: the next natural
 * billing date (one interval from now). Later than that is rejected with
 * "cannot be later than next natural billing date".
 */
export function nextNaturalBillingDate(now: Date, interval: BillingInterval): Date {
  const d = new Date(now.getTime());
  switch (interval) {
    case "day":
      d.setUTCDate(d.getUTCDate() + 1);
      break;
    case "week":
      d.setUTCDate(d.getUTCDate() + 7);
      break;
    case "month":
      d.setUTCMonth(d.getUTCMonth() + 1);
      break;
    case "year":
      d.setUTCFullYear(d.getUTCFullYear() + 1);
      break;
  }
  return d;
}

/**
 * How to start a child maintenance subscription. Today (London) or a missing start date
 * bills at once. A later date delays the first charge with billing_cycle_anchor and
 * proration_behavior none, never a trial, so Stripe Checkout shows the first payment
 * date instead of "X days free". Premium checkout is unchanged and can keep its own trial.
 */
export function maintenanceStartSchedule(now: Date, startDate: unknown, interval: BillingInterval): MaintenanceStartSchedule {
  if (startDate === undefined) return { kind: "immediate" };
  const requested = new Date(startDate as string | number | Date);
  if (!Number.isFinite(requested.getTime())) return { kind: "error", error: START_DATE_INVALID };
  if (londonDate(requested) === londonDate(now)) return { kind: "immediate" };
  const billing_cycle_anchor = Math.floor(requested.getTime() / 1000);
  const delay = billing_cycle_anchor - Math.floor(now.getTime() / 1000);
  const latest = Math.floor(nextNaturalBillingDate(now, interval).getTime() / 1000);
  if (delay < 48 * 60 * 60 || billing_cycle_anchor > latest) {
    return { kind: "error", error: START_DATE_WINDOW };
  }
  return { kind: "delayed", billing_cycle_anchor };
}

/** Fields for subscription_data when the first charge is delayed. Never includes trial_end. */
export function delayedStartSubscriptionData(anchor: number) {
  return { billing_cycle_anchor: anchor, proration_behavior: "none" as const };
}
