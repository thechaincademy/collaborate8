import { handlePodcastEpisodes } from "./podcast-feed.js";
import { isKnownPath, notFoundResponse } from "./knownRoutes.js";

// Deployed from a folder with this file as worker.js next to podcast-feed.js and the built site (see web-wrangler.jsonc).
const APEX = "collaborate8.com";

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // www and any other alias go to the apex domain, path and query kept.
    if (url.hostname === "www." + APEX) {
      url.hostname = APEX;
      return Response.redirect(url.toString(), 301);
    }

    // One URL per page: the canonical tags and the sitemap have no trailing slash, so /page/ goes to /page.
    if (url.pathname.length > 1 && url.pathname.endsWith("/") && (request.method === "GET" || request.method === "HEAD")) {
      url.pathname = url.pathname.replace(/\/+$/, "") || "/";
      return Response.redirect(url.toString(), 301);
    }

    if (url.pathname === "/api/podcast-episodes" && request.method === "GET") {
      return handlePodcastEpisodes(request, ctx);
    }

    // Unknown paths must not fall through to the homepage SPA (that looked like a real page to Google).
    if ((request.method === "GET" || request.method === "HEAD") && !isKnownPath(url.pathname)) {
      const missing = notFoundResponse();
      if (request.method === "HEAD") return new Response(null, { status: 404, headers: missing.headers });
      if (url.hostname.endsWith(".workers.dev")) {
        const headers = new Headers(missing.headers);
        headers.set("X-Robots-Tag", "noindex, nofollow");
        return new Response(missing.body, { status: 404, headers });
      }
      return missing;
    }

    const res = await env.ASSETS.fetch(request);
    if (url.hostname.endsWith(".workers.dev")) {
      // Pre-launch check URL only: keep it out of search results.
      const headers = new Headers(res.headers);
      headers.set("X-Robots-Tag", "noindex");
      return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
    }
    return res;
  },
};
