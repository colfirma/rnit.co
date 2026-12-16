import { getVerificationDigit } from "nit-verifier";

const DV_SEPARATOR = /[-\u2010-\u2015\u2212]/;
const MAX_NIT_DIGITS = 15;

export interface ParsedNitInput {
  digits: string;
  providedDv: string | null;
  dvMatches: boolean | null;
  calculatedDv: number;
  isCompany: boolean;
  formatted: string;
}

export function calculateVerificationDigit(digits: string): number {
  return getVerificationDigit(digits);
}

export function isCompanyNit(digits: string): boolean {
  return /^[89]\d{8}$/.test(digits);
}

export function groupDigits(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+$)/g, ".");
}

export function formatNit(digits: string, dv?: number | string): string {
  const digitValue = dv ?? calculateVerificationDigit(digits);
  return `${groupDigits(digits)}-${digitValue}`;
}

/**
 * Parses raw NIT strings like "890.903.938-8", "890903938-8",
 * glued 10-digit company NIT+DV ("8909039388"), or bare digits.
 */
export function parseNitInput(raw: string): ParsedNitInput | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const sepMatch = trimmed.match(
    new RegExp(`^(.+?)${DV_SEPARATOR.source}\\s*(\\d)\\s*$`),
  );

  let digits = "";
  let providedDv: string | null = null;

  if (sepMatch) {
    digits = sepMatch[1].replace(/\D/g, "");
    providedDv = sepMatch[2];
  } else {
    const rawDigits = trimmed.replace(/\D/g, "");
    if (rawDigits.length === 10 && isCompanyNit(rawDigits.slice(0, 9))) {
      digits = rawDigits.slice(0, 9);
      providedDv = rawDigits.slice(9);
    } else {
      digits = rawDigits;
    }
  }

  if (!digits || digits.length > MAX_NIT_DIGITS) {
    return null;
  }

  const calculatedDv = calculateVerificationDigit(digits);
  const dvMatches =
    providedDv !== null ? Number(providedDv) === calculatedDv : null;

  return {
    digits,
    providedDv,
    dvMatches,
    calculatedDv,
    isCompany: isCompanyNit(digits),
    formatted: formatNit(digits, calculatedDv),
  };
}
