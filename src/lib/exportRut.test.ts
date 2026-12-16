import { describe, expect, it } from "vitest";
import { rutsToCsv, rutsToJson, rutsToTsv } from "./exportRut";
import { SAMPLE_RUT_DATA } from "./rutParser";

describe("exportRut", () => {
  it("exports TSV with headers and tab-separated cells", () => {
    const tsv = rutsToTsv([SAMPLE_RUT_DATA]);
    const lines = tsv.split("\n");
    expect(lines).toHaveLength(2);
    expect(lines[0]).toContain("NIT\tDV\tNIT con DV");
    expect(lines[1]).toContain("890903938\t8\t890.903.938-8");
    expect(lines[1]).toContain("BANCOLOMBIA S.A.");
  });

  it("exports UTF-8 BOM CSV and escapes commas/quotes", () => {
    const csv = rutsToCsv([
      {
        ...SAMPLE_RUT_DATA,
        name: 'ACME "COLOMBIA", S.A.S.',
      },
    ]);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain('"ACME ""COLOMBIA"", S.A.S."');
  });

  it("exports valid JSON", () => {
    const parsed = JSON.parse(rutsToJson([SAMPLE_RUT_DATA]));
    expect(parsed[0].nit).toBe("890903938");
  });
});
