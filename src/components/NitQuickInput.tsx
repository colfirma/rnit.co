import { AlertTriangle, ArrowRight, CheckCircle2, Lock } from "lucide-react";
import { type SubmitEventHandler, useState } from "react";
import { parseNitInput } from "../lib/nit";

const EXAMPLES = [
  { nit: "890903938", label: "Bancolombia" },
  { nit: "890900608", label: "Almacenes Éxito" },
  { nit: "860034313", label: "Davivienda" },
];

export function NitQuickInput() {
  const [raw, setRaw] = useState("");
  const [checkedDigits, setCheckedDigits] = useState<string | null>(null);
  const parsed = parseNitInput(raw);
  const localResult =
    parsed && !parsed.isCompany && checkedDigits === parsed.digits
      ? parsed
      : null;

  const handleSubmit: SubmitEventHandler<HTMLFormElement> = (event) => {
    event.preventDefault();
    if (!parsed) return;
    // Privacy: only company NITs (9 digits starting with 8 or 9) leave the
    // browser. Anything else may be a natural person's cédula, so the
    // verification digit is shown here instead of requesting /<digits>.
    if (!parsed.isCompany) {
      setCheckedDigits(parsed.digits);
      return;
    }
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
            <span>
              {parsed && !parsed.isCompany ? "Calcular DV" : "Consultar"}
            </span>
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

      {localResult && (
        <output
          aria-live="polite"
          className="mt-4 block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            Calculado en tu navegador · no se envió a ningún servidor
          </span>
          <span className="mt-3 block font-mono text-2xl font-bold text-[#0e3064] tabular-nums">
            {localResult.formatted}
          </span>
          <span className="mt-2 block text-sm leading-relaxed text-slate-600">
            El número{" "}
            <strong className="font-mono tabular-nums">
              {localResult.digits}
            </strong>{" "}
            tiene dígito de verificación{" "}
            <strong className="font-mono">{localResult.calculatedDv}</strong>{" "}
            según la regla módulo 11 de la DIAN. Como no es un NIT de persona
            jurídica (9 dígitos iniciados en 8 o 9), puede ser una cédula, así
            que no lo consultamos en línea. Si tienes el RUT en PDF, puedes
            leerlo localmente en el{" "}
            <a
              href="#lector-rut"
              className="font-semibold text-[#1d4ed8] hover:underline"
            >
              lector de RUT
            </a>
            .
          </span>
        </output>
      )}
    </div>
  );
}
