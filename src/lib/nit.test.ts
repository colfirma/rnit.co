import { describe, expect, it } from "vitest";
import {
  calculateVerificationDigit,
  formatNit,
  isCompanyNit,
  parseNitInput,
} from "./nit";

describe("nit utilities", () => {
  it("calculates DIAN verification digits matching known Colombian companies", () => {
    expect(calculateVerificationDigit("890903938")).toBe(8);
    expect(calculateVerificationDigit("890900608")).toBe(9);
    expect(calculateVerificationDigit("860034313")).toBe(7);
  });

  it("formats NITs with dot grouping and verification digit", () => {
    expect(formatNit("890903938")).toBe("890.903.938-8");
    expect(formatNit("890900608", 9)).toBe("890.900.608-9");
  });

  it("identifies 9-digit company NITs starting with 8 or 9", () => {
    expect(isCompanyNit("890903938")).toBe(true);
    expect(isCompanyNit("900123456")).toBe(true);
    expect(isCompanyNit("1020700123")).toBe(false);
    expect(isCompanyNit("79123456")).toBe(false);
  });

  it("parses formatted, dashed, glued, and bare NIT inputs", () => {
    expect(parseNitInput("890.903.938-8")).toMatchObject({
      digits: "890903938",
      providedDv: "8",
      dvMatches: true,
      calculatedDv: 8,
      isCompany: true,
      formatted: "890.903.938-8",
    });

    expect(parseNitInput("8909039389")).toMatchObject({
      digits: "890903938",
      providedDv: "9",
      dvMatches: false,
      calculatedDv: 8,
      isCompany: true,
    });

    expect(parseNitInput("8909039388")).toMatchObject({
      digits: "890903938",
      providedDv: "8",
      dvMatches: true,
      calculatedDv: 8,
      isCompany: true,
    });

    expect(parseNitInput("1020700123")).toMatchObject({
      digits: "1020700123",
      providedDv: null,
      dvMatches: null,
      isCompany: false,
    });
  });

  it("returns null for empty or oversized inputs", () => {
    expect(parseNitInput("")).toBeNull();
    expect(parseNitInput("abc")).toBeNull();
    expect(parseNitInput("1234567890123456")).toBeNull();
  });
});
