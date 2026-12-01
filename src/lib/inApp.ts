/**
 * True when the site is running inside the Collabor8 mobile app's web view.
 * The app marks <html>/<body> with `c8-in-app`, adds `Collabor8App` to the user agent,
 * or opens the page with `?app=1` (kept for this tab so later navigations stay in-app).
 * Inside the app, Premium must not be priced or sold (App Store 3.1.3(b), Google Play).
 */
const IN_APP_SESSION_KEY = "c8-in-app";

/** Remember `?app=1` for this tab. Later pages in the web view often drop the query. */
const appParamRemembered = (): boolean => {
  try {
    if (new URLSearchParams(window.location.search).get("app") === "1") {
      if (sessionStorage.getItem(IN_APP_SESSION_KEY) !== "1") {
        sessionStorage.setItem(IN_APP_SESSION_KEY, "1");
      }
      return true;
    }
    return sessionStorage.getItem(IN_APP_SESSION_KEY) === "1";
  } catch {
    return false;
  }
};

export const isInApp = (): boolean => {
  if (typeof window === "undefined") return false;
  const remembered = appParamRemembered();
  if (typeof navigator !== "undefined" && navigator.userAgent.includes("Collabor8App")) return true;
  if (remembered) return true;
  const html = document.documentElement;
  const body = document.body;
  return !!(html?.classList.contains("c8-in-app") || body?.classList.contains("c8-in-app"));
};

/** Added to the user agent by app builds that sell Premium through Apple / Google in-app purchase (build 36+). */
export const IN_APP_PURCHASE_UA_MARKER = "C8IAP/1";
/** JavaScript channel the app listens on, and the message that opens its native Premium screen. */
export const NATIVE_PREMIUM_CHANNEL = "C8Premium";
export const OPEN_SUBSCRIPTION_MESSAGE = "open-subscription";

type NativeChannel = { postMessage?: (message: string) => void };

/**
 * True inside an app build with in-app purchase on that can open its native Premium screen.
 * Older app builds and the plain website return false and keep the neutral Premium line.
 */
export const canOpenNativePremium = (): boolean => {
  if (typeof window === "undefined" || !isInApp()) return false;
  if (typeof navigator === "undefined" || !navigator.userAgent.includes(IN_APP_PURCHASE_UA_MARKER)) return false;
  const channel = (window as unknown as Record<string, NativeChannel | undefined>)[NATIVE_PREMIUM_CHANNEL];
  return typeof channel?.postMessage === "function";
};

/** Asks the app to open its native Premium screen. Returns false when it can't. */
export const openNativePremium = (): boolean => {
  if (!canOpenNativePremium()) return false;
  try {
    (window as unknown as Record<string, NativeChannel>)[NATIVE_PREMIUM_CHANNEL].postMessage!(OPEN_SUBSCRIPTION_MESSAGE);
    return true;
  } catch {
    return false;
  }
};
