/**
 * Get help signposting. Shown to every parent, not gated by the safeguarding switch.
 * Contact details checked against ncdv.org.uk/contact on 3 December 2026:
 * "Text "NCDV" to 60777 and we'll call you back". The freephone is free from mobiles and landlines.
 * Copy rules: "Collabor8", no em dashes, no restricted words.
 */

export const NCDV_PHONE = "0800 970 2070";
export const NCDV_PHONE_TEL = "tel:08009702070";
export const NCDV_TEXT_NUMBER = "60777";
export const NCDV_EMAIL = "office@ncdv.org.uk";
export const NCDV_GET_HELP_URL = "https://www.ncdv.org.uk/get-help/";
export const LEGAL_AID_CHECKER_URL = "https://www.gov.uk/check-legal-aid";
export const EMERGENCY_TEL = "tel:999";

export const getHelpCopy = {
  title: "Get help if you feel unsafe",
  intro:
    "If you feel unsafe, or a court order limits contact between you and the other parent, you can get free, confidential help. You stay in control of each step.",
  emergencyLabel: "If you are in danger now, call 999",
  emergencyLink: "Call 999",
  ncdvTitle: "National Centre for Domestic Violence (NCDV)",
  ncdvBody:
    "NCDV offers a free assessment and can help you apply for a protective order, such as a non-molestation order. NCDV does not charge to assess a case or to prepare a statement and court documents.",
  ncdvPhoneLabel: "Freephone 0800 970 2070",
  ncdvText: "Text \"NCDV\" to 60777 and they will call you back",
  ncdvEmailLabel: "Email office@ncdv.org.uk",
  ncdvSite: "NCDV get help page",
  legalAidTitle: "Legal aid",
  legalAidBody: "Check whether legal aid may be available to help pay for legal advice.",
  legalAidLink: "Check if you can get legal aid on gov.uk",
  cmsNote:
    "If paying each other directly does not feel right, the Child Maintenance Service can arrange child maintenance without sharing your location or personal information.",
  contactOnlyTitle: "Contact only through Collabor8",
  contactOnlyBody:
    "If a court order says contact should only happen through an app, messages and payment records in Collabor8 stay in one dated place. Recording this here is private. Your co-parent is not told.",
  nearOrderQuestion:
    "If there is a court order, or you are not sure, you can get free help from NCDV. Details are below.",
  afterReport:
    "If you are in danger now, call 999. For free help with legal protection, contact NCDV using the details below.",
  menuLabel: "Get help if you feel unsafe",
  pageTitle: "Get help if you feel unsafe - Collabor8",
} as const;

export const quickExitCopy = {
  label: "Quick exit",
  hint: "Leave this page quickly",
} as const;

/** Neutral page opened by Quick exit. A weather page does not look like a co-parenting app. */
export const QUICK_EXIT_URL = "https://www.bbc.co.uk/weather";
