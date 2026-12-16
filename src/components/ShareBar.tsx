import { Check, Copy, ExternalLink, MessageCircle } from "lucide-react";
import { useState } from "react";

interface ShareBarProps {
  rnitUrl: string;
  whatsappText: string;
  ogImagePath: string;
}

export function ShareBar({
  rnitUrl,
  whatsappText,
  ogImagePath,
}: ShareBarProps) {
  const [copiedMode, setCopiedMode] = useState<"wa" | "link" | null>(null);

  async function copy(text: string, mode: "wa" | "link") {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMode(mode);
      window.setTimeout(() => setCopiedMode(null), 1800);
    } catch {
      // Clipboard blocked
    }
  }

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(whatsappText)}`;

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors"
      >
        <MessageCircle className="h-4 w-4" aria-hidden="true" />
        <span>Enviar por WhatsApp</span>
      </a>

      <button
        type="button"
        onClick={() => copy(whatsappText, "wa")}
        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
      >
        {copiedMode === "wa" ? (
          <Check className="h-4 w-4 text-emerald-700" aria-hidden="true" />
        ) : (
          <Copy className="h-4 w-4 text-slate-500" aria-hidden="true" />
        )}
        <span>
          {copiedMode === "wa" ? "Resumen copiado" : "Copiar resumen"}
        </span>
      </button>

      <button
        type="button"
        onClick={() => copy(rnitUrl, "link")}
        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
      >
        {copiedMode === "link" ? (
          <Check className="h-4 w-4 text-emerald-700" aria-hidden="true" />
        ) : (
          <Copy className="h-4 w-4 text-slate-500" aria-hidden="true" />
        )}
        <span>
          {copiedMode === "link" ? "Enlace copiado" : "Copiar enlace"}
        </span>
      </button>

      <a
        href={ogImagePath}
        target="_blank"
        rel="noopener"
        className="inline-flex items-center gap-1.5 px-2 py-2 text-xs font-medium text-slate-500 hover:text-[#1d4ed8] transition-colors"
      >
        <span>Ver tarjeta de WhatsApp</span>
        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
      </a>
    </div>
  );
}
