import { formatNit, isCompanyNit } from "./nit";

export interface CompanyActivity {
  code: string;
  description: string;
}

export interface CompanyCardData {
  nit: string;
  formattedNit: string;
  name: string;
  sigla: string | null;
  profilePath: string;
  location: string;
  sizeLabel: string | null;
  companyTypeLabel: string | null;
  registrationDateLabel: string | null;
  ageLabel: string | null;
  lastRenewalYear: number | null;
  status: {
    label: string;
    color: "green" | "yellow" | "red" | "gray";
  } | null;
  establishmentsLabel: string | null;
  economicActivities: CompanyActivity[];
  score: {
    value: number | null;
    level: string | null;
    badgeText: string;
    label: string;
    title: string;
    reasonsText: string;
  } | null;
  signals: {
    secop2ContractCount: number;
    isSecop2Provider: boolean;
    rntCount: number;
    dianTradeCount: number;
    hasFinancials: boolean;
  };
  publicWebsite: string | null;
}

export type FetchCompanyResult =
  | { kind: "found"; data: CompanyCardData }
  | { kind: "not-found" }
  | { kind: "unavailable"; status?: number };

export interface FetchCompanyOptions {
  apiUrl?: string;
  apiKey?: string;
  fetchImpl?: typeof fetch;
  bypassCache?: boolean;
}

function nonEmptyEnv(value: unknown): string | undefined {
  return typeof value === "string" ? value.trim() || undefined : undefined;
}

export function readColfirmaEnv() {
  const apiUrl =
    nonEmptyEnv(process.env.COLFIRMA_API_URL) ??
    nonEmptyEnv(import.meta.env.COLFIRMA_API_URL);
  const apiKey =
    nonEmptyEnv(process.env.RNIT_CO_API_KEY) ??
    nonEmptyEnv(import.meta.env.RNIT_CO_API_KEY);
  return { apiUrl, apiKey };
}

export function formatScoreValue(
  score: CompanyCardData["score"],
): string | null {
  if (!score || score.value === null) return null;
  return `${score.value}/100`;
}

interface RawSummaryFields {
  nit?: string;
  formattedNit?: string;
  name?: string;
  sigla?: string | null;
  profilePath?: string;
  location?: string;
  sizeLabel?: string | null;
  companyTypeLabel?: string | null;
  registrationDateLabel?: string | null;
  ageLabel?: string | null;
  lastRenewalYear?: number | null;
  status?: {
    label?: string;
    color?: "green" | "amber" | "yellow" | "red" | "gray";
  } | null;
  establishmentsLabel?: string | null;
  economicActivities?: Array<{ code?: string; description?: string }>;
  score?: {
    value?: number | null;
    level?: string | null;
    reading?: { kind?: string; level?: string; score?: number };
    label?: string;
    badgeText?: string;
    title?: string;
    reasonsText?: string;
  } | null;
}

interface RawColfirmaPreview extends RawSummaryFields {
  summary?: RawSummaryFields;
  signals?: {
    secop2ContractCount?: number;
    isSecop2Provider?: boolean;
    rntCount?: number;
    dianTradeCount?: number;
    hasFinancials?: boolean;
  };
  publicWebsite?: string | null;
}

const DEFAULT_API_URL = "https://colfirma.com";
const CACHE_TTL_MS = 5 * 60 * 1000;
const MAX_CACHE_ENTRIES = 500;
const REQUEST_TIMEOUT_MS = 5000;

const memoryCache = new Map<
  string,
  { expiresAt: number; data: CompanyCardData }
>();

export const CACHE_CONTROL_PUBLIC_FOUND =
  "public, max-age=300, s-maxage=86400, stale-while-revalidate=604800";
export const CACHE_CONTROL_NO_STORE = "no-store";

