import { describe, expect, it } from "vitest";
import { type PdfTextItem, parseRutTextItems } from "./rutParser";

function item(str: string, x: number, y: number, width = 40): PdfTextItem {
  return { str, x, y, width, height: 10 };
}

function buildJuridicaItems(): PdfTextItem[] {
  return [
    item("DIAN - Registro Único Tributario", 60, 760, 200),
    item("Formulario 001", 420, 760, 90),
    item("5. Número de Identificación Tributaria (NIT)", 50, 690, 170),
    item("6. DV", 250, 690, 30),
    // Spaced single-digit boxes just like DIAN's real Form 001 PDF
    ..."890903938".split("").map((d, idx) => item(d, 55 + idx * 14, 672, 10)),
    item("8", 254, 672, 10),
    item("24. Tipo de contribuyente", 50, 620, 120),
    item("1 Persona jurídica", 55, 604, 90),
    item("35. Razón social", 50, 560, 100),
    item("BANCOLOMBIA S.A.", 55, 542, 150),
    item("36. Nombre comercial", 50, 515, 110),
    item("BANCOLOMBIA", 55, 498, 90),
    item("39. Departamento", 50, 470, 90),
    item("05 ANTIOQUIA", 55, 454, 90),
    item("40. Ciudad/Municipio", 210, 470, 100),
    item("001 MEDELLIN", 215, 454, 90),
    item("41. Dirección principal", 50, 425, 110),
    item("CR 48 26 85", 55, 408, 100),
    item("42. Correo electrónico", 50, 380, 110),
    item("notificaciones@bancolombia.com.co", 55, 364, 180),
    item("44. Teléfono 1", 340, 380, 70),
    ..."6044040000".split("").map((d, idx) => item(d, 345 + idx * 9, 364, 7)),
    item("46. Código", 50, 330, 60),
    ..."6412".split("").map((d, idx) => item(d, 55 + idx * 10, 314, 8)),
    item("48. Código", 190, 330, 60),
    ..."6422".split("").map((d, idx) => item(d, 195 + idx * 10, 314, 8)),
    item("53. Código", 50, 270, 60),
    item("05", 55, 252, 14),
    item("07", 80, 252, 14),
    item("48", 105, 252, 14),
    item("52", 130, 252, 14),
    item("Fecha de generación PDF: 2026-11-12 10:15:00", 50, 40, 220),
  ];
}

describe("rutParser", () => {
  it("parses a persona juridica RUT with spaced digits and CIIU enrichment", () => {
    const result = parseRutTextItems(
      buildJuridicaItems(),
      "rut-bancolombia.pdf",
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.data).toMatchObject({
      nit: "890903938",
      dv: "8",
      dvValid: true,
      formattedNit: "890.903.938-8",
      isCompany: true,
      taxpayerType: "juridica",
      name: "BANCOLOMBIA S.A.",
      tradeName: "BANCOLOMBIA",
      department: "ANTIOQUIA",
      city: "MEDELLIN",
      address: "CR 48 26 85",
      email: "notificaciones@bancolombia.com.co",
      phone: "6044040000",
      generatedAt: "2026-11-12",
      isDraft: false,
      isStale: false,
    });
    expect(result.data.primaryCiiu?.code).toBe("6412");
    expect(result.data.primaryCiiu?.description).toContain("Bancos");
    expect(result.data.secondaryCiiu?.code).toBe("6422");
    expect(result.data.responsibilities.map((r) => r.code)).toEqual([
      "05",
      "07",
      "48",
      "52",
    ]);
  });

  it("parses a persona natural RUT without marking it as a company", () => {
    const items: PdfTextItem[] = [
      item("DIAN - Registro Único Tributario", 60, 760, 200),
      item("Formulario 001", 420, 760, 90),
      item("5. Número de Identificación Tributaria (NIT)", 50, 690, 170),
      item("6. DV", 250, 690, 30),
      item("1020700123", 55, 672, 90),
      item("9", 254, 672, 10),
      item("24. Tipo de contribuyente", 50, 620, 120),
      item("2 Persona natural", 55, 604, 90),
      item("31. Primer apellido", 50, 560, 90),
      item("GOMEZ", 55, 542, 60),
      item("32. Segundo apellido", 180, 560, 90),
      item("PEREZ", 185, 542, 60),
      item("33. Primer nombre", 310, 560, 90),
      item("LAURA", 315, 542, 60),
      item("34. Otros nombres", 440, 560, 90),
      item("CAMILA", 445, 542, 60),
      item("46. Código", 50, 330, 60),
      item("0010", 55, 314, 30),
      item("EN TRÁMITE", 300, 720, 100),
    ];

    const result = parseRutTextItems(items, "rut-laura.pdf");
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.data.taxpayerType).toBe("natural");
    expect(result.data.isCompany).toBe(false);
    expect(result.data.name).toBe("LAURA CAMILA GOMEZ PEREZ");
    expect(result.data.primaryCiiu).toEqual({
      code: "0010",
      description: "Asalariados",
    });
    expect(result.data.isDraft).toBe(true);
  });

  it("rejects scanned PDFs and non-RUT PDFs clearly", () => {
    const scanned = parseRutTextItems([item("DIAN", 50, 700)], "scan.pdf");
    expect(scanned.ok).toBe(false);
    if (!scanned.ok) expect(scanned.error).toBe("scanned");

    const invoice = parseRutTextItems(
      [
        item(
          "Factura electrónica de venta No. FE-10293 emitida para servicios profesionales de consultoría empresarial en Colombia.",
          50,
          700,
          400,
        ),
      ],
      "factura.pdf",
    );
    expect(invoice.ok).toBe(false);
    if (!invoice.ok) expect(invoice.error).toBe("not_rut");
  });
});
