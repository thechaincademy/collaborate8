import { Toaster } from "@/components/ui/toaster";
import Contact from "./pages/Contact";
import FamiliesChange from "./pages/FamiliesChange";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useParams, useLocation } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { AuthProvider } from "@/hooks/useAuth";
import { AdminAuthProvider } from "@/hooks/useAdminAuth";
import AdminErrorBoundary from "@/components/admin/AdminErrorBoundary";
import RequireAdminAuth from "@/components/admin/RequireAdminAuth";
import ProtectedRoute from "@/components/ProtectedRoute";
import CookieConsent from "@/components/CookieConsent";
import { sendGa4PageView } from "@/lib/ga4";
import { isStaffPath, optOutLoadedTrackers } from "@/lib/internalTraffic";
import { isSafeguardingPath, useSafeguardingRecording } from "@/lib/safeguarding/recordingPrivacy";
import { useEffect } from "react";
import { MotionConfig } from "framer-motion";

const SafeguardingPathMask = () => {
  useSafeguardingRecording();
  return null;
};

/** Masks the viewport on safeguarding routes. The hook only runs while this is mounted. */
const SafeguardingRecording = () => {
  const location = useLocation();
  if (!isSafeguardingPath(location.pathname)) return null;
  return <SafeguardingPathMask />;
};

/** Sends one GA4 page_view per route change (deduped inside sendGa4PageView). */

const Ga4PageTracker = () => {
  const location = useLocation();
  useEffect(() => {
    // Admin pages are internal: opt out any tracker already on the page.
    if (isStaffPath(location.pathname)) optOutLoadedTrackers();
    return sendGa4PageView();
  }, [location.pathname, location.search]);
  return null;
};
import Landing from "./pages/Landing";
import Splash from "./pages/Splash";
import SignUp from "./pages/SignUp";
import Login from "./pages/Login";
import CheckEmail from "./pages/CheckEmail";
import AdminAnalytics from "./pages/AdminAnalytics";
import DeleteAccount from "./pages/DeleteAccount";
import ForgotPassword from "./pages/ForgotPassword";
import PostSignupOnboarding from "./pages/PostSignupOnboarding";
import Dashboard from "./pages/Dashboard";
import Profile from "./pages/Profile";
import Settings from "./pages/Settings";
import ManagePayments from "./pages/ManagePayments";
import NotificationSettings from "./pages/NotificationSettings";

import EditRecurringPayment from "./pages/EditRecurringPayment";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import TermsOfService from "./pages/TermsOfService";
import Premium from "./pages/Premium";
import CookiePolicy from "./pages/CookiePolicy";
import Accessibility from "./pages/Accessibility";
import FAQ from "./pages/FAQ";
import GetHelp from "./pages/GetHelp";
import CommunicationGuide from "./pages/CommunicationGuide";
import CostOfConflict from "./pages/CostOfConflict";
import TaxAndBenefits from "./pages/TaxAndBenefits";
import About from "./pages/About";
import Podcast from "./pages/Podcast";
import ChildMaintenanceGuide from "./pages/ChildMaintenanceGuide";
import ChildMaintenanceGuideApp from "./pages/ChildMaintenanceGuideApp";
import ChildMaintenanceCalculator from "./pages/ChildMaintenanceCalculator";
import FinancialCoparentingTips from "./pages/FinancialCoparentingTips";
import SignUpInvited from "./pages/SignUpInvited";
import PaymentHistory from "./pages/PaymentHistory";
import Statement from "./pages/Statement";
import LetsChatTool from "./pages/LetsChatTool";
import SolanaProvider from "@/components/solana/SolanaProvider";
import SolanaPaymentAudit from "./pages/SolanaPaymentAudit";
import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";
import AdminMonitoring from "./pages/AdminMonitoring";
import AdminSetup from "./pages/AdminSetup";
import AdminAccessRequests from "./pages/AdminAccessRequests";
import RequestAccess from "./pages/RequestAccess";
import ResetPassword from "./pages/ResetPassword";
import AuthConfirm from "./pages/AuthConfirm";
import InAppShell from "@/components/layout/InAppShell";
import NotFound from "./pages/NotFound";
import QueryRedirect from "@/components/QueryRedirect";
import ResourcesIndex from "./pages/ResourcesIndex";
import WhatDoesChildMaintenanceCover from "./pages/resources/WhatDoesChildMaintenanceCover";
import ChildMaintenanceAgreement from "./pages/resources/ChildMaintenanceAgreement";
import HowLongDoYouPayChildMaintenance from "./pages/resources/HowLongDoYouPayChildMaintenance";
import FinancesAfterSeparation from "./pages/resources/FinancesAfterSeparation";
import IsMyChildMaintenanceFair from "./pages/resources/IsMyChildMaintenanceFair";
import ParentalConflictAndChildren from "./pages/resources/ParentalConflictAndChildren";
import TalkingToYourExAboutMoney from "./pages/resources/TalkingToYourExAboutMoney";
import SafeguardingCheck from "./pages/SafeguardingCheck";
import ReportConcern from "./pages/ReportConcern";
import DslReview from "./pages/DslReview";
import SafeguardingPreview from "./pages/SafeguardingPreview";

