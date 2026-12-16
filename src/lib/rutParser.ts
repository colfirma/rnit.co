import { ciiuDict as officialCiiuDict } from "ciiu-co/dict";
import {
  describeResponsibility,
  type ResponsibilityBadge,
} from "./dianResponsibilities";
import { calculateVerificationDigit, formatNit, isCompanyNit } from "./nit";

const NATURAL_PERSON_CIIU: Record<string, string> = {
  "0010": "Asalariados",
  "0020": "Pensionados",
  "0081": "Sin actividad económica, solo para personas naturales",
  "0082": "Personas Naturales Subsidiadas por Terceros",
  "0090": "Rentistas de Capital, solo para personas naturales",
};

const CIIU_DICT: Record<string, string> = {
  ...officialCiiuDict,
  ...NATURAL_PERSON_CIIU,
};

export interface PdfTextItem {
  str: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CiiuInfo {
  code: string;
  description: string | null;
}

export interface ParsedRutData {
  fileName: string;
  nit: string;
  dv: string;
  dvValid: boolean;
  formattedNit: string;
  isCompany: boolean;
  taxpayerType: "juridica" | "natural" | "unknown";
  name: string;
  tradeName: string | null;
  acronym: string | null;
  department: string | null;
  city: string | null;
  address: string | null;
  email: string | null;
  phone: string | null;
  primaryCiiu: CiiuInfo | null;
  secondaryCiiu: CiiuInfo | null;
  responsibilities: ResponsibilityBadge[];
  generatedAt: string | null;
  isDraft: boolean;
  isStale: boolean;
}

export type RutParseResult =
  | { ok: true; data: ParsedRutData }
  | {
      ok: false;
      fileName: string;
      error: "scanned" | "not_rut" | "invalid_pdf";
      message: string;
    };

export const SAMPLE_RUT_DATA: ParsedRutData = {
  fileName: "rut-ejemplo-bancolombia.pdf",
  nit: "890903938",
  dv: "8",
  dvValid: true,
  formattedNit: "890.903.938-8",
  isCompany: true,
  taxpayerType: "juridica",
  name: "BANCOLOMBIA S.A.",
  tradeName: "BANCOLOMBIA",
  acronym: null,
  department: "ANTIOQUIA",
  city: "MEDELLIN",
  address: "CR 48 26 85",
  email: "notificacionesjudiciales@bancolombia.com.co",
  phone: "6044040000",
  primaryCiiu: {
    code: "6412",
    description: CIIU_DICT["6412"] ?? "Bancos comerciales",
  },
  secondaryCiiu: {
    code: "6422",
    description: CIIU_DICT["6422"] ?? null,
  },
  responsibilities: [
    describeResponsibility("05"),
    describeResponsibility("07"),
    describeResponsibility("13"),
    describeResponsibility("14"),
    describeResponsibility("15"),
    describeResponsibility("48"),
    describeResponsibility("52"),
  ],
  generatedAt: "2026-11-12",
  isDraft: false,
  isStale: false,
};

interface TextLine {
  y: number;
  items: PdfTextItem[];
  text: string;
}

function normalizeForMatch(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function groupIntoLines(items: PdfTextItem[]): TextLine[] {
  const nonEmpty = items.filter((item) => item.str.trim().length > 0);
  const sorted = [...nonEmpty].sort((a, b) => b.y - a.y || a.x - b.x);
  const lines: TextLine[] = [];

  for (const item of sorted) {
    const last = lines[lines.length - 1];
    if (last && Math.abs(last.y - item.y) <= 4) {
      last.items.push(item);
    } else {
      lines.push({ y: item.y, items: [item], text: "" });
    }
  }

  for (const line of lines) {
    line.items.sort((a, b) => a.x - b.x);
    line.text = joinLineItems(line.items);
  }

  return lines;
}

function joinLineItems(items: PdfTextItem[]): string {
  if (items.length === 0) return "";
  let out = items[0].str.trim();
  for (let i = 1; i < items.length; i++) {
    const prev = items[i - 1];
    const curr = items[i];
    const prevRight = prev.x + prev.width;
    const gap = curr.x - prevRight;
    const currText = curr.str.trim();
    if (!currText) continue;

    // Single spaced characters inside digit grid boxes get joined tightly later;
    // keep a single space when gap is noticeable so label boundaries stay intact.
    if (gap > 2.5) {
      out += ` ${currText}`;
    } else {
      out += currText;
    }
  }
  return out.replace(/\s+/g, " ").trim();
}

interface AnchorMatch {
  item: PdfTextItem;
  line: TextLine;
}

function findAnchor(
  lines: TextLine[],
  pattern: RegExp,
  options?: { minY?: number; maxY?: number; minX?: number; maxX?: number },
): AnchorMatch | null {
  for (const line of lines) {
    if (options?.minY !== undefined && line.y < options.minY) continue;
    if (options?.maxY !== undefined && line.y > options.maxY) continue;

    for (const item of line.items) {
      if (options?.minX !== undefined && item.x < options.minX) continue;
      if (options?.maxX !== undefined && item.x > options.maxX) continue;
      if (pattern.test(normalizeForMatch(item.str))) {
        return { item, line };
      }
    }

    if (pattern.test(normalizeForMatch(line.text))) {
      const matchingItem =
        line.items.find(
          (i) =>
            (options?.minX === undefined || i.x >= options.minX) &&
            (options?.maxX === undefined || i.x <= options.maxX) &&
            /^\d{1,2}\./.test(i.str.trim()),
        ) ?? line.items[0];
      if (matchingItem) {
        return { item: matchingItem, line };
      }
    }
  }
  return null;
}

function readBoxBelow(
  lines: TextLine[],
  anchor: AnchorMatch | null,
  options: {
    xMinOffset?: number;
    xMaxOffset?: number;
    maxDrop?: number;
    minDrop?: number;
    stopAtNextLabel?: boolean;
  } = {},
): string {
  if (!anchor) return "";
  const xMin = anchor.item.x + (options.xMinOffset ?? -18);
  const nextSameRowLabel = anchor.line.items.find(
    (item) => item.x > anchor.item.x + 8 && /^\d{1,2}\./.test(item.str.trim()),
  );
  const defaultMax = anchor.item.x + (options.xMaxOffset ?? 220);
  const xMax = nextSameRowLabel
    ? Math.min(defaultMax, nextSameRowLabel.x - 4)
    : defaultMax;
  const minDrop = options.minDrop ?? 4;
  const maxDrop = options.maxDrop ?? 34;

  const collected: PdfTextItem[] = [];
  for (const line of lines) {
    const drop = anchor.item.y - line.y;
    if (drop < minDrop || drop > maxDrop) continue;

    const lineItems = line.items.filter(
      (i) => i.x >= xMin && i.x <= xMax && i.str.trim().length > 0,
    );
    if (lineItems.length === 0) continue;

    if (
      options.stopAtNextLabel !== false &&
      lineItems.some((i) =>
        /^\d{1,2}\.\s*[A-ZÁÉÍÓÚÑa-záéíóúñ]/.test(i.str.trim()),
      )
    ) {
      break;
    }
    collected.push(...lineItems);
  }

  if (collected.length === 0) return "";
  const grouped = groupIntoLines(collected);
  return grouped
    .map((l) => l.text)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractCompactDigits(raw: string): string {
  return raw.replace(/\D/g, "");
}

function parseGeneratedDate(fullText: string): {
  generatedAt: string | null;
  isStale: boolean;
} {
  const isoMatch = fullText.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
  const slashMatch = fullText.match(/\b(\d{2})\/(\d{2})\/(20\d{2})\b/);

  let iso: string | null = null;
  if (isoMatch) {
    iso = isoMatch[1];
  } else if (slashMatch) {
    iso = `${slashMatch[3]}-${slashMatch[2]}-${slashMatch[1]}`;
  }

  if (!iso) return { generatedAt: null, isStale: false };

  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return { generatedAt: iso, isStale: false };

  const ageMs = Date.now() - parsed;
  const oneYearMs = 365 * 24 * 60 * 60 * 1000;
  return { generatedAt: iso, isStale: ageMs > oneYearMs };
}

function lookupCiiu(rawCode: string): CiiuInfo | null {
  const digits = extractCompactDigits(rawCode).slice(0, 4);
  if (!/^\d{4}$/.test(digits)) return null;
  return {
    code: digits,
    description: CIIU_DICT[digits] ?? null,
  };
}

function extractResponsibilities(
  lines: TextLine[],
  anchor: AnchorMatch | null,
  fullText: string,
): ResponsibilityBadge[] {
  const codes = new Set<string>();

  if (anchor) {
    const zoneItems = lines
      .filter((l) => anchor.item.y - l.y >= 4 && anchor.item.y - l.y <= 140)
      .flatMap((l) => l.items)
      .filter((i) => i.x >= anchor.item.x - 20);

    const zoneText = zoneItems.map((i) => i.str).join(" ");
    for (const match of zoneText.matchAll(/\b(\d{2})\b/g)) {
      codes.add(match[1]);
    }
  } else {
    const fallbackSection = fullText.match(
      /53\.\s*C[óo]digo[\s\S]{0,400}/i,
    )?.[0];
    if (fallbackSection) {
      for (const match of fallbackSection.matchAll(/\b(\d{2})\b/g)) {
        codes.add(match[1]);
      }
    }
  }

  return [...codes]
    .filter((code) => code !== "53")
    .sort((a, b) => a.localeCompare(b))
    .map((code) => describeResponsibility(code));
}

export function parseRutTextItems(
  items: PdfTextItem[],
  fileName: string,
): RutParseResult {
  const lines = groupIntoLines(items);
  const fullText = lines.map((l) => l.text).join("\n");
  const compactChars = fullText.replace(/\s+/g, "");

  if (compactChars.length < 80) {
    return {
      ok: false,
      fileName,
      error: "scanned",
      message:
        "Este PDF parece ser una imagen escaneada sin texto seleccionable. Descarga el PDF original desde la DIAN.",
    };
  }

  const normalizedAll = normalizeForMatch(fullText);
  const looksLikeRut =
    normalizedAll.includes("registro unico tributario") ||
    (normalizedAll.includes("dian") &&
      (normalizedAll.includes("numero de identificacion tributaria") ||
        normalizedAll.includes("razon social") ||
        normalizedAll.includes("formulario")));

  if (!looksLikeRut) {
    return {
      ok: false,
      fileName,
      error: "not_rut",
      message: "Este archivo no parece ser un RUT (Formulario 001 de la DIAN).",
    };
  }

  // Casilla 5 (NIT) & Casilla 6 (DV)
  const nitAnchor = findAnchor(
    lines,
    /^5\.\s*numero de identificacion tributaria|identificacion tributaria \(nit\)/,
  );
  const dvAnchor = findAnchor(lines, /^6\.\s*dv\b/);

  const rawNitText = readBoxBelow(lines, nitAnchor, {
    xMinOffset: -12,
    xMaxOffset: 175,
    maxDrop: 32,
  });
  let nit = extractCompactDigits(rawNitText);

  const rawDvText = readBoxBelow(lines, dvAnchor, {
    xMinOffset: -10,
    xMaxOffset: 36,
    maxDrop: 32,
  });
  let dv = extractCompactDigits(rawDvText).slice(0, 1);

  if (!nit) {
    const nitFallback = fullText.match(/(\d[\d\s]{5,14}\d)/);
    if (nitFallback) {
      nit = extractCompactDigits(nitFallback[1]);
    }
  }

  if (!nit) {
    return {
      ok: false,
      fileName,
      error: "not_rut",
      message:
        "No pudimos encontrar el NIT en este documento. Asegúrate de subir un RUT vigente en PDF.",
    };
  }

  const calculatedDv = calculateVerificationDigit(nit);
  if (!dv) {
    dv = String(calculatedDv);
  }
  const dvValid = Number(dv) === calculatedDv;

  // Casilla 24: Tipo de contribuyente
  const typeAnchor = findAnchor(lines, /^24\.\s*tipo de contribuyente/);
  const typeText = normalizeForMatch(
    readBoxBelow(lines, typeAnchor, { xMaxOffset: 240, maxDrop: 30 }),
  );

  // Razón social (35) vs Persona natural (31-34)
  const razonAnchor = findAnchor(lines, /^35\.\s*razon social/);
  const tradeAnchor = findAnchor(lines, /^36\.\s*nombre comercial/);
  const acronymAnchor = findAnchor(lines, /^37\.\s*sigla/);

  const razonSocial = readBoxBelow(lines, razonAnchor, {
    xMaxOffset: 420,
    maxDrop: 32,
  });

  const lastName1 = readBoxBelow(
    lines,
    findAnchor(lines, /^31\.\s*primer apellido/),
    { xMaxOffset: 140, maxDrop: 30 },
  );
  const lastName2 = readBoxBelow(
    lines,
    findAnchor(lines, /^32\.\s*segundo apellido/),
    { xMaxOffset: 140, maxDrop: 30 },
  );
  const firstName1 = readBoxBelow(
    lines,
    findAnchor(lines, /^33\.\s*primer nombre/),
    { xMaxOffset: 140, maxDrop: 30 },
  );
  const otherNames = readBoxBelow(
    lines,
    findAnchor(lines, /^34\.\s*otros nombres/),
    { xMaxOffset: 140, maxDrop: 30 },
  );

  const naturalFullName = [firstName1, otherNames, lastName1, lastName2]
    .filter(Boolean)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();

  let taxpayerType: "juridica" | "natural" | "unknown" = "unknown";
  if (typeText.includes("juridica") || typeText.startsWith("1")) {
    taxpayerType = "juridica";
  } else if (typeText.includes("natural") || typeText.startsWith("2")) {
    taxpayerType = "natural";
  } else if (razonSocial && isCompanyNit(nit)) {
    taxpayerType = "juridica";
  } else if (naturalFullName) {
    taxpayerType = "natural";
  } else if (isCompanyNit(nit)) {
    taxpayerType = "juridica";
  }

  const name =
    taxpayerType === "natural"
      ? naturalFullName || razonSocial || "Persona natural"
      : razonSocial || naturalFullName || `Empresa NIT ${nit}`;

  const tradeName =
    readBoxBelow(lines, tradeAnchor, { xMaxOffset: 240, maxDrop: 30 }) || null;
  const acronym =
    readBoxBelow(lines, acronymAnchor, { xMaxOffset: 120, maxDrop: 30 }) ||
    null;

  // Ubicación (39, 40, 41)
  const deptAnchor = findAnchor(lines, /^39\.\s*departamento/);
  const cityAnchor = findAnchor(lines, /^40\.\s*ciudad/);
  const addrAnchor = findAnchor(lines, /^41\.\s*direccion principal/);

  const department =
    readBoxBelow(lines, deptAnchor, { xMaxOffset: 150, maxDrop: 30 })
      .replace(/^\d+\s+/, "")
      .trim() || null;
  const city =
    readBoxBelow(lines, cityAnchor, { xMaxOffset: 170, maxDrop: 30 })
      .replace(/^\d+\s+/, "")
      .trim() || null;
  const address =
    readBoxBelow(lines, addrAnchor, { xMaxOffset: 380, maxDrop: 32 }) || null;

  // Correo (42) y teléfono (44)
  const emailAnchor = findAnchor(lines, /^42\.\s*correo electronico/);
  const rawEmailZone = readBoxBelow(lines, emailAnchor, {
    xMaxOffset: 280,
    maxDrop: 30,
  });
  const emailMatch =
    rawEmailZone.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i) ??
    fullText.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  const email = emailMatch ? emailMatch[0].toLowerCase() : null;

  const phoneAnchor = findAnchor(lines, /^44\.\s*telefono 1/);
  const rawPhone = readBoxBelow(lines, phoneAnchor, {
    xMaxOffset: 140,
    maxDrop: 30,
  });
  const phoneDigits = extractCompactDigits(rawPhone);
  const phone = phoneDigits.length >= 7 ? phoneDigits : null;

  // Actividades económicas (46, 48)
  const primaryCiiuAnchor = findAnchor(lines, /^46\.\s*codigo\b/);
  const secondaryCiiuAnchor = findAnchor(lines, /^48\.\s*codigo\b/);

  const primaryCiiu = lookupCiiu(
    readBoxBelow(lines, primaryCiiuAnchor, { xMaxOffset: 90, maxDrop: 30 }),
  );
  const secondaryCiiu = lookupCiiu(
    readBoxBelow(lines, secondaryCiiuAnchor, { xMaxOffset: 90, maxDrop: 30 }),
  );

  // Responsabilidades (53)
  const respAnchor = findAnchor(
    lines,
    /^53\.\s*codigo|responsabilidades,\s*calidades/,
  );
  const responsibilities = extractResponsibilities(lines, respAnchor, fullText);

  const isDraft = /\bEN\s+TR[ÁA]MITE\b|\bBORRADOR\b/i.test(fullText);
  const { generatedAt, isStale } = parseGeneratedDate(fullText);

  return {
    ok: true,
    data: {
      fileName,
      nit,
      dv,
      dvValid,
      formattedNit: formatNit(nit, dv),
      isCompany: isCompanyNit(nit),
      taxpayerType,
      name,
      tradeName,
      acronym,
      department,
      city,
      address,
      email,
      phone,
      primaryCiiu,
      secondaryCiiu,
      responsibilities,
      generatedAt,
      isDraft,
      isStale,
    },
  };
}

let workerConfigured = false;

export async function parseRutPdfFile(file: File): Promise<RutParseResult> {
  try {
    const pdfjs = await import("pdfjs-dist");
    if (!workerConfigured) {
      pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
      workerConfigured = true;
    }

    const buffer = await file.arrayBuffer();
    const loadingTask = pdfjs.getDocument({ data: new Uint8Array(buffer) });
    const pdf = await loadingTask.promise;

    if (pdf.numPages < 1) {
      return {
        ok: false,
        fileName: file.name,
        error: "invalid_pdf",
        message: "El archivo PDF está vacío.",
      };
    }

    const page = await pdf.getPage(1);
    const content = await page.getTextContent();
    const items: PdfTextItem[] = [];

    for (const rawItem of content.items) {
      if (!("str" in rawItem) || typeof rawItem.str !== "string") continue;
      const transform = rawItem.transform as number[];
      items.push({
        str: rawItem.str,
        x: transform[4] ?? 0,
        y: transform[5] ?? 0,
        width: rawItem.width ?? 0,
        height: rawItem.height ?? 0,
      });
    }

    return parseRutTextItems(items, file.name);
  } catch {
    return {
      ok: false,
      fileName: file.name,
      error: "invalid_pdf",
      message:
        "No pudimos abrir este PDF. Verifica que no esté dañado ni protegido con contraseña.",
    };
  }
}
