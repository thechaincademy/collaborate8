import { useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";
import { toast } from "sonner";

export interface CardInfo {
  id: string;
  brand: string;
  last4: string;
  expMonth: number;
  expYear: number;
}

export interface ConnectedAccountStatus {
  status: string; // not_created | pending | complete
  payoutsEnabled?: boolean;
  chargesEnabled?: boolean;
  accountId?: string;
}

export interface SubscriptionInfo {
  subscriptionId: string;
  status: string;
  currentPeriodEnd: string;
  nextPaymentDate: string;
}

export const PAYOUT_SETUP_FAILED = "Payout setup couldn't start. Please try again later.";

export interface PayoutOnboarding {
  accountId: string;
  clientSecret?: string;
  publishableKey?: string;
  url?: string;
  stripeLoginRequired?: boolean;
}

export const useStripeConnect = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);

  /** Start payout setup. New accounts return an in-app Stripe session. Finished Express accounts return a hosted link. */
  const startOnboarding = async (): Promise<PayoutOnboarding | null> => {
    if (!user) return null;
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("stripe-connect", {
        body: { action: "create-account", returnTo: "manage-payments" },
      });
      const embedded = typeof data?.clientSecret === "string" && typeof data?.publishableKey === "string";
      const hosted = data?.stripeLoginRequired === true && typeof data?.url === "string";
      if (error || data?.error || (!embedded && !hosted)) throw new Error("payout_setup_failed");
      return data as PayoutOnboarding;
    } catch {
      // Stripe's own error text stays in the server log. Parents only see one plain line.
      console.warn("[startOnboarding] payout setup failed");
      toast.error(PAYOUT_SETUP_FAILED);
      return null;
    } finally {
      setLoading(false);
    }
  };

  /** Check Connect account status */
  const checkAccountStatus = async (): Promise<ConnectedAccountStatus | null> => {
    if (!user) return null;
    try {
      const { data, error } = await supabase.functions.invoke("stripe-connect", {
        body: { action: "check-status" },
      });
      if (error) throw error;
      return data as ConnectedAccountStatus;
    } catch {
      return null;
    }
  };

  /**
   * Can the linked co-parent be paid yet? { linked, ready }, or null when the function is older than this
   * screen or the call fails. null means unknown, so the payer is never blocked by a missing answer.
   */
  const checkCoparentReady = async (): Promise<{ linked: boolean; ready: boolean } | null> => {
    if (!user) return null;
    try {
      const { data, error } = await supabase.functions.invoke("stripe-connect", {
        body: { action: "coparent-status" },
      });
      if (error || typeof data?.ready !== "boolean" || typeof data?.linked !== "boolean") return null;
      return { linked: data.linked, ready: data.ready };
    } catch {
      return null;
    }
  };

  return { loading, startOnboarding, checkAccountStatus, checkCoparentReady };
};

