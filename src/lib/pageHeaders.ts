/**
 * Cache policy for the Markdown/JSON variants of the content pages. They
 * reference no other files, so browsers and shared caches may reuse them.
 */
export const CACHE_CONTROL_CONTENT_PAGE = "public, max-age=300, s-maxage=3600";

/**
 * Cache policy for the HTML of the content pages (/, /about, /contact,
 * /privacy). The HTML points at content-hashed /_astro/ files that a new
 * deploy stops serving, so a cached copy must be revalidated on every use,
 * the same policy Cloudflare gave these pages when they were static assets.
 */
export const CACHE_CONTROL_CONTENT_HTML = "public, max-age=0, must-revalidate";

function hasVaryAccept(headers: Headers): boolean {
  const vary = headers.get("Vary");
  if (!vary) return false;
  return vary
    .split(",")
    .map((v) => v.trim().toLowerCase())
    .some((v) => v === "accept" || v === "*");
}

/**
 * Adds `Vary: Accept` to an HTML response (the same URL can also return
 * Markdown) and, when `cacheable` is set and the page rendered successfully,
 * a Cache-Control that revalidates on every use. A Cache-Control set by the
 * page itself always wins.
 */
export function withHtmlPageHeaders(
  response: Response,
  { cacheable }: { cacheable: boolean },
): Response {
  const addVary = !hasVaryAccept(response.headers);
  const addCache =
    cacheable &&
    response.status === 200 &&
    !response.headers.has("Cache-Control");

  if (!addVary && !addCache) return response;

  const headers = new Headers(response.headers);
  if (addVary) headers.append("Vary", "Accept");
  if (addCache) headers.set("Cache-Control", CACHE_CONTROL_CONTENT_HTML);

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
