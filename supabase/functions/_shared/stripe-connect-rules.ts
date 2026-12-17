// Pure rules for Stripe Connect payouts (no Deno or Stripe imports, so bun tests can load it).
//
// New receiving parents get a Stripe Accounts v2 recipient account with no Stripe Dashboard.
// Collabor8 collects requirements in an embedded form and turns off Stripe's own login, so the
// parent is not asked to sign in to the Collabor8 Stripe account or to enter a code sent to
// Collabor8's phone. Stripe still requires identity (name, date of birth, address, terms) and
// the bank account. Collabor8 never sees or stores the bank details.
//
// An Express account's dashboard cannot be changed. An unfinished one is left open in Stripe
// and a new account is stored for that parent. An Express account that already receives payouts
// stays as it is; changing its bank account still opens Stripe's hosted page.
//
// check-status reply is unchanged:
//   { status: "not_created" }
//   or { status, payoutsEnabled, chargesEnabled, accountId, detailsSubmitted }
// create-account for a new or in-app account:
//   { accountId, clientSecret, publishableKey }
// create-account for an existing Express account that already submitted details:
//   { url, accountId, stripeLoginRequired: true }

/** Stripe-Version for /v2 calls (the v1 SDK keeps its own pinned version). */
export const STRIPE_V2_API_VERSION = "2026-10-28.endive";

export const SITE_URL = "https://collaborate8.com";

export interface RecipientPerson {
  givenName?: string | null;
  surname?: string | null;
}

/**
 * Body for POST /v2/core/accounts: a UK individual who receives transfers and payouts in GBP.
 * The parent's email and, when we have them, first and last name are passed in so Stripe's page
 * does not ask for them again. Phone numbers and bank details are never passed.
 */
export function v2RecipientAccountBody(email: string, metadata: Record<string, string> = {}, person?: RecipientPerson) {
  const given = person?.givenName?.trim();
  const sur = person?.surname?.trim();
  return {
    contact_email: email,
    // "none" plus losses_collector "application" makes Stripe set requirements_collector to
    // "application". That is the only configuration that allows disable_stripe_user_authentication.
    // requirements_collector itself cannot be sent on Accounts v2.
    dashboard: "none",
    identity: {
      country: "gb",
      entity_type: "individual" as const,
      ...(person ? { individual: { email, ...(given ? { given_name: given } : {}), ...(sur ? { surname: sur } : {}) } } : {}),
    },
    configuration: {
      recipient: {
        capabilities: {
          stripe_balance: { stripe_transfers: { requested: true } },
        },
      },
    },
    defaults: {
      currency: "gbp",
      locales: ["en-GB"],
      profile: {
        business_url: SITE_URL,
        product_description: "Receiving child maintenance payments via Collabor8",
      },
      responsibilities: { fees_collector: "application", losses_collector: "application" },
    },
    metadata,
    include: ["configuration.recipient"],
  };
}

/**
 * Account Session for the embedded onboarding component.
 * The bank form stays on (external_account_collection) and Stripe's login is off.
 * Stripe only accepts the login opt-out when the platform collects requirements.
 */
export function embeddedOnboardingSessionParams(accountId: string) {
  return {
    account: accountId,
    components: {
      account_onboarding: {
        enabled: true,
        features: {
          external_account_collection: true,
          disable_stripe_user_authentication: true,
        },
      },
    },
  };
}

export function embeddedOnboardingReply(accountId: string, clientSecret: string, publishableKey: string) {
  return { accountId, clientSecret, publishableKey };
}

/** Hosted link kept only for an Express account that already submitted details. */
export function hostedExpressOnboardingReply(url: string, accountId: string) {
  return { url, accountId, stripeLoginRequired: true as const };
}

/** Body for POST /v2/core/account_links (Stripe-hosted onboarding for an existing Express account). */
export function v2OnboardingLinkBody(accountId: string, refreshUrl: string, returnUrl: string) {
  return {
    account: accountId,
    use_case: {
      type: "account_onboarding",
      account_onboarding: { refresh_url: refreshUrl, return_url: returnUrl },
    },
  };
}

/** Minimal shape of a v1 Account read (works for v1 and v2 accounts). */
export interface V1AccountView {
  id: string;
  type?: string | null;
  business_type?: string | null;
  details_submitted?: boolean | null;
  charges_enabled?: boolean | null;
  payouts_enabled?: boolean | null;
  capabilities?: Record<string, string | undefined> | null;
  requirements?: { disabled_reason?: string | null } | null;
  controller?: {
    type?: string | null;
    requirement_collection?: string | null;
    stripe_dashboard?: { type?: string | null } | null;
  } | null;
}

