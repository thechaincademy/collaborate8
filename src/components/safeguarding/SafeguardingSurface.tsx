import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { RECORDING_MASK_PROPS, useSafeguardingRecording } from "@/lib/safeguarding/recordingPrivacy";
import { QuickExit } from "@/components/safeguarding/QuickExit";

/** Root wrapper for every safeguarding screen. Session recorders must not capture it. */
export function SafeguardingSurface({
  children,
  className,
  quickExit = false,
}: {
  children: ReactNode;
  className?: string;
  quickExit?: boolean;
}) {
  useSafeguardingRecording();
  return (
    <div {...RECORDING_MASK_PROPS} className={cn("hj-suppress", className)}>
      {quickExit && (
        <div className="mb-4 flex justify-end">
          <QuickExit />
        </div>
      )}
      {children}
    </div>
  );
}
