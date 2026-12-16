import {
  AlertTriangle,
  CheckCircle2,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Lock,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { type ChangeEvent, type DragEvent, useRef, useState } from "react";
import {
  buildColfirmaProfileUrl,
  type CompanyCardData,
  formatScoreValue,
} from "../lib/colfirmaClient";
import { rutsToCsv, rutsToJson, rutsToTsv } from "../lib/exportRut";
import {
  type ParsedRutData,
  parseRutPdfFile,
  type RutParseResult,
  SAMPLE_RUT_DATA,
} from "../lib/rutParser";
import { CopyButton } from "./CopyButton";

interface ParseErrorItem {
  id: string;
  fileName: string;
  message: string;
}

interface RutRowItem {
  id: string;
  data: ParsedRutData;
}

type CompanyLookupState =
  | { status: "loading" }
  | { status: "found"; data: CompanyCardData }
  | { status: "not-found" }
  | { status: "error" };

export function RutReader() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [ruts, setRuts] = useState<RutRowItem[]>([]);
  const [errors, setErrors] = useState<ParseErrorItem[]>([]);
  const [viewMode, setViewMode] = useState<"card" | "table">("card");
  const [lookups, setLookups] = useState<Record<string, CompanyLookupState>>(
    {},
  );

  async function lookupCompanyStatus(nit: string) {
    setLookups((prev) => ({ ...prev, [nit]: { status: "loading" } }));
    try {
      const response = await fetch(`/api/nit/${nit}`);
      if (response.status === 404) {
        setLookups((prev) => ({ ...prev, [nit]: { status: "not-found" } }));
        return;
      }
      if (!response.ok) {
        setLookups((prev) => ({ ...prev, [nit]: { status: "error" } }));
        return;
      }
      const data = (await response.json()) as CompanyCardData;
      setLookups((prev) => ({ ...prev, [nit]: { status: "found", data } }));
    } catch {
      setLookups((prev) => ({ ...prev, [nit]: { status: "error" } }));
    }
  }

  async function processFiles(fileList: FileList | File[]) {
    const files = Array.from(fileList).filter(
      (f) =>
        f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf"),
    );
    if (files.length === 0) return;

    setProcessing(true);
    const results: RutParseResult[] = await Promise.all(
      files.map((file) => parseRutPdfFile(file)),
    );

    const parsed: RutRowItem[] = [];
    const failed: ParseErrorItem[] = [];

    for (const res of results) {
      if (res.ok) {
        parsed.push({ id: crypto.randomUUID(), data: res.data });
      } else {
        failed.push({
          id: crypto.randomUUID(),
          fileName: res.fileName,
          message: res.message,
        });
      }
    }

    setRuts((prev) => {
      const next = [...prev, ...parsed];
      if (next.length > 1) setViewMode("table");
      else if (next.length === 1) setViewMode("card");
      return next;
    });
    setErrors((prev) => [...prev, ...failed]);
    setProcessing(false);

    // Privacy boundary: only query live company status for legal entities (NIT 8/9),
    // never for natural persons (cédulas).
    for (const item of parsed) {
      if (item.data.isCompany) {
        void lookupCompanyStatus(item.data.nit);
      }
    }
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    if (event.dataTransfer.files?.length) {
      void processFiles(event.dataTransfer.files);
    }
  }

  function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
    if (event.target.files?.length) {
      void processFiles(event.target.files);
      event.target.value = "";
    }
  }

  function handleLoadSample() {
    setErrors([]);
    setRuts([{ id: "sample", data: SAMPLE_RUT_DATA }]);
    setViewMode("card");
    void lookupCompanyStatus(SAMPLE_RUT_DATA.nit);
  }

  function handleClear() {
    setRuts([]);
    setErrors([]);
    setLookups({});
    setViewMode("card");
  }

  const parsedRuts = ruts.map((item) => item.data);

  function handleDownloadCsv() {
    const csv = rutsToCsv(parsedRuts);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `ruts-rnit-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  const singleRut =
    ruts.length === 1 && viewMode === "card" ? ruts[0].data : null;
  const singleLookup = singleRut ? lookups[singleRut.nit] : undefined;
  const singleScoreBadge =
    singleLookup?.status === "found"
      ? formatScoreValue(singleLookup.data.score)
      : null;

  return (
    <div className="space-y-6">
      <section
        aria-label="Zona para soltar archivos RUT en PDF"
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`relative rounded-2xl border-2 border-dashed p-6 sm:p-8 transition-colors ${
          dragging
            ? "border-[#1d4ed8] bg-blue-50/70"
            : "border-slate-300 bg-white hover:border-slate-400"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          multiple
          onChange={handleInputChange}
          className="sr-only"
          aria-label="Seleccionar archivos RUT en PDF"
        />

        <div className="flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-[#1d4ed8]">
            <Upload className="h-6 w-6" aria-hidden="true" />
          </div>

          <h3 className="mt-4 text-lg font-bold text-[#0e3064]">
            Arrastra uno o varios RUT en PDF aquí
          </h3>
          <p className="mt-1 max-w-xl text-sm text-slate-600">
            Extrae NIT, DV, razón social, dirección, correo, CIIU y
            responsabilidades fiscales al instante para copiar o pasar a Excel.
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={processing}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1d4ed8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 transition-colors cursor-pointer disabled:opacity-60"
            >
              <FileText className="h-4 w-4" aria-hidden="true" />
              <span>
                {processing ? "Leyendo PDF..." : "Seleccionar PDF(s)"}
              </span>
            </button>

            <button
              type="button"
              onClick={handleLoadSample}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <Sparkles className="h-4 w-4 text-[#1d4ed8]" aria-hidden="true" />
              <span>Probar con un ejemplo</span>
            </button>
          </div>

          <p className="mt-4 inline-flex flex-wrap items-center justify-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              100% en tu navegador · Tu archivo nunca sale de tu dispositivo ·
            </span>
            <a
              href="https://github.com/colfirma/rnit.co/blob/main/src/lib/rutParser.ts"
              target="_blank"
              rel="noopener"
              className="font-semibold underline hover:text-emerald-950"
            >
              Código abierto en GitHub ↗
            </a>
          </p>
        </div>
      </section>

      {errors.length > 0 && (
        <div className="space-y-2">
          {errors.map((err) => (
            <div
              key={err.id}
              className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
            >
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                aria-hidden="true"
              />
              <div>
                <span className="font-semibold">{err.fileName}:</span>{" "}
                <span>{err.message}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {ruts.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#0e3064]">
              <FileSpreadsheet
                className="h-4 w-4 text-[#1d4ed8]"
                aria-hidden="true"
              />
              <span>
                {ruts.length === 1
                  ? "1 RUT procesado"
                  : `${ruts.length} RUTs procesados`}
              </span>
              {ruts.length === 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setViewMode(viewMode === "card" ? "table" : "card")
                  }
                  className="ml-2 text-xs font-medium text-[#1d4ed8] hover:underline cursor-pointer"
                >
                  {viewMode === "card" ? "Ver como tabla" : "Ver como ficha"}
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <CopyButton
                value={rutsToTsv(parsedRuts)}
                label="Copiar para Excel / Sheets"
                copiedLabel="¡Listo! Pega en Excel"
                size="md"
              />
              <button
                type="button"
                onClick={handleDownloadCsv}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <Download
                  className="h-4 w-4 text-slate-500"
                  aria-hidden="true"
                />
                <span>Descargar CSV</span>
              </button>
              <CopyButton
                value={rutsToJson(parsedRuts)}
                label="Copiar JSON"
                copiedLabel="JSON copiado"
                size="md"
              />
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-2 text-sm font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>Limpiar</span>
              </button>
            </div>
          </div>

          {singleRut ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                      {singleRut.taxpayerType === "juridica"
                        ? "Persona jurídica"
                        : singleRut.taxpayerType === "natural"
                          ? "Persona natural"
                          : "Contribuyente"}
                    </span>
                    {singleRut.isDraft && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                        Documento en trámite / borrador
                      </span>
                    )}
                    {!singleRut.dvValid && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-800">
                        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                        DV leído no coincide con módulo 11
                      </span>
                    )}
                    {singleRut.isStale && (
                      <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700">
                        Generado hace más de 1 año ({singleRut.generatedAt})
                      </span>
                    )}
                  </div>

                  <h4 className="mt-2 text-xl font-bold text-[#0e3064]">
                    {singleRut.name}
                  </h4>
                  <p className="mt-1 font-mono text-lg font-semibold text-[#1d4ed8] tabular-nums">
                    NIT {singleRut.formattedNit}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <CopyButton value={singleRut.nit} label="Copiar NIT" />
                  <CopyButton
                    value={singleRut.formattedNit}
                    label="Copiar NIT-DV"
                  />
                  <CopyButton
                    value={singleRut.name}
                    label="Copiar razón social"
                  />
                </div>
              </div>

              <dl className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <FieldRow
                  label="Ubicación"
                  value={
                    [singleRut.city, singleRut.department]
                      .filter(Boolean)
                      .join(", ") || "No especificada"
                  }
                />
                <FieldRow
                  label="Dirección (Casilla 41)"
                  value={singleRut.address ?? "No encontrada"}
                  copyValue={singleRut.address ?? undefined}
                />
                <FieldRow
                  label="Correo (Casilla 42)"
                  value={singleRut.email ?? "No encontrado"}
                  copyValue={singleRut.email ?? undefined}
                />
                <FieldRow
                  label="Teléfono (Casilla 44)"
                  value={singleRut.phone ?? "No encontrado"}
                  copyValue={singleRut.phone ?? undefined}
                />
                <FieldRow
                  label="Actividad principal (Casilla 46)"
                  value={
                    singleRut.primaryCiiu
                      ? `${singleRut.primaryCiiu.code}${singleRut.primaryCiiu.description ? ` · ${singleRut.primaryCiiu.description}` : ""}`
                      : "No encontrada"
                  }
                  copyValue={singleRut.primaryCiiu?.code}
                />
                <FieldRow
                  label="Actividad secundaria (Casilla 48)"
                  value={
                    singleRut.secondaryCiiu
                      ? `${singleRut.secondaryCiiu.code}${singleRut.secondaryCiiu.description ? ` · ${singleRut.secondaryCiiu.description}` : ""}`
                      : "Ninguna"
                  }
                  copyValue={singleRut.secondaryCiiu?.code}
                />
              </dl>

              {singleRut.responsibilities.length > 0 && (
                <div className="mt-5 border-t border-slate-100 pt-4">
                  <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Responsabilidades fiscales (Casilla 53)
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {singleRut.responsibilities.map((resp) => (
                      <span
                        key={resp.code}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700"
                      >
                        <strong className="font-mono text-[#0e3064]">
                          {resp.code}
                        </strong>
                        <span>{resp.label}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {singleRut.isCompany ? (
                <div className="mt-6 rounded-xl border border-blue-200 bg-blue-50/60 p-4">
                  {singleLookup?.status === "loading" && (
                    <p className="text-sm text-[#0e3064]">
                      Verificando estado empresarial de {singleRut.formattedNit}
                      ...
                    </p>
                  )}
                  {singleLookup?.status === "found" && (
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {singleLookup.data.status?.color === "yellow" ||
                          singleLookup.data.status?.color === "red" ? (
                            <AlertTriangle
                              className={`h-4 w-4 ${
                                singleLookup.data.status.color === "red"
                                  ? "text-red-700"
                                  : "text-amber-700"
                              }`}
                              aria-hidden="true"
                            />
                          ) : (
                            <CheckCircle2
                              className="h-4 w-4 text-emerald-700"
                              aria-hidden="true"
                            />
                          )}
                          <span className="text-sm font-bold text-[#0e3064]">
                            {singleLookup.data.status?.label ??
                              "Empresa consultada"}
                          </span>
                          {singleLookup.data.lastRenewalYear && (
                            <span className="text-xs text-slate-600">
                              · Última renovación{" "}
                              {singleLookup.data.lastRenewalYear}
                            </span>
                          )}
                          {singleScoreBadge && (
                            <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-[#1d4ed8] ring-1 ring-blue-200">
                              Puntaje Colfirma {singleScoreBadge}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-600">
                          {[
                            singleLookup.data.location,
                            singleLookup.data.ageLabel,
                            singleLookup.data.signals.secop2ContractCount > 0
                              ? `${singleLookup.data.signals.secop2ContractCount} contratos en SECOP II`
                              : null,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          href={`/${singleRut.nit}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-3 py-2 text-xs font-semibold text-[#0e3064] hover:bg-blue-50 transition-colors"
                        >
                          <span>Tarjeta rnit.co/{singleRut.nit}</span>
                        </a>
                        <a
                          href={buildColfirmaProfileUrl(
                            singleLookup.data.profilePath,
                          )}
                          target="_blank"
                          rel="noopener"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1d4ed8] px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 transition-colors"
                        >
                          <span>Ver ficha completa en Colfirma</span>
                          <ExternalLink
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        </a>
                      </div>
                    </div>
                  )}
                  {(singleLookup?.status === "not-found" ||
                    singleLookup?.status === "error" ||
                    !singleLookup) && (
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-700">
                      <span>
                        ¿Quieres compartir o consultar la ficha pública de esta
                        empresa?
                      </span>
                      <a
                        href={`/${singleRut.nit}`}
                        className="font-semibold text-[#1d4ed8] hover:underline"
                      >
                        Abrir rnit.co/{singleRut.nit} →
                      </a>
                    </div>
                  )}
                </div>
              ) : (
                <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
                  <strong className="text-slate-800">Privacidad:</strong> al ser
                  una persona natural, no enviamos este número a ningún
                  servidor.
                </div>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3">NIT</th>
                    <th className="px-4 py-3">Razón social / Nombre</th>
                    <th className="px-4 py-3">Ciudad</th>
                    <th className="px-4 py-3">CIIU</th>
                    <th className="px-4 py-3">Correo</th>
                    <th className="px-4 py-3">Resp.</th>
                    <th className="px-4 py-3">Ficha</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {ruts.map(({ id, data: rut }) => (
                    <tr key={id} className="hover:bg-slate-50/70">
                      <td className="whitespace-nowrap px-4 py-3 font-mono font-semibold text-[#0e3064] tabular-nums">
                        {rut.formattedNit}
                      </td>
                      <td className="max-w-xs truncate px-4 py-3 font-medium text-slate-900">
                        {rut.name}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                        {rut.city ?? "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-slate-600">
                        {rut.primaryCiiu?.code ?? "—"}
                      </td>
                      <td className="max-w-[180px] truncate px-4 py-3 text-slate-600">
                        {rut.email ?? "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-600">
                        {rut.responsibilities.map((r) => r.code).join(", ") ||
                          "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        {rut.isCompany ? (
                          <a
                            href={`/${rut.nit}`}
                            className="font-semibold text-[#1d4ed8] hover:underline"
                          >
                            Ver →
                          </a>
                        ) : (
                          <span className="text-xs text-slate-400">Local</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function FieldRow({
  label,
  value,
  copyValue,
}: {
  label: string;
  value: string;
  copyValue?: string;
}) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
      <div className="flex items-center justify-between gap-2">
        <dt className="text-xs font-medium text-slate-500">{label}</dt>
        {copyValue && <CopyButton value={copyValue} label="Copiar" />}
      </div>
      <dd className="mt-1 break-words text-sm font-semibold text-slate-900">
        {value}
      </dd>
    </div>
  );
}
