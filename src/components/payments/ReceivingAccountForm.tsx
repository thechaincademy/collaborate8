import { useRef, useState } from "react";
import { loadConnectAndInitialize } from "@stripe/connect-js";
import type { StripeConnectInstance } from "@stripe/connect-js";
import { ConnectAccountOnboarding, ConnectComponentsProvider } from "@stripe/react-connect-js";
import { Landmark, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PAYOUT_SETUP_FAILED, useStripeConnect } from "@/hooks/useStripe";
import { EXPRESS_ACCOUNT_CHANGE_NOTE } from "@/lib/managePayments";

interface Props {
  label: string;
  onFinished?: () => void;
}

/**
 * Bank account form for the receiving parent. Stripe's embedded component collects the
 * bank account and the identity fields Stripe still requires. It does not ask the parent
 * to log in to Stripe. An Express account that already submitted details cannot drop that
 * login, so changing it still opens Stripe's page. Collabor8 does not store the bank details.
 */
export default function ReceivingAccountForm({ label, onFinished }: Props) {
  const { startOnboarding, loading } = useStripeConnect();
  const [instance, setInstance] = useState<StripeConnectInstance | null>(null);
  const [hostedUrl, setHostedUrl] = useState<string | null>(null);
  const [error, setError] = useState("");
  const firstSecret = useRef<string | null>(null);

  const begin = async () => {
    setError("");
    const result = await startOnboarding();
    if (result?.stripeLoginRequired && result.url) {
      setHostedUrl(result.url);
      setInstance(null);
      return;
    }
    if (!result?.clientSecret || !result.publishableKey) return;
    firstSecret.current = result.clientSecret;
    const connect = loadConnectAndInitialize({
      publishableKey: result.publishableKey,
      fetchClientSecret: async () => {
        if (firstSecret.current) {
          const secret = firstSecret.current;
          firstSecret.current = null;
          return secret;
        }
        const next = await startOnboarding();
        if (!next?.clientSecret) throw new Error("payout_setup_failed");
        return next.clientSecret;
      },
    });
    setHostedUrl(null);
    setInstance(connect);
  };

  if (hostedUrl) {
    return (
      <div className="mt-4">
        <p className="text-sm text-foreground">{EXPRESS_ACCOUNT_CHANGE_NOTE}</p>
        <Button className="mt-3 min-h-11 w-full" variant="outline" onClick={() => { window.location.href = hostedUrl; }}>
          Open Stripe to change this bank account
        </Button>
      </div>
    );
  }

  if (!instance) {
    return (
      <div className="mt-4">
        {error && <p role="alert" className="mb-3 text-sm text-destructive">{error}</p>}
        <Button className="min-h-11 w-full gap-2" onClick={() => void begin()} disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Landmark className="h-4 w-4" />}
          {label}
        </Button>
      </div>
    );
  }

  return (
    <div className="mt-4 min-h-64">
      <ConnectComponentsProvider connectInstance={instance}>
        <ConnectAccountOnboarding
          onExit={() => onFinished?.()}
          onLoadError={() => setError(PAYOUT_SETUP_FAILED)}
        />
      </ConnectComponentsProvider>
      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
    </div>
  );
}
