import { describe, expect, it, vi } from "vitest";
import {
  buildColfirmaProfileUrl,
  buildWhatsAppSummary,
  fetchCompanyCard,
  normalizeColfirmaPreview,
} from "./colfirmaClient";

const SAMPLE_PREVIEW = {
  summary: {
    nit: "890903938",
    formattedNit: "890.903.938-8",
    name: "BANCOLOMBIA S.A.",
    sigla: null,
    profilePath: "/empresa/bancolombia-890903938",
    location: "MEDELLIN, ANTIOQUIA",
    sizeLabel: "Grande",
    companyTypeLabel: "Sociedad Comercial",
    registrationDateLabel: "22 de noviembre de 1984",
    ageLabel: "42 años",
    lastRenewalYear: 2026,
    status: { label: "Activa · Al día", color: "green" as const },
    establishmentsLabel: "553 establecimientos activos",
    economicActivities: [{ code: "6412", description: "Bancos comerciales" }],
    score: {
      reading: { kind: "scored", level: "consolidated", score: 97 },
      label: "Puntaje Colfirma 97 de 100",
      badgeText: "97",
      title: "Puntaje Colfirma",
      reasonsText: "Renovó en 2026",
    },
  },
  contact: { kind: "signin", teaser: ["3 correos", "5 teléfonos"] },
  signals: {
    secop2ContractCount: 227,
    isSecop2Provider: true,
    rntCount: 0,
    dianTradeCount: 18,
    hasFinancials: false,
  },
  publicWebsite: null,
};

const SAMPLE_FLAT_SNAPSHOT = {
  nit: "890903938",
  formattedNit: "890.903.938-8",
  name: "BANCOLOMBIA S.A.",
  sigla: null,
  profilePath: "/empresa/bancolombia-890903938",
  location: "MEDELLIN, ANTIOQUIA",
  sizeLabel: "Grande",
  companyTypeLabel: "Sociedad Comercial",
  registrationDateLabel: "22 de noviembre de 1984",
  ageLabel: "42 años",
  lastRenewalYear: 2026,
  status: { label: "Activa · Renovación atrasada", color: "amber" as const },
  establishmentsLabel: "553 establecimientos activos",
  economicActivities: [{ code: "6412", description: "Bancos comerciales" }],
  score: {
    value: 97,
    level: "consolidated",
    badgeText: "97",
    label: "Puntaje Colfirma 97 de 100",
    title: "Puntaje Colfirma",
    reasonsText: "Renovó en 2026",
  },
  signals: {
    secop2ContractCount: 227,
    isSecop2Provider: true,
    rntCount: 0,
    dianTradeCount: 18,
    hasFinancials: false,
  },
  publicWebsite: null,
};

describe("colfirmaClient", () => {
  it("normalizes legacy nested preview payloads and generates referral URLs", () => {
    const data = normalizeColfirmaPreview("890903938", SAMPLE_PREVIEW);
    expect(data).not.toBeNull();
    expect(data?.name).toBe("BANCOLOMBIA S.A.");
    expect(data?.score?.badgeText).toBe("97");
    expect(data?.score?.value).toBe(97);
    expect(buildColfirmaProfileUrl(data?.profilePath ?? "")).toBe(
      "https://colfirma.com/empresa/bancolombia-890903938",
    );
  });

  it("normalizes flat PublicCompanySnapshot payloads and maps amber status to yellow", () => {
    const scored = normalizeColfirmaPreview("890903938", SAMPLE_FLAT_SNAPSHOT);
    expect(scored).not.toBeNull();
    expect(scored?.status).toEqual({
      label: "Activa · Renovación atrasada",
      color: "yellow",
    });
    expect(scored?.score).toEqual({
      value: 97,
      level: "consolidated",
      badgeText: "97",
      label: "Puntaje Colfirma 97 de 100",
      title: "Puntaje Colfirma",
      reasonsText: "Renovó en 2026",
    });
    expect(scored?.contactTeaser).toEqual([]);

    const unscored = normalizeColfirmaPreview("890903938", {
      ...SAMPLE_FLAT_SNAPSHOT,
      score: {
        value: null,
        level: null,
        badgeText: "Atrasada",
        label: "Puntaje Colfirma · Renovación atrasada",
        title: "Puntaje Colfirma",
        reasonsText: "Renovación atrasada",
      },
    });
    expect(unscored?.score?.value).toBeNull();
    expect(unscored?.score?.level).toBeNull();
    expect(unscored?.score?.badgeText).toBe("Atrasada");
  });

  it("never queries upstream for personal cedulas", async () => {
    const mockFetch = vi.fn();
    const res = await fetchCompanyCard("1020700123", {
      fetchImpl: mockFetch as unknown as typeof fetch,
      bypassCache: true,
    });
    expect(res).toEqual({ kind: "not-found" });
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("uses /api/internal/companies/[nit] with Bearer auth when apiKey is set", async () => {
    const mockFetch = vi.fn(
      async () =>
        new Response(JSON.stringify(SAMPLE_PREVIEW), {
          status: 200,
        }),
    );
    const res = await fetchCompanyCard("890903938", {
      apiKey: "rnit-secret",
      bypassCache: true,
      fetchImpl: mockFetch as unknown as typeof fetch,
    });
    expect(res.kind).toBe("found");
    expect(mockFetch).toHaveBeenCalledWith(
      "https://colfirma.com/api/internal/companies/890903938?locale=es-CO",
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: "Bearer rnit-secret",
        }),
      }),
    );
  });

  it("falls back to /api/companies/[nit]/preview when apiKey is unset", async () => {
    const mockFetch = vi.fn(
      async () =>
        new Response(JSON.stringify(SAMPLE_PREVIEW), {
          status: 200,
        }),
    );
    const res = await fetchCompanyCard("890903938", {
      bypassCache: true,
      fetchImpl: mockFetch as unknown as typeof fetch,
    });
    expect(res.kind).toBe("found");
    expect(mockFetch).toHaveBeenCalledWith(
      "https://colfirma.com/api/companies/890903938/preview?locale=es-CO",
      expect.any(Object),
    );
  });

  it("handles 200, 404, and upstream failures cleanly", async () => {
    const foundRes = await fetchCompanyCard("890903938", {
      bypassCache: true,
      fetchImpl: (async () =>
        new Response(JSON.stringify(SAMPLE_PREVIEW), {
          status: 200,
        })) as typeof fetch,
    });
    expect(foundRes.kind).toBe("found");

    const missingRes = await fetchCompanyCard("890999999", {
      bypassCache: true,
      fetchImpl: (async () =>
        new Response(null, { status: 404 })) as typeof fetch,
    });
    expect(missingRes).toEqual({ kind: "not-found" });

    const errorRes = await fetchCompanyCard("890900608", {
      bypassCache: true,
      fetchImpl: (async () =>
        new Response(null, { status: 503 })) as typeof fetch,
    });
    expect(errorRes).toEqual({ kind: "unavailable", status: 503 });
  });

  it("builds a concise WhatsApp summary", () => {
    const data = normalizeColfirmaPreview("890903938", SAMPLE_PREVIEW);
    expect(data).not.toBeNull();
    if (!data) return;
    const text = buildWhatsAppSummary(data, "https://rnit.co/890903938");
    expect(text).toContain("*BANCOLOMBIA S.A.*");
    expect(text).toContain("NIT: 890.903.938-8");
    expect(text).toContain("https://rnit.co/890903938");
  });
});
