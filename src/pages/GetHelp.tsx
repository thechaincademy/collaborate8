import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { GetHelpPanel } from "@/components/safeguarding/GetHelpPanel";
import { ProtectiveOrderForm } from "@/components/safeguarding/ProtectiveOrderForm";
import { QuickExit } from "@/components/safeguarding/QuickExit";
import { useAuth } from "@/hooks/useAuth";
import { getHelpCopy } from "@/content/getHelp";

/**
 * Public "Get help if you feel unsafe" page. Not gated by the safeguarding switch,
 * so every parent can reach it from Settings, the Help Centre and Resources.
 */
const GetHelp = () => {
  const { user } = useAuth();
  return (
    <main className="mx-auto min-h-screen max-w-md bg-background px-6 pb-24 pt-4 md:max-w-2xl">
      <Helmet>
        <title>{getHelpCopy.pageTitle}</title>
        <meta
          name="description"
          content="Free, confidential help if you feel unsafe: emergency services on 999, the National Centre for Domestic Violence (NCDV) and the gov.uk legal aid checker."
        />
        <link rel="canonical" href="https://collaborate8.com/get-help" />
      </Helmet>
      <div className="mb-6 flex items-center justify-between gap-4">
        <button onClick={() => window.history.back()} className="flex h-11 w-11 items-center justify-center" aria-label="Back">
          <ArrowLeft className="h-5 w-5 text-foreground" />
        </button>
        <QuickExit />
      </div>
      <h1 className="mb-4 text-2xl font-semibold text-foreground">{getHelpCopy.title}</h1>
      <GetHelpPanel showContactOnly />
      {user && (
        <div className="mt-6">
          <ProtectiveOrderForm />
        </div>
      )}
      <p className="mt-6 text-sm text-muted-foreground">
        <Link to="/faq" className="underline">Back to the Help Centre</Link>
      </p>
    </main>
  );
};

export default GetHelp;
