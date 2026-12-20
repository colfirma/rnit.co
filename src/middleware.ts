import { defineMiddleware } from "astro:middleware";
import {
  acceptsJson,
  acceptsMarkdown,
  normalizePathname,
  renderAboutMarkdown,
  renderAgentModeJson,
  renderAgentModeMarkdown,
  renderContactMarkdown,
  renderHomeMarkdown,
  renderNotFoundMarkdown,
  renderPrivacyMarkdown,
} from "./lib/agentContent";
import {
  CACHE_CONTROL_CONTENT_PAGE,
  withHtmlPageHeaders,
} from "./lib/pageHeaders";

const MARKDOWN_ROUTES: Record<string, () => string> = {
  "/": renderHomeMarkdown,
  "/about": renderAboutMarkdown,
  "/contact": renderContactMarkdown,
  "/privacy": renderPrivacyMarkdown,
};

const SKIP_PREFIXES = ["/api/", "/og/", "/_astro/"];
const SKIP_EXACT = new Set([
  "/favicon.svg",
  "/pdf.worker.min.mjs",
  "/robots.txt",
  "/sitemap.xml",
  "/llms.txt",
]);

function shouldSkip(pathname: string): boolean {
  if (SKIP_EXACT.has(pathname)) return true;
  return SKIP_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

export const onRequest = defineMiddleware(async (context, next) => {
  const rawPathname = context.url.pathname;
  if (shouldSkip(rawPathname)) {
    return next();
  }

  const method = context.request.method;
  const isReadMethod = method === "GET" || method === "HEAD";
  const pathname = normalizePathname(rawPathname);
  const accept = context.request.headers.get("accept");

  if (isReadMethod) {
    if (pathname === "/" && context.url.searchParams.get("mode") === "agent") {
      if (acceptsJson(accept)) {
        return new Response(method === "HEAD" ? null : renderAgentModeJson(), {
          status: 200,
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            Vary: "Accept",
            "Cache-Control": CACHE_CONTROL_CONTENT_PAGE,
          },
        });
      }

      return new Response(
        method === "HEAD" ? null : renderAgentModeMarkdown(),
        {
          status: 200,
          headers: {
            "Content-Type": "text/markdown; charset=utf-8",
            Vary: "Accept",
            "Cache-Control": CACHE_CONTROL_CONTENT_PAGE,
          },
        },
      );
    }

    const renderMarkdown = MARKDOWN_ROUTES[pathname];
    if (renderMarkdown && acceptsMarkdown(accept)) {
      return new Response(method === "HEAD" ? null : renderMarkdown(), {
        status: 200,
        headers: {
          "Content-Type": "text/markdown; charset=utf-8",
          Vary: "Accept",
          "Cache-Control": CACHE_CONTROL_CONTENT_PAGE,
        },
      });
    }
  }

  const response = await next();

  if (response.status === 404 && isReadMethod && acceptsMarkdown(accept)) {
    return new Response(
      method === "HEAD" ? null : renderNotFoundMarkdown(rawPathname),
      {
        status: 404,
        headers: {
          "Content-Type": "text/markdown; charset=utf-8",
          Vary: "Accept",
          "Cache-Control": "no-store",
        },
      },
    );
  }

  const contentType = response.headers.get("Content-Type") ?? "";
  if (contentType.includes("text/html")) {
    return withHtmlPageHeaders(response, {
      cacheable: isReadMethod && Object.hasOwn(MARKDOWN_ROUTES, pathname),
    });
  }

  return response;
});
