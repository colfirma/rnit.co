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

function appendVaryAccept(response: Response): Response {
  const existing = response.headers.get("Vary");
  const values = existing
    ? existing
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean)
    : [];

  if (values.some((v) => v.toLowerCase() === "accept")) {
    return response;
  }

  const headers = new Headers(response.headers);
  values.push("Accept");
  headers.set("Vary", values.join(", "));

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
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
            "Cache-Control": "public, max-age=300, s-maxage=3600",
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
            "Cache-Control": "public, max-age=300, s-maxage=3600",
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
          "Cache-Control": "public, max-age=300, s-maxage=3600",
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
    return appendVaryAccept(response);
  }

  return response;
});
