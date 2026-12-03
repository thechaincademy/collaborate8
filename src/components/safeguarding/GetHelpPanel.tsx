import { Phone, ShieldAlert } from "lucide-react";
import {
  EMERGENCY_TEL,
  LEGAL_AID_CHECKER_URL,
  NCDV_EMAIL,
  NCDV_GET_HELP_URL,
  NCDV_PHONE_TEL,
  getHelpCopy,
} from "@/content/getHelp";

const linkClass =
  "inline-flex min-h-11 items-center text-sm font-medium text-foreground underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

/**
 * Help signposting for someone at risk: 999, NCDV, legal aid.
 * Not gated by the safeguarding switch. Contains no personal data, so it is safe
 * to show on public pages such as the Help Centre.
 */
export function GetHelpPanel({
  lead,
  showContactOnly = false,
  headingLevel = "h2",
}: {
  lead?: string;
  showContactOnly?: boolean;
  headingLevel?: "h2" | "h3";
}) {
  const Heading = headingLevel;
  return (
    <section
      aria-labelledby="get-help-heading"
      className="rounded-2xl border border-border bg-card p-4 text-left"
    >
      <div className="flex items-start gap-3">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-foreground" aria-hidden="true" />
        <Heading id="get-help-heading" className="text-base font-semibold text-foreground">
          {getHelpCopy.title}
        </Heading>
      </div>
      <p className="mt-2 text-sm text-foreground">{lead ?? getHelpCopy.intro}</p>

      <a
        href={EMERGENCY_TEL}
        className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-foreground px-4 text-sm font-semibold text-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        <Phone className="h-4 w-4" aria-hidden="true" />
        {getHelpCopy.emergencyLabel}
      </a>

      <h3 className="mt-4 text-sm font-semibold text-foreground">{getHelpCopy.ncdvTitle}</h3>
      <p className="mt-1 text-sm text-foreground">{getHelpCopy.ncdvBody}</p>
      <ul className="mt-1 space-y-0">
        <li>
          <a href={NCDV_PHONE_TEL} className={linkClass}>{getHelpCopy.ncdvPhoneLabel}</a>
        </li>
        <li className="text-sm text-foreground">{getHelpCopy.ncdvText}</li>
        <li>
          <a href={`mailto:${NCDV_EMAIL}`} className={linkClass}>{getHelpCopy.ncdvEmailLabel}</a>
        </li>
        <li>
          <a href={NCDV_GET_HELP_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
            {getHelpCopy.ncdvSite}
          </a>
        </li>
      </ul>

      <h3 className="mt-4 text-sm font-semibold text-foreground">{getHelpCopy.legalAidTitle}</h3>
      <p className="mt-1 text-sm text-foreground">{getHelpCopy.legalAidBody}</p>
      <a href={LEGAL_AID_CHECKER_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
        {getHelpCopy.legalAidLink}
      </a>

      <p className="mt-3 text-sm text-foreground">{getHelpCopy.cmsNote}</p>

      {showContactOnly && (
        <div className="mt-4 rounded-xl bg-muted/50 p-3">
          <h3 className="text-sm font-semibold text-foreground">{getHelpCopy.contactOnlyTitle}</h3>
          <p className="mt-1 text-sm text-foreground">{getHelpCopy.contactOnlyBody}</p>
        </div>
      )}
    </section>
  );
}
