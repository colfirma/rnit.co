import type { ParsedRutData } from "./rutParser";

const HEADERS = [
  "NIT",
  "DV",
  "NIT con DV",
  "Tipo",
  "Razón social / Nombre",
  "Sigla",
  "Departamento",
  "Ciudad",
  "Dirección",
  "Correo",
  "Teléfono",
  "CIIU Principal",
  "Descripción CIIU Principal",
  "CIIU Secundario",
  "Responsabilidades",
  "Estado PDF",
  "Fecha generación",
  "Archivo",
];

function rowValues(rut: ParsedRutData): string[] {
  return [
    rut.nit,
    rut.dv,
    rut.formattedNit,
    rut.taxpayerType === "juridica"
      ? "Persona jurídica"
      : rut.taxpayerType === "natural"
        ? "Persona natural"
        : "No identificado",
    rut.name,
    rut.acronym ?? "",
    rut.department ?? "",
    rut.city ?? "",
    rut.address ?? "",
    rut.email ?? "",
    rut.phone ?? "",
    rut.primaryCiiu?.code ?? "",
    rut.primaryCiiu?.description ?? "",
    rut.secondaryCiiu?.code ?? "",
    rut.responsibilities.map((r) => `${r.code} ${r.label}`).join(" | "),
    rut.isDraft ? "EN TRÁMITE" : "VIGENTE",
    rut.generatedAt ?? "",
    rut.fileName,
  ];
}

function escapeCsvCell(value: string): string {
  const clean = value.replace(/\r?\n/g, " ").trim();
  if (/[",;\n]/.test(clean)) {
    return `"${clean.replace(/"/g, '""')}"`;
  }
  return clean;
}

function escapeTsvCell(value: string): string {
  return value.replace(/[\t\r\n]+/g, " ").trim();
}

export function rutsToTsv(ruts: ParsedRutData[]): string {
  const rows = [
    HEADERS.map(escapeTsvCell).join("\t"),
    ...ruts.map((rut) => rowValues(rut).map(escapeTsvCell).join("\t")),
  ];
  return rows.join("\n");
}

export function rutsToCsv(ruts: ParsedRutData[]): string {
  const rows = [
    HEADERS.map(escapeCsvCell).join(","),
    ...ruts.map((rut) => rowValues(rut).map(escapeCsvCell).join(",")),
  ];
  return `\uFEFF${rows.join("\n")}`;
}

export function rutsToJson(ruts: ParsedRutData[]): string {
  return JSON.stringify(ruts, null, 2);
}
