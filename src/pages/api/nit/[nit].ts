import type { APIRoute } from "astro";
import {
  CACHE_CONTROL_NO_STORE,
  CACHE_CONTROL_PUBLIC_FOUND,
  fetchCompanyCard,
} from "../../../lib/colfirmaClient";
import { isCompanyNit } from "../../../lib/nit";

export const prerender = false;

export const GET: APIRoute = async ({ params }) => {
  const nit = (params.nit ?? "").trim();

  if (!isCompanyNit(nit)) {
    return new Response(
      JSON.stringify({ error: "Solo se admiten NITs de persona jurídica." }),
      {
        status: 400,
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": CACHE_CONTROL_NO_STORE,
        },
      },
    );
  }

  const apiUrl =
    process.env.COLFIRMA_API_URL ?? import.meta.env.COLFIRMA_API_URL;
  const secret = process.env.RNIT_API_SECRET ?? import.meta.env.RNIT_API_SECRET;

  const result = await fetchCompanyCard(nit, { apiUrl, secret });

  if (result.kind === "found") {
    return new Response(JSON.stringify(result.data), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": CACHE_CONTROL_PUBLIC_FOUND,
      },
    });
  }

  if (result.kind === "not-found") {
    return new Response(JSON.stringify({ error: "Empresa no encontrada" }), {
      status: 404,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": CACHE_CONTROL_NO_STORE,
      },
    });
  }

  return new Response(
    JSON.stringify({ error: "Servicio temporalmente no disponible" }),
    {
      status: 503,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": CACHE_CONTROL_NO_STORE,
      },
    },
  );
};
