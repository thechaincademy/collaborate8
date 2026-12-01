import { Button } from "@/components/ui/button";
import { PREMIUM_FEATURE_LINE } from "@/hooks/useIsInApp";
import { canOpenNativePremium, openNativePremium } from "@/lib/inApp";
import { cn } from "@/lib/utils";

/** Label of the in-app button that opens the app's own Premium screen (Apple / Google in-app purchase). */
export const SEE_PREMIUM_PLANS = "See Premium plans";

/**
 * Inside the app, where Premium is locked. The website never prices or sells Premium in the app.
 * App builds with in-app purchase get a button that opens the app's native Premium screen;
 * older builds get the neutral line.
 */
export const InAppPremiumAction = ({ className, onOpened }: { className?: string; onOpened?: () => void }) => {
  if (!canOpenNativePremium()) {
    return <p className={cn("text-center text-sm text-muted-foreground", className)}>{PREMIUM_FEATURE_LINE}</p>;
  }
  return (
    <Button
      className={cn("w-full bg-gold text-gold-foreground hover:bg-gold/90", className)}
      onClick={() => {
        if (openNativePremium()) onOpened?.();
      }}
    >
      {SEE_PREMIUM_PLANS}
    </Button>
  );
};
