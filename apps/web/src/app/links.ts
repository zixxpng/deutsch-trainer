// Which hrefs go through the app router. Absolute URLs (https://…, mailto:, protocol-relative //host) and in-page
// anchors stay as they are; only app paths are resolved by TanStack Router (hash URLs in the single file).

const SCHEME = /^[a-z][a-z\d+.-]*:/i;

export function isAppHref(href: string): boolean {
  return !SCHEME.test(href) && !href.startsWith("//") && !href.startsWith("#");
}

/** React Aria's useHref: app paths through the router, everything else unchanged. */
export function resolveHref(href: string, toAppHref: (path: string) => string): string {
  return isAppHref(href) ? toAppHref(href) : href;
}
