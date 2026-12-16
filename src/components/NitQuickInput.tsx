import { AlertTriangle, ArrowRight, CheckCircle2 } from "lucide-react";
import { type SubmitEventHandler, useState } from "react";
import { parseNitInput } from "../lib/nit";

const EXAMPLES = [
  { nit: "890903938", label: "Bancolombia", display: "890.903.938-8" },
  { nit: "890900608", label: "Almacenes Éxito", display: "890.900.608-9" },
  { nit: "860034313", label: "Davivienda", display: "860.034.313-7" },
];

export function NitQuickInput() {
  const [raw, setRaw] = useState("");
  const parsed = parseNitInput(raw);

  const handleSubmit: SubmitEventHandler<HTMLFormElement> = (event) => {
    event.preventDefault();
    if (!parsed) return;
    window.location.href = `/${parsed.digits}`;
  };

  return (
    <div className="w-full max-w-2xl">
      <form onSubmit={handleSubmit} className="relative">
        <label htmlFor="nit-quick-input" className="sr-only">
          Escribe un NIT o número de identificación
        </label>
        <div className="flex flex-col gap-2 rounded-2xl border border-slate-300 bg-white p-2 shadow-md shadow-blue-900/5 transition-all hover:border-slate-400/80 focus-within:border-[#1d4ed8] focus-within:ring-4 focus-within:ring-blue-100 sm:flex-row sm:items-center">
          <div className="flex flex-1 items-center gap-1.5 pl-3">
            <span className="select-none font-mono text-base font-semibold text-slate-400 sm:text-lg">
              rnit.co/
            </span>
            <input
              id="nit-quick-input"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              spellCheck={false}
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
              placeholder="890903938"
              className="w-full bg-transparent py-2 font-mono text-base font-semibold text-slate-900 placeholder:text-slate-300 focus:outline-none sm:text-lg tabular-nums"
            />
          </div>

          <button
            type="submit"
            disabled={!parsed}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1d4ed8] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 cursor-pointer"
          >
            <span>Consultar</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </form>

      <div className="mt-3 min-h-6 text-sm">
        {parsed ? (
          <div className="flex flex-wrap items-center gap-2">
            {parsed.dvMatches === false ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800 ring-1 ring-amber-200">
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                El dígito ingresado ({parsed.providedDv}) no coincide: el DV
                correcto es{" "}
                <strong className="tabular-nums">{parsed.calculatedDv}</strong>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-[#0e3064] ring-1 ring-blue-200">
                <CheckCircle2
                  className="h-3.5 w-3.5 text-[#1d4ed8]"
                  aria-hidden="true"
                />
                Formato DIAN:{" "}
                <strong className="font-mono tabular-nums">
                  {parsed.formatted}
                </strong>
                {!parsed.isCompany && (
                  <span className="text-slate-500">
                    · Solo cálculo de DV (no es NIT de persona jurídica)
                  </span>
                )}
              </span>
            )}
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Prueba con:</span>
            {EXAMPLES.map((example) => (
              <a
                key={example.nit}
                href={`/${example.nit}`}
                className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 font-medium text-slate-700 hover:-translate-y-0.5 hover:border-blue-300 hover:text-[#1d4ed8] transition-all"
              >
                <span className="font-mono tabular-nums">{example.nit}</span>
                <span className="text-slate-400">· {example.label}</span>
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