export function normalizeColfirmaPreview(
  nit: string,
  raw: RawColfirmaPreview,
): CompanyCardData | null {
  const s = raw.summary ?? raw;
  if (!s?.name) return null;

  const statusColor = s.status?.color;
  const normalizedStatus = s.status?.label
    ? {
        label: s.status.label,
        color:
          statusColor === "green" ||
          statusColor === "yellow" ||
          statusColor === "red" ||
          statusColor === "gray"
            ? statusColor
            : statusColor === "amber"
              ? ("yellow" as const)
              : ("gray" as const),
      }
    : null;

  return {
    nit: s.nit ?? nit,
    formattedNit: s.formattedNit ?? formatNit(nit),
    name: s.name,
    sigla: s.sigla ?? null,
    profilePath: s.profilePath ?? `/empresa/${nit}`,
    location: s.location ?? "Colombia",
    sizeLabel: s.sizeLabel ?? null,
    companyTypeLabel: s.companyTypeLabel ?? null,
    registrationDateLabel: s.registrationDateLabel ?? null,
    ageLabel: s.ageLabel ?? null,
    lastRenewalYear: s.lastRenewalYear ?? null,
    status: normalizedStatus,
    establishmentsLabel: s.establishmentsLabel ?? null,
    economicActivities: (s.economicActivities ?? [])
      .filter((a): a is { code: string; description: string } =>
        Boolean(a.code && a.description),
      )
      .map((a) => ({ code: a.code, description: a.description })),
    score: s.score?.badgeText
      ? {
          value: s.score.value ?? s.score.reading?.score ?? null,
          level: s.score.level ?? s.score.reading?.level ?? null,
          badgeText: s.score.badgeText,
          label: s.score.label ?? `Puntaje Colfirma ${s.score.badgeText}`,
          title: s.score.title ?? "Puntaje Colfirma",
          reasonsText: s.score.reasonsText ?? "",
        }
      : null,
    signals: {
      secop2ContractCount: raw.signals?.secop2ContractCount ?? 0,
      isSecop2Provider: Boolean(raw.signals?.isSecop2Provider),
      rntCount: raw.signals?.rntCount ?? 0,
      dianTradeCount: raw.signals?.dianTradeCount ?? 0,
      hasFinancials: Boolean(raw.signals?.hasFinancials),
    },
    publicWebsite: raw.publicWebsite ?? null,
  };
}

export async function fetchCompanyCard(
  nit: string,
  options: FetchCompanyOptions = {},
): Promise<FetchCompanyResult> {
  if (!isCompanyNit(nit)) {
    return { kind: "not-found" };
  }

  const baseUrl = (options.apiUrl?.trim() || DEFAULT_API_URL).replace(
    /\/+$/,
    "",
  );
  const apiKey = options.apiKey?.trim();
  const url = apiKey
    ? `${baseUrl}/api/internal/companies/${nit}?locale=es-CO`
    : `${baseUrl}/api/companies/${nit}/preview?locale=es-CO`;

  if (!options.bypassCache) {
    const cached = memoryCache.get(url);
    if (cached && cached.expiresAt > Date.now()) {
      return { kind: "found", data: cached.data };
    }
  }
  const headers: Record<string, string> = {
    Accept: "application/json",
    "User-Agent": "rnit.co/1.0",
  };
  if (apiKey) {
    headers.Authorization = `Bearer ${apiKey}`;
  }

  const fetchFn = options.fetchImpl ?? fetch;

  try {
    const response = await fetchFn(url, {
      headers,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (response.status === 404 || response.status === 400) {
      return { kind: "not-found" };
    }
    if (!response.ok) {
      return { kind: "unavailable", status: response.status };
    }

    const json = (await response.json()) as RawColfirmaPreview;
    const data = normalizeColfirmaPreview(nit, json);
    if (!data) {
      return { kind: "not-found" };
    }

    if (!options.bypassCache) {
      const now = Date.now();
      if (memoryCache.size >= MAX_CACHE_ENTRIES) {
        for (const [key, entry] of memoryCache) {
          if (entry.expiresAt <= now) {
            memoryCache.delete(key);
          }
        }
        if (memoryCache.size >= MAX_CACHE_ENTRIES) {
          const oldestKey = memoryCache.keys().next().value;
          if (oldestKey !== undefined) {
            memoryCache.delete(oldestKey);
          }
        }
      }
      memoryCache.set(url, {
        expiresAt: now + CACHE_TTL_MS,
        data,
      });
    }

    return { kind: "found", data };
  } catch {
    return { kind: "unavailable" };
  }
}

export function buildColfirmaProfileUrl(profilePath: string): string {
  const cleanPath = profilePath.startsWith("/")
    ? profilePath
    : `/${profilePath}`;
  return `https://colfirma.com${cleanPath}`;
}

export function buildColfirmaTaxCalendarUrl(nit: string): string {
  const url = new URL("https://colfirma.com/calendario-tributario");
  url.searchParams.set("nit", nit);
  return url.toString();
}

export function buildWhatsAppSummary(
  data: CompanyCardData,
  rnitUrl: string,
): string {
  const lines = [
    `*${data.name}*`,
    `NIT: ${data.formattedNit}`,
    data.status ? `Estado: ${data.status.label}` : null,
    data.location ? `Ciudad: ${data.location}` : null,
    data.economicActivities[0]
      ? `Actividad: ${data.economicActivities[0].code} · ${data.economicActivities[0].description}`
      : null,
    rnitUrl,
  ].filter((line): line is string => Boolean(line));

  return lines.join("\n");
}