export interface PayoutStatus {
  accountId: string;
  onboardingComplete: boolean;
  payoutsEnabled: boolean;
  /**
   * "Can receive maintenance payments". Destination charges only need the transfers
   * capability on the receiving account, so this is true when v1 charges are enabled
   * (older v1 accounts with card_payments) or when transfers are active (v2 recipient
   * accounts, which never have card_payments). Kept under the existing name so the
   * check-status reply and the connected_accounts.charges_enabled column stay the same.
   */
  chargesEnabled: boolean;
}

export function payoutStatusFromAccount(account: V1AccountView): PayoutStatus {
  const transfersActive = account.capabilities?.transfers === "active";
  return {
    accountId: account.id,
    onboardingComplete: !!account.details_submitted,
    payoutsEnabled: !!account.payouts_enabled,
    chargesEnabled: !!account.charges_enabled || transfersActive,
  };
}

export type OnboardingStatus = "complete" | "pending_capabilities" | "pending";

export function onboardingStatus(s: Pick<PayoutStatus, "onboardingComplete" | "payoutsEnabled" | "chargesEnabled">): OnboardingStatus {
  const capabilitiesActive = s.chargesEnabled || s.payoutsEnabled;
  if (s.onboardingComplete && capabilitiesActive) return "complete";
  if (s.onboardingComplete) return "pending_capabilities";
  return "pending";
}

/**
 * Accounts made with the old Accounts v1 API by this app are type "express". Accounts made
 * with /v2/core/accounts read back through /v1/accounts as type "none" with a controller.
 */
export function isLegacyV1Account(account: V1AccountView): boolean {
  return account.type === "express" || account.type === "custom" || account.type === "standard";
}

/**
 * Express and any account Stripe collects requirements for always ask the person to
 * authenticate with Stripe before the bank form. Dashboard "none" with the platform
 * collecting requirements does not.
 */
export function requiresStripeUserLogin(account: V1AccountView): boolean {
  const dashboard = account.controller?.stripe_dashboard?.type;
  if (dashboard === "express" || dashboard === "full") return true;
  if (account.type === "express" || account.type === "standard") return true;
  if (account.controller?.requirement_collection === "stripe") return true;
  return false;
}

export function canReceiveTransfers(account: V1AccountView): boolean {
  const s = payoutStatusFromAccount(account);
  return s.chargesEnabled || s.payoutsEnabled;
}

/**
 * Stripe's error when disable_stripe_user_authentication is sent for an Express
 * account or any account Stripe still collects requirements for.
 */
export function stripeLoginCannotBeDisabled(error: unknown): boolean {
  const e = (error ?? {}) as { message?: string; code?: string; param?: string };
  const text = `${e.message ?? ""} ${e.code ?? ""} ${e.param ?? ""}`.toLowerCase();
  return text.includes("disable_stripe_user_authentication");
}

/**
 * What to do with a parent's existing connected account when they press
 * "Add bank account" again.
 *  - "missing": the id is not found under this Stripe key, create a new account.
 *  - "reuse": an in-app account, or an Express account that already submitted details.
 *  - "replace": rejected, or an unfinished account that still requires Stripe's login.
 *    The previous Stripe account is left open. It is not closed or deleted.
 */
export function existingAccountAction(account: V1AccountView | null): "missing" | "reuse" | "replace" {
  if (!account) return "missing";
  if (account.requirements?.disabled_reason?.startsWith("rejected")) return "replace";
  if (requiresStripeUserLogin(account) && !account.details_submitted && !canReceiveTransfers(account)) return "replace";
  return "reuse";
}

/** The fixed check-status reply. */
export function checkStatusReply(status: OnboardingStatus, s: PayoutStatus) {
  return {
    status,
    payoutsEnabled: s.payoutsEnabled,
    chargesEnabled: s.chargesEnabled,
    accountId: s.accountId,
    detailsSubmitted: s.onboardingComplete,
  };
}

export const NOT_CREATED_REPLY = { status: "not_created" } as const;

/** Stored connected_accounts fields used when a live Stripe lookup fails. */
export interface StoredConnectedAccount {
  provider_account_id: string;
  onboarding_status?: string | null;
  payouts_enabled?: boolean | null;
  charges_enabled?: boolean | null;
}

/**
 * check-status reply from the database row, used when Stripe cannot find the
 * stored account (for example a sandbox id after a switch to live keys). The
 * reply shape stays the same so existing web and app clients keep working.
 * The row itself is not changed.
 */
export function storedCheckStatusReply(row: StoredConnectedAccount) {
  const raw = row.onboarding_status;
  const status: OnboardingStatus =
    raw === "complete" || raw === "pending_capabilities" || raw === "pending" ? raw : "pending";
  return checkStatusReply(status, {
    accountId: row.provider_account_id,
    onboardingComplete: status === "complete" || status === "pending_capabilities",
    payoutsEnabled: !!row.payouts_enabled,
    chargesEnabled: !!row.charges_enabled,
  });
}
