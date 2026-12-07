/** Paths the Collabor8 SPA actually handles. Keep in sync with src/App.tsx. A test fails if a Route is missing. */
export const EXACT_ROUTES = Object.freeze([
  "/",
  "/splash",
  "/signup",
  "/signup/invited",
  "/request-access",
  "/login",
  "/check-email",
  "/delete-account",
  "/forgot-password",
  "/reset-password",
  "/auth/confirm",
  "/admin/confirm",
  "/post-signup",
  "/dashboard",
  "/maintenance",
  "/expenses",
  "/chat",
  "/benefits",
  "/documents",
  "/calendar",
  "/profile",
  "/cost-of-conflict",
  "/tax-and-benefits",
  "/communication-guide",
  "/settings",
  "/notifications",
  "/edit-payment",
  "/payment-history",
  "/manage-payments",
  "/coparent-bank-account",
  "/privacy",
  "/terms",
  "/premium",
  "/terms-of-service",
  "/terms-and-conditions",
  "/cookies",
  "/accessibility",
  "/faq",
  "/get-help",
  "/about",
  "/contact",
  "/families-change",
  "/podcast",
  "/resources",
  "/resources/what-does-child-maintenance-cover",
  "/resources/child-maintenance-agreement",
  "/resources/how-long-do-you-pay-child-maintenance",
  "/resources/finances-after-separation",
  "/resources/is-my-child-maintenance-fair",
  "/resources/parental-conflict-and-children",
  "/resources/talking-to-your-ex-about-money",
  "/resources/child-maintenance-guide",
  "/resources/child-maintenance-guide-app",
  "/resources/child-maintenance-guide/what-is-child-maintenance",
  "/resources/child-maintenance-guide/who-pays",
  "/resources/child-maintenance-guide/how-to-set-up-payments",
  "/resources/child-maintenance-guide/shared-expenses",
  "/resources/child-maintenance-guide/rights-and-responsibilities",
  "/resources/support-and-guidance",
  "/app/child-maintenance-calculator",
  "/child-maintenance-calculator",
  "/resources/financial-coparenting-tips",
  "/resources/lets-chat-tool",
  "/internal/solana-audit",
  "/safeguarding/check",
  "/safeguarding/report",
  "/dsl",
  "/admin",
  "/admin/login",
  "/admin/analytics",
  "/admin/monitoring",
  "/admin/setup",
  "/admin/access-requests",
]);

/** One extra path segment only, matching /dashboard/:tab, /statement/:type and /internal/solana-audit/:id. */
export const PREFIX_ROUTES = Object.freeze([
  "/dashboard/",
  "/statement/",
  "/internal/solana-audit/",
]);

const EXACT = new Set(EXACT_ROUTES);

const STATIC_EXT = /\.(?:js|mjs|css|map|png|jpe?g|gif|webp|svg|ico|xml|txt|json|webmanifest|woff2?|ttf|eot)$/i;

export const isStaticAsset = (pathname) => {
  if (pathname.startsWith("/assets/") || pathname.startsWith("/cdn-cgi/")) return true;
  const last = pathname.split("/").pop() || "";
  return STATIC_EXT.test(last);
};

export const canonicalPath = (pathname) => pathname.replace(/\/+$/, "") || "/";

export const isKnownPath = (pathname) => {
  const path = canonicalPath(pathname);
  if (EXACT.has(path) || isStaticAsset(path)) return true;
  for (const prefix of PREFIX_ROUTES) {
    if (!path.startsWith(prefix)) continue;
    const rest = path.slice(prefix.length);
    if (rest && !rest.includes("/")) return true;
  }
  return false;
};

export const NOT_FOUND_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Page not found | Collabor8</title>
    <meta name="robots" content="noindex, nofollow" />
    <meta name="description" content="This page is not on Collabor8. Go to the homepage, try the child maintenance calculator, or browse the resources." />
    <link rel="icon" href="/favicon.png" type="image/png" />
  </head>
  <body style="margin:0;font-family:system-ui,sans-serif;background:#faf8f3;color:#1a1a18;">
    <main style="max-width:36rem;margin:0 auto;padding:4rem 1.5rem;text-align:center;">
      <p style="margin:0 0 0.5rem;font-weight:600;">Collabor8</p>
      <h1 style="margin:0 0 1rem;font-size:2rem;font-weight:700;">Page not found</h1>
      <p style="margin:0 0 2rem;line-height:1.6;color:#3d3d38;">This page is not on Collabor8. You can go back to the homepage, try the child maintenance calculator, or browse the resources.</p>
      <p style="margin:0;line-height:2;">
        <a href="/" style="color:#1e6b5e;">Home</a><br />
        <a href="/child-maintenance-calculator" style="color:#1e6b5e;">Child maintenance calculator</a><br />
        <a href="/resources" style="color:#1e6b5e;">Resources</a>
      </p>
    </main>
  </body>
</html>
`;

export const notFoundResponse = () =>
  new Response(NOT_FOUND_HTML, {
    status: 404,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "x-robots-tag": "noindex, nofollow",
      "cache-control": "no-store",
    },
  });
