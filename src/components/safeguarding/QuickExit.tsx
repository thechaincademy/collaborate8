import { LogOut } from "lucide-react";
import { QUICK_EXIT_URL, quickExitCopy } from "@/content/getHelp";

/**
 * One-tap exit to a neutral page. Uses location.replace so the Back button does not
 * return to this screen. It does not sign the parent out.
 */
export function QuickExit({ className = "" }: { className?: string }) {
  const leave = () => {
    window.location.replace(QUICK_EXIT_URL);
  };
  return (
    <button
      type="button"
      onClick={leave}
      aria-label={`${quickExitCopy.label}. ${quickExitCopy.hint}`}
      className={`inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${className}`}
    >
      <LogOut className="h-4 w-4" aria-hidden="true" />
      {quickExitCopy.label}
    </button>
  );
}