const DashboardTabRedirect = () => {
  const { tab } = useParams();
  const { search } = useLocation();
  const params = new URLSearchParams(search);
  params.set("tab", tab ?? "home");
  return <Navigate to={`/dashboard?${params.toString()}`} replace />;
};

const queryClient = new QueryClient();

const App = () => (
  <MotionConfig reducedMotion="user">
  <HelmetProvider>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
      <AdminAuthProvider>
        <SolanaProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            {/* First in the DOM so it is within the first Tab stops; still fixed to the bottom. */}
            <CookieConsent />
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/splash" element={<Splash />} />
              <Route path="/signup" element={<SignUp />} />
              <Route path="/signup/invited" element={<SignUpInvited />} />
              <Route path="/request-access" element={<RequestAccess />} />
              <Route path="/login" element={<Login />} />
              <Route path="/check-email" element={<CheckEmail />} />
              <Route path="/delete-account" element={<DeleteAccount />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/auth/confirm" element={<AuthConfirm />} />
              <Route path="/admin/confirm" element={<AuthConfirm />} />
              <Route path="/post-signup" element={<PostSignupOnboarding />} />
              <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
              {["maintenance", "expenses", "chat", "benefits", "documents"].map((t) => (
                <Route key={t} path={`/${t}`} element={<QueryRedirect to={`/dashboard?tab=${t}`} />} />
              ))}
              <Route path="/dashboard/:tab" element={<DashboardTabRedirect />} />
              {/* There is no calendar page. Reminders already go to chat or maintenance; this old path opens Home. */}
              <Route path="/calendar" element={<QueryRedirect to="/dashboard" />} />
              <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
              <Route path="/cost-of-conflict" element={<ProtectedRoute><InAppShell><CostOfConflict /></InAppShell></ProtectedRoute>} />
              <Route path="/tax-and-benefits" element={<QueryRedirect to="/resources/child-maintenance-guide-app" />} />
              <Route path="/communication-guide" element={<QueryRedirect to="/resources/child-maintenance-guide-app" />} />
              <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
              <Route path="/notifications" element={<ProtectedRoute><NotificationSettings /></ProtectedRoute>} />

              <Route path="/edit-payment" element={<ProtectedRoute><EditRecurringPayment /></ProtectedRoute>} />
              <Route path="/payment-history" element={<ProtectedRoute><PaymentHistory /></ProtectedRoute>} />
              <Route path="/manage-payments" element={<ProtectedRoute><ManagePayments /></ProtectedRoute>} />
              {/* Old payout page, kept so saved links and the mobile apps still land somewhere useful. */}
              <Route path="/coparent-bank-account" element={<Navigate to="/manage-payments" replace />} />
              <Route path="/statement/:type" element={<ProtectedRoute><Statement /></ProtectedRoute>} />
          <Route path="/privacy" element={<PrivacyPolicy />} />
          <Route path="/terms" element={<TermsOfService />} />
          <Route path="/premium" element={<Premium />} />
          <Route path="/terms-of-service" element={<Navigate to="/terms" replace />} />
          <Route path="/terms-and-conditions" element={<Navigate to="/terms" replace />} />
          <Route path="/cookies" element={<CookiePolicy />} />
          <Route path="/accessibility" element={<Accessibility />} />
          <Route path="/faq" element={<FAQ />} />
          <Route path="/get-help" element={<GetHelp />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/families-change" element={<FamiliesChange />} />
          <Route path="/podcast" element={<Podcast />} />
          <Route path="/resources" element={<ResourcesIndex />} />
          <Route path="/resources/what-does-child-maintenance-cover" element={<WhatDoesChildMaintenanceCover />} />
          <Route path="/resources/child-maintenance-agreement" element={<ChildMaintenanceAgreement />} />
          <Route path="/resources/how-long-do-you-pay-child-maintenance" element={<HowLongDoYouPayChildMaintenance />} />
          <Route path="/resources/finances-after-separation" element={<FinancesAfterSeparation />} />
          <Route path="/resources/is-my-child-maintenance-fair" element={<IsMyChildMaintenanceFair />} />
          <Route path="/resources/parental-conflict-and-children" element={<ParentalConflictAndChildren />} />
          <Route path="/resources/talking-to-your-ex-about-money" element={<TalkingToYourExAboutMoney />} />
          <Route path="/resources/child-maintenance-guide" element={<ChildMaintenanceGuide />} />
              <Route path="/resources/child-maintenance-guide-app" element={<ProtectedRoute><InAppShell><ChildMaintenanceGuideApp /></InAppShell></ProtectedRoute>} />
              <Route path="/resources/child-maintenance-guide/what-is-child-maintenance" element={<QueryRedirect to="/resources/child-maintenance-guide#article-1" />} />
              <Route path="/resources/child-maintenance-guide/who-pays" element={<QueryRedirect to="/resources/child-maintenance-guide#article-2" />} />
              <Route path="/resources/child-maintenance-guide/how-to-set-up-payments" element={<QueryRedirect to="/resources/child-maintenance-guide#article-3" />} />
              <Route path="/resources/child-maintenance-guide/shared-expenses" element={<QueryRedirect to="/resources/child-maintenance-guide#article-4" />} />
              <Route path="/resources/child-maintenance-guide/rights-and-responsibilities" element={<QueryRedirect to="/resources/child-maintenance-guide#article-5" />} />
              <Route path="/resources/support-and-guidance" element={<QueryRedirect to="/resources/child-maintenance-guide#money-help" />} />
              <Route path="/app/child-maintenance-calculator" element={<ProtectedRoute><InAppShell title="Calculator"><ChildMaintenanceCalculator embedded /></InAppShell></ProtectedRoute>} />
              <Route path="/child-maintenance-calculator" element={<ChildMaintenanceCalculator />} />
              <Route path="/resources/financial-coparenting-tips" element={<FinancialCoparentingTips />} />
              <Route path="/resources/lets-chat-tool" element={<ProtectedRoute><InAppShell><LetsChatTool /></InAppShell></ProtectedRoute>} />
              <Route path="/internal/solana-audit" element={<ProtectedRoute><SolanaPaymentAudit /></ProtectedRoute>} />
              <Route path="/internal/solana-audit/:arrangementId" element={<ProtectedRoute><SolanaPaymentAudit /></ProtectedRoute>} />
              <Route path="/safeguarding/check" element={<ProtectedRoute><SafeguardingCheck /></ProtectedRoute>} />
              <Route path="/safeguarding/report" element={<ProtectedRoute><ReportConcern /></ProtectedRoute>} />
              <Route path="/dsl" element={<ProtectedRoute><DslReview /></ProtectedRoute>} />
              {import.meta.env.DEV ? <Route path="/internal/safeguarding-preview" element={<SafeguardingPreview />} /> : null}
              <Route element={<AdminErrorBoundary />}>
                <Route path="/admin/login" element={<AdminLogin />} />
                <Route element={<RequireAdminAuth />}>
                  <Route path="/admin" element={<AdminDashboard />} />
                  <Route path="/admin/analytics" element={<AdminAnalytics />} />
                  <Route path="/admin/monitoring" element={<AdminMonitoring />} />
                  <Route path="/admin/setup" element={<AdminSetup />} />
                  <Route path="/admin/access-requests" element={<AdminAccessRequests />} />
                </Route>
              </Route>
              <Route path="*" element={<NotFound />} />
            </Routes>
            <SafeguardingRecording />
            <Ga4PageTracker />
          </BrowserRouter>
         </TooltipProvider>
        </SolanaProvider>
      </AdminAuthProvider>
      </AuthProvider>
    </QueryClientProvider>
  </HelmetProvider>
  </MotionConfig>
);

export default App;
