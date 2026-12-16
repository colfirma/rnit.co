import type { APIRoute } from "astro";
import { renderHomeOgPng } from "../../lib/ogCard";

export const prerender = false;

const CACHE_CONTROL_OG =
  "public, max-age=86400, s-maxage=604800, stale-while-revalidate=604800";

export const GET: APIRoute = async () => {
  const png = await renderHomeOgPng();
  return new Response(new Uint8Array(png), {
    status: 200,
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": CACHE_CONTROL_OG,
    },
  });
};
