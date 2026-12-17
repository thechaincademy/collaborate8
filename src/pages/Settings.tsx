import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Bell, ShieldAlert, HelpCircle, FileText, Shield, ChevronRight, Download, Loader2, Lock, Users, Trash2, PoundSterling, Sparkles } from "lucide-react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import CoparentLinkSettings from "@/components/settings/CoparentLinkSettings";
import { settingsBackPath } from "@/lib/screenBack";
import { PREMIUM_FEATURE_LINE, useIsInApp } from "@/hooks/useIsInApp";
import { canOpenNativePremium, openNativePremium } from "@/lib/inApp";
import { openConversationToolPortal, useConversationToolAccess } from "@/components/dashboard/ConversationToolPromo";
import { useSafeguarding } from "@/hooks/useSafeguarding";
import { QuietAndSecurity } from "@/components/safeguarding/QuietAndSecurity";
import { settingsCopy } from "@/content/safeguarding";
import { downloadRecord } from "@/lib/safeguarding/downloadRecord";


const Section = ({ title, children, id }: { title: string; children: React.ReactNode; id?: string }) => (
  <motion.section id={id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mb-7">
    <h3 className="mb-3 text-sm font-medium text-muted-foreground">{title}</h3>
    <div className="overflow-hidden rounded-2xl border border-border bg-card">{children}</div>
  </motion.section>
);

const Settings = () => {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const inApp = useIsInApp();
  const [exporting, setExporting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [portalLoading, setPortalLoading] = useState(false);
  const { hasAccess: premiumAccess, access: premiumInfo } = useConversationToolAccess();
  const safety = useSafeguarding();
  const isSubscription = premiumAccess && premiumInfo?.source === "subscription" && !!premiumInfo?.stripe_customer_id;
  const [premiumPortalLoading, setPremiumPortalLoading] = useState(false);
  const managePremium = async () => {
    setPremiumPortalLoading(true);
    await openConversationToolPortal();
    setPremiumPortalLoading(false);
  };

  const openPortal = async () => {
    setPortalLoading(true);
    const { data, error } = await supabase.functions.invoke("stripe-subscriptions", { body: { action: "customer-portal" } });
    setPortalLoading(false);
    if (error || !data?.url) return toast.error("Could not open Stripe - please try again");
    window.location.href = data.url;
  };

  useEffect(() => {
    if (window.location.hash) document.querySelector(window.location.hash)?.scrollIntoView();
  }, []);

  const exportData = async () => {
    if (!user) return;
    setExporting(true);
    const tables = ["profiles", "messages", "decision_threads", "thread_events", "expense_requests", "recurring_payments", "payments", "manual_payments", "invitations", "notifications", "notification_preferences", "conversation_tool_responses"];
    const out: Record<string, unknown> = { exported_at: new Date().toISOString(), account: { id: user.id, email: user.email } };
    for (const t of tables) {
      const { data } = await supabase.from(t as any).select("*").limit(5000);
      out[t] = data ?? [];
    }
    const blob = new Blob([JSON.stringify(out, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `collabor8-my-data-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    setExporting(false);
    toast.success("Your data has been downloaded");
  };

  const deleteAccount = async () => {
    setDeleting(true);
    const { data, error } = await supabase.functions.invoke("delete-account");
    setDeleting(false);
    const d = data as { status?: string } | null;
    if (error || d?.status !== "deleted") return toast.error("Could not delete your account - please try again");
    toast.success("Your account has been deleted");
    await signOut();
    navigate("/");
  };

  return (

    <main className="mx-auto min-h-screen max-w-md bg-background pb-24 md:max-w-2xl">
      <div className="px-6 pt-4">
        <div className="mb-6 flex items-center gap-4">
          <button onClick={() => navigate(settingsBackPath)} className="flex h-10 w-10 items-center justify-center" aria-label="Back">
            <ArrowLeft className="h-5 w-5 text-foreground" />
          </button>
          <h1 className="text-xl font-semibold text-foreground">Settings</h1>
        </div>
      </div>

      <div className="px-6">
        <Section title="Co-parent and payments" id="coparent">
          <CoparentLinkSettings />
        </Section>

        {safety.enabled && (
          <Section title={settingsCopy.section}>
            <QuietAndSecurity quiet={safety.quietMode} />
            <button onClick={() => navigate("/safeguarding/check")} className="flex min-h-11 w-full items-center justify-between border-t border-border p-4 text-left hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <span className="text-foreground">{settingsCopy.check}</span>
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </button>
            <button onClick={() => navigate("/safeguarding/report")} aria-label="Raise a concern" className="flex min-h-11 w-full items-center justify-between border-t border-border p-4 text-left hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <span className="text-foreground">{settingsCopy.report}</span>
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </button>
            <button onClick={() => void downloadRecord()} className="flex min-h-11 w-full items-center justify-between border-t border-border p-4 text-left hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <span className="text-foreground">{settingsCopy.record}</span>
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </button>
          </Section>
        )}

        <Section title="Notifications">
          <button onClick={() => navigate("/notifications")} className="flex w-full items-center justify-between p-4 text-left hover:bg-muted/50">
            <span className="flex items-center gap-3"><Bell className="h-5 w-5 text-muted-foreground" /><span className="text-foreground">Manage notifications</span></span>
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </button>
        </Section>


        <Section title="Privacy and your data" id="privacy">
          <div className="space-y-3 border-b border-border p-4 text-sm">
            <div className="flex gap-3">
              <Users className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
              <p className="text-foreground/90"><span className="font-medium text-foreground">Shared with your co-parent:</span> chat messages, decision threads and their timeline, expense requests, attachments you send, and maintenance payment amounts and dates.</p>
            </div>
            <div className="flex gap-3">
              <Lock className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
              <p className="text-foreground/90"><span className="font-medium text-foreground">Private to you:</span> these notification settings, your drafts and calm check suggestions, your card and payout details (held by Stripe, not by Collabor8), your financial health score and your login.</p>
            </div>
            <div className="flex gap-3">
              <Shield className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
              <p className="text-foreground/90"><span className="font-medium text-foreground">What we keep and why:</span> messages and decision timelines can't be edited, so both of you have a reliable record. We keep your data only while you have an account.</p>
            </div>
          </div>
          <button onClick={exportData} disabled={exporting} className="flex w-full items-center justify-between p-4 text-left hover:bg-muted/50">
            <span className="flex items-center gap-3"><Download className="h-5 w-5 text-muted-foreground" /><span className="text-foreground">Download my data</span></span>
            {exporting ? <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" /> : <ChevronRight className="h-4 w-4 text-muted-foreground" />}
          </button>
          <p className="px-4 pb-3 text-xs text-muted-foreground">Available any time. You never need your co-parent's permission.</p>
        </Section>

        <Section title="Account" id="account">
          {inApp && canOpenNativePremium() ? (
            <button onClick={() => openNativePremium()} className="flex w-full items-center justify-between border-b border-border p-4 text-left hover:bg-muted/50">
              <span className="flex items-center gap-3"><Sparkles className="h-5 w-5 text-muted-foreground" /><span className="text-foreground">Collabor8 Premium</span></span>
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </button>
          ) : inApp ? (
            <div className="flex w-full items-center gap-3 border-b border-border p-4">
              <Sparkles className="h-5 w-5 text-muted-foreground" />
              <span className="min-w-0"><span className="block text-foreground">Collabor8 Premium</span><span className="block text-xs text-muted-foreground">{PREMIUM_FEATURE_LINE}</span></span>
            </div>
          ) : isSubscription ? (
            <button onClick={managePremium} disabled={premiumPortalLoading} className="flex w-full items-center justify-between border-b border-border p-4 text-left hover:bg-muted/50">
              <span className="flex items-center gap-3"><Sparkles className="h-5 w-5 text-muted-foreground" /><span className="text-foreground">Manage subscription</span></span>
              {premiumPortalLoading ? <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" /> : <ChevronRight className="h-4 w-4 text-muted-foreground" />}
            </button>
          ) : (
          <button onClick={() => navigate("/premium")} className="flex w-full items-center justify-between border-b border-border p-4 text-left hover:bg-muted/50">
            <span className="flex items-center gap-3"><Sparkles className="h-5 w-5 text-muted-foreground" /><span className="text-foreground">Collabor8 Premium</span></span>
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </button>
          )}
          {!inApp && (
            <button onClick={openPortal} disabled={portalLoading} className="flex w-full items-center justify-between border-b border-border p-4 text-left hover:bg-muted/50">
              <span className="flex items-center gap-3"><PoundSterling className="h-5 w-5 text-muted-foreground" /><span className="text-foreground">Stop a recurring payment</span></span>
              {portalLoading ? <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" /> : <ChevronRight className="h-4 w-4 text-muted-foreground" />}
            </button>
          )}
          <button onClick={() => setConfirmDelete(true)} className="flex w-full items-center justify-between p-4 text-left hover:bg-muted/50">
            <span className="flex items-center gap-3"><Trash2 className="h-5 w-5 text-destructive" /><span className="text-destructive">Delete my account</span></span>
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </button>
        </Section>

        <Section title="Support">
          {[
            { icon: ShieldAlert, label: "Get help if you feel unsafe", to: "/get-help" },
            { icon: HelpCircle, label: "Help Centre", to: "/faq" },
            { icon: FileText, label: "Cookie Policy", to: "/cookies" },
            { icon: Shield, label: "Privacy Policy", to: "/privacy" },
          ].map((it, i) => (
            <button key={it.label} onClick={() => navigate(it.to)} className={`flex w-full items-center justify-between p-4 text-left hover:bg-muted/50 ${i < 3 ? "border-b border-border" : ""}`}>
              <span className="flex items-center gap-3"><it.icon className="h-5 w-5 text-muted-foreground" /><span className="text-foreground">{it.label}</span></span>
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </button>
          ))}
        </Section>
        <p className="flex items-center gap-2 pb-6 text-xs text-muted-foreground"><Bell className="h-3.5 w-3.5" /> App version 1.1.0</p>
      </div>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete your account?</AlertDialogTitle>
            <AlertDialogDescription>
              Download your data first if you want a copy. Your account is deleted straight away, along with records only you were part of. Payments you shared with your co-parent stay in their payment history, and messages they received from you stay in their account, all shown as from "Deleted user". Your Stripe subscriptions are cancelled automatically.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep my account</AlertDialogCancel>
            <AlertDialogAction onClick={(e) => { e.preventDefault(); deleteAccount(); }} className="bg-destructive text-destructive-foreground hover:bg-destructive/90" disabled={deleting}>
              {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Delete account"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
};

export default Settings;
