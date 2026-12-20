/**
 * Cache policy for the content pages (/, /about, /contact, /privacy) and their
 * Markdown variants. These pages are server-rendered so the middleware can
 * negotiate Markdown, but their HTML never changes between deploys, so
 * browsers and shared caches may reuse it. The short browser max-age keeps a
 * cached page from pointing at hashed /_astro/ assets of an old deploy for long.
 */
export const CACHE_CONTROL_CONTENT_PAGE = "public, max-age=300, s-maxage=3600";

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
 * a public Cache-Control. A Cache-Control set by the page itself always wins.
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
  if (addCache) headers.set("Cache-Control", CACHE_CONTROL_CONTENT_PAGE);

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
