import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { VitePWA } from "vite-plugin-pwa";
import routeMeta from "./src/seo/routeMeta";
import { routeHeadPlugin } from "./scripts/routeHeadPlugin";

// https://vitejs.dev/config/
// Production must talk to the London project only. A build that picks up the old
// project (eycpkzbjylzzynkfggis) sends sign-in and password reset to the wrong database.
export const LIVE_SUPABASE_REF = "byrwtxdalhsmvktuzoya";

export function assertLiveSupabase(url: string | undefined): void {
  if (url !== `https://${LIVE_SUPABASE_REF}.supabase.co`) {
    throw new Error(
      `VITE_SUPABASE_URL must be https://${LIVE_SUPABASE_REF}.supabase.co for a production build (got ${url ? new URL(url).hostname : "nothing"}).`,
    );
  }
}

export default defineConfig(({ mode, command }) => {
  if (command === "build" && mode === "production") {
    assertLiveSupabase(process.env.VITE_SUPABASE_URL ?? loadEnv(mode, process.cwd(), "VITE_").VITE_SUPABASE_URL);
  }
  return {
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: null,
      filename: "sw.js",
      manifest: false,
      devOptions: { enabled: false },
      workbox: {
        navigateFallback: null,
        importScripts: ["/push-sw.js"],
        // Never precache HTML: stale pages point at old picture files that no longer exist.
        globPatterns: ["**/*.{js,css}"],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            urlPattern: ({ request }: { request: Request }) => request.mode === "navigate",
            handler: "NetworkFirst",
            options: { cacheName: "c8-pages" },
          },
          {
            urlPattern: ({ url, request }: { url: URL; request: Request }) =>
              url.origin === (globalThis as { location?: { origin: string } }).location?.origin &&
              ["script", "style", "worker"].includes(request.destination),
            handler: "CacheFirst",
            options: { cacheName: "c8-assets" },
          },
        ],
      },
    }),
    routeHeadPlugin(routeMeta),
  ].filter(Boolean),
  define: {
    // Buffer / global polyfill required by the Solana libraries
    global: "globalThis",
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      buffer: "buffer",
    },
  },
  optimizeDeps: {
    include: ["buffer"],
  },
};
});