export const useStripePayments = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [cardsLoading, setCardsLoading] = useState(true);
  const [cards, setCards] = useState<CardInfo[]>([]);
  /** Error code from the last failed checkout start, for example BANK_PAYMENTS_UNAVAILABLE. */
  const [checkoutErrorCode, setCheckoutErrorCode] = useState<string | null>(null);

  /** Redirect to Stripe Checkout to add a card */
  const setupCard = async (returnToMaintenance = false) => {
    if (!user) return null;
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("stripe-subscriptions", {
        body: { action: "setup-card", returnToMaintenance },
      });
      if (error) throw error;
      return data as { url: string; customerId: string };
    } catch (e: any) {
      toast.error("Failed to start card setup");
      return null;
    } finally {
      setLoading(false);
    }
  };

  /** List saved cards */
  const fetchCards = useCallback(async () => {
    if (!user) {
      setCards([]);
      setCardsLoading(false);
      return;
    }

    setCardsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("stripe-subscriptions", {
        body: { action: "list-cards" },
      });
      if (error) throw error;
      setCards(data?.cards ?? []);
    } catch {
      setCards([]);
    } finally {
      setCardsLoading(false);
    }
  }, [user]);

  /** Create a recurring subscription via hosted Checkout (Apple Pay / Google Pay / card) */
  const createSubscriptionCheckout = async (params: {
    amount: number;
    currency?: string;
    interval?: string;
    receiverId: string;
    startDate?: string;
    returnToMaintenance?: boolean;
    /** card (default) or bank (Direct Debit). Older functions ignore it and use card. */
    paymentMethod?: "card" | "bank";
    /** "manage-payments" sends a cancelled Checkout back to Manage payments. */
    returnTo?: "manage-payments";
  }) => {
    if (!user) return null;
    setLoading(true);
    setCheckoutErrorCode(null);
    try {
      const { data, error } = await supabase.functions.invoke("stripe-subscriptions", {
        body: {
          action: "create-subscription-checkout",
          ...params,
        },
      });
      if (error) {
        const ctx: any = (error as any).context;
        let serverMsg: string | undefined;
        let serverCode: string | undefined;
        try {
          const body = ctx?.json ? await ctx.json() : ctx?.text ? JSON.parse(await ctx.text()) : null;
          serverMsg = body?.error;
          serverCode = body?.code;
        } catch {}
        setCheckoutErrorCode(serverCode ?? null);
        throw new Error(serverMsg || error.message || "Failed to start checkout");
      }
      if (data?.error) throw new Error(data.error);
      if (!data?.url) throw new Error("No checkout URL returned by Stripe");
      return data as { url: string; sessionId: string; priceId: string };
    } catch (e: any) {
      console.error("[createSubscriptionCheckout]", e);
      toast.error(e?.message || "Failed to start checkout");
      return null;
    } finally {
      setLoading(false);
    }
  };

  /** Create a recurring subscription (legacy: uses saved card off-session) */
  const createSubscription = async (params: {
    amount: number;
    currency?: string;
    interval?: string;
    receiverId: string;
  }) => {
    if (!user) return null;
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("stripe-subscriptions", {
        body: {
          action: "create-subscription",
          ...params,
        },
      });
      if (error) throw error;
      toast.success("Recurring payment created!");
      return data;
    } catch (e: any) {
      toast.error(e?.message || "Failed to create subscription");
      return null;
    } finally {
      setLoading(false);
    }
  };

  /** Cancel a subscription */
  const cancelSubscription = async (subscriptionId: string) => {
    if (!user) return;
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("stripe-subscriptions", {
        body: { action: "cancel-subscription", subscriptionId },
      });
      if (error) throw error;
      toast.success("Subscription cancelled");
      return data;
    } catch {
      toast.error("Failed to cancel subscription");
    } finally {
      setLoading(false);
    }
  };

  /** Get subscription status */
  const getSubscriptionStatus = async (subscriptionId: string): Promise<SubscriptionInfo | null> => {
    try {
      const { data, error } = await supabase.functions.invoke("stripe-subscriptions", {
        body: { action: "get-status", subscriptionId },
      });
      if (error) throw error;
      return data as SubscriptionInfo;
    } catch {
      return null;
    }
  };

  /** Recreate a subscription with transfer_data (fix missing transfers) */
  const recreateSubscription = async (arrangementId: string) => {
    if (!user) return null;
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("stripe-subscriptions", {
        body: { action: "recreate-subscription", arrangementId },
      });
      if (error) throw error;
      toast.success("Subscription recreated with correct transfer setup!");
      return data;
    } catch (e: any) {
      toast.error(e?.message || "Failed to recreate subscription");
      return null;
    } finally {
      setLoading(false);
    }
  };

  /** Sync a Stripe Checkout Session into our DB (fallback for missed webhooks) */
  const syncCheckoutSession = async (sessionId: string) => {
    if (!user) return null;
    try {
      const { data, error } = await supabase.functions.invoke("stripe-subscriptions", {
        body: { action: "sync-checkout-session", sessionId },
      });
      if (error) throw error;
      return data as { success: boolean; arrangementId: string; subscriptionId: string };
    } catch (e: any) {
      return null;
    }
  };

  return {
    loading,
    cardsLoading,
    cards,
    checkoutErrorCode,
    setupCard,
    fetchCards,
    createSubscription,
    createSubscriptionCheckout,
    cancelSubscription,
    getSubscriptionStatus,
    recreateSubscription,
    syncCheckoutSession,
  };
};
