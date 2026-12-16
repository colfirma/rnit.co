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

  const { apiUrl, apiKey } = readColfirmaEnv();

  const result = await fetchCompanyCard(nit, { apiUrl, apiKey });

  if (result.kind !== "found") {
    const isNotFound = result.kind === "not-found";
    return new Response(isNotFound ? "Not found" : "Service unavailable", {
      status: isNotFound ? 404 : 503,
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
