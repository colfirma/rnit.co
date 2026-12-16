import type { APIRoute } from "astro";
import {
  CACHE_CONTROL_NO_STORE,
  fetchCompanyCard,
  readColfirmaEnv,
} from "../../lib/colfirmaClient";
import { isCompanyNit } from "../../lib/nit";
import { renderCompanyOgPng } from "../../lib/ogCard";

export const prerender = false;

const CACHE_CONTROL_OG =
  "public, max-age=86400, s-maxage=604800, stale-while-revalidate=604800";

export const GET: APIRoute = async ({ params }) => {
  const nit = (params.nit ?? "").trim();
  if (!isCompanyNit(nit)) {
    return new Response("Not found", {
      status: 404,
      headers: { "Cache-Control": CACHE_CONTROL_NO_STORE },
    });
  }

  const { apiUrl, apiKey, ogUrl: proxyBaseUrl } = readColfirmaEnv();

  if (proxyBaseUrl) {
    const cleanBase = proxyBaseUrl.replace(/\/+$/, "");
    const upstream = await fetch(`${cleanBase}/${nit}.png`, {
      headers: apiKey ? { Authorization: `Bearer ${apiKey}` } : undefined,
      signal: AbortSignal.timeout(5000),
    });
    if (upstream.ok) {
      const bytes = await upstream.arrayBuffer();
      return new Response(bytes, {
        status: 200,
        headers: {
          "Content-Type": "image/png",
          "Cache-Control": CACHE_CONTROL_OG,
        },
      });
    }
  }

  const result = await fetchCompanyCard(nit, { apiUrl, apiKey });

  if (result.kind !== "found") {
    return new Response("Not found", {
      status: result.kind === "not-found" ? 404 : 503,
      headers: { "Cache-Control": CACHE_CONTROL_NO_STORE },
    });
  }

  const png = await renderCompanyOgPng(result.data);
  return new Response(new Uint8Array(png), {
    status: 200,
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": CACHE_CONTROL_OG,
    },
  });
};
