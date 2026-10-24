// PWA settings shared by the web and single-file builds (WS-01, task 1.8): theme colours read from the design
// tokens, the web app manifest, the service worker's precache and the <head> tags for icons and theme colour.

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Plugin } from "vite";
import type { ManifestOptions, VitePWAOptions } from "vite-plugin-pwa";

const tokensCss = readFileSync(resolve(import.meta.dirname, "../../packages/ui/src/styles/tokens.css"), "utf8");

/** A colour token in the light theme (the @theme block) or in the dark palette (`:root[data-theme="dark"]`). */
export function tokenColor(name: string, theme: "light" | "dark" = "light", css = tokensCss): string {
  const scope = theme === "light" ? css : css.slice(css.indexOf(':root[data-theme="dark"]'));
  const match = new RegExp(`--color-${name}:\\s*(#[0-9a-fA-F]{6})\\s*;`).exec(scope);
  if (!match?.[1]) throw new Error(`Token --color-${name} (${theme}) not found in tokens.css`);
  return match[1];
}

export const themeColors = { light: tokenColor("bg", "light"), dark: tokenColor("bg", "dark") };

export const APP_NAME = "Deutsch-Trainer";
export const APP_DESCRIPTION = "Adaptiver Deutsch-Trainer für die Niveaus A1–C1";

export const manifest: Partial<ManifestOptions> = {
  id: "./",
  name: APP_NAME,
  short_name: APP_NAME,
  description: APP_DESCRIPTION,
  lang: "de",
  dir: "ltr",
  start_url: "./",
  scope: "./",
  display: "standalone",
  orientation: "any",
  categories: ["education"],
  theme_color: themeColors.light,
  background_color: themeColors.light,
  icons: [
    { src: "icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
    { src: "icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    { src: "icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
  ],
};

/**
 * What the service worker precaches so the installed app works offline after the first visit: the app shell
 * (JS, CSS, HTML), the self-hosted fonts, the icons and the course content chunks that WS-02's compiler writes to
 * public/content/ (JSON). Daily articles, videos and AI calls stay online-only by design.
 */
export const workbox: VitePWAOptions["workbox"] = {
  globPatterns: ["**/*.{js,css,html,woff2,svg,png,webp,webmanifest}", "content/**/*.json"],
  navigateFallback: "index.html",
  navigateFallbackDenylist: [/^\/content\//, /\/[^/?]+\.[^/]+$/],
  cleanupOutdatedCaches: true,
  clientsClaim: true,
  // Prompt-based updates: the new worker waits until the learner presses "Neu laden" (never mid-exercise).
  skipWaiting: false,
  maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
};

/** Head tags from the tokens: theme colour per scheme (status bar, title bar), icons and iOS install hints. */
export function headTags({ icons }: { icons: "files" | "inline" }): Plugin {
  let base = "/";
  const inlineFavicon = () =>
    `data:image/svg+xml,${encodeURIComponent(readFileSync(resolve(import.meta.dirname, "public/icons/favicon.svg"), "utf8"))}`;
  return {
    name: "dt-head-tags",
    configResolved(config) {
      base = config.base;
    },
    transformIndexHtml: () => {
      const tag = (name: "meta" | "link", attrs: Record<string, string>) =>
        ({ tag: name, attrs, injectTo: "head" }) as const;
      return [
        tag("meta", { name: "theme-color", content: themeColors.light, media: "(prefers-color-scheme: light)" }),
        tag("meta", { name: "theme-color", content: themeColors.dark, media: "(prefers-color-scheme: dark)" }),
        tag("link", {
          rel: "icon",
          type: "image/svg+xml",
          href: icons === "files" ? `${base}icons/favicon.svg` : inlineFavicon(),
        }),
        ...(icons === "files"
          ? [
              tag("link", { rel: "apple-touch-icon", href: `${base}icons/apple-touch-icon-180.png` }),
              tag("meta", { name: "apple-mobile-web-app-title", content: APP_NAME }),
              tag("meta", { name: "mobile-web-app-capable", content: "yes" }),
              tag("meta", { name: "apple-mobile-web-app-status-bar-style", content: "default" }),
            ]
          : []),
      ];
    },
  };
}
