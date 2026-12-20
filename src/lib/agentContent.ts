interface MediaRange {
  type: string;
  q: number;
}

function parseAcceptHeader(acceptHeader: string | null): MediaRange[] {
  if (!acceptHeader) return [];
  return acceptHeader
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      const [rawType, ...params] = entry.split(";").map((part) => part.trim());
      let q = 1;
      for (const param of params) {
        const match = param.match(/^q\s*=\s*([0-9]+(?:\.[0-9]+)?)$/i);
        if (match) {
          const parsed = Number.parseFloat(match[1]);
          if (Number.isFinite(parsed)) {
            q = Math.max(0, Math.min(1, parsed));
          }
        }
      }
      return { type: rawType.toLowerCase(), q };
    });
}

function getExplicitQuality(
  ranges: MediaRange[],
  mediaType: string,
): number | null {
  const match = ranges.find((r) => r.type === mediaType);
  return match ? match.q : null;
}

/**
 * Returns true only when `text/markdown` is explicitly accepted with q > 0
 * and at a priority >= `text/html` (absent `text/html` counts as 0).
 */
export function acceptsMarkdown(acceptHeader: string | null): boolean {
  const ranges = parseAcceptHeader(acceptHeader);
  const mdQ = getExplicitQuality(ranges, "text/markdown");
  if (mdQ === null || mdQ <= 0) return false;
  const htmlQ = getExplicitQuality(ranges, "text/html") ?? 0;
  return mdQ >= htmlQ;
}

/**
 * Returns true only when `application/json` is explicitly accepted with q > 0
 * and strictly ahead of (or equal to) `text/markdown` and `text/html`.
 */
export function acceptsJson(acceptHeader: string | null): boolean {
  const ranges = parseAcceptHeader(acceptHeader);
  const jsonQ = getExplicitQuality(ranges, "application/json");
  if (jsonQ === null || jsonQ <= 0) return false;
  const mdQ = getExplicitQuality(ranges, "text/markdown") ?? 0;
  const htmlQ = getExplicitQuality(ranges, "text/html") ?? 0;
  return jsonQ >= mdQ && jsonQ >= htmlQ;
}

export function normalizePathname(pathname: string): string {
  if (pathname.length > 1 && pathname.endsWith("/")) {
    return pathname.slice(0, -1);
  }
  return pathname;
}

export function renderHomeMarkdown(): string {
  return `# rnit.co — Consultar NIT y leer RUT PDF gratis en Colombia

rnit.co es una herramienta web gratuita, sin registro y de código abierto (MIT) para verificar cualquier NIT colombiano al instante y extraer datos de uno o varios RUT (Formulario 001 de la DIAN) en PDF directamente a Excel, CSV o JSON desde el navegador.

## Capacidades principales

1. **Enlace directo y verificación de NIT (\`rnit.co/<NIT>\`)**
   - Acepta NITs con o sin puntos y dígito de verificación (ejemplo: \`https://rnit.co/890903938\` o \`https://rnit.co/890.903.938-8\`).
   - Calcula localmente el dígito de verificación (DV) según la regla módulo 11 de la DIAN.
   - Para personas jurídicas (NIT de 9 dígitos que inicia en \`8\` o \`9\`), muestra una tarjeta pública con razón social, estado de matrícula, ciudad, año de renovación y códigos CIIU, además de una imagen OpenGraph en \`/og/<NIT>.png\` optimizada para vistas previas en WhatsApp.
2. **Lector local de RUT PDF (Formulario 001 DIAN)**
   - Permite subir uno o decenas de PDFs del RUT al mismo tiempo y extraer NIT, DV, razón social, dirección, correo, teléfono, códigos CIIU y responsabilidades tributarias (Casilla 53).
   - Exportación directa a Excel / Google Sheets (TSV), CSV UTF-8 y JSON.
   - El análisis del PDF ocurre 100% en el navegador con \`pdfjs-dist\` y un worker propio, sin subir archivos a ningún servidor.
3. **API pública de consulta empresarial**
   - Endpoint de solo lectura: \`GET https://rnit.co/api/nit/<NIT>\` (sin autenticación, solo personas jurídicas).

## Garantía de privacidad

| Dato | Dónde se procesa | ¿Se envía al servidor? |
| --- | --- | --- |
| Archivos PDF del RUT | 100% en el navegador (\`pdfjs-dist\`) | Nunca |
| Personas naturales / cédulas escritas en el buscador | Cálculo módulo 11 en el navegador | No |
| Personas naturales / cédulas abiertas como enlace \`rnit.co/<número>\` | Cálculo módulo 11 en el servidor, sin consultas a terceros | Sí, en la URL (no se guarda; puede quedar en registros técnicos temporales de Cloudflare) |
| Personas jurídicas (NIT 9 dígitos iniciado en 8 o 9) | Consulta de solo lectura vía \`/api/nit/<NIT>\` | Solo el NIT de 9 dígitos |

## Precios y acceso

- **Precio:** Gratis ($0 COP).
- **Registro / Autenticación:** No requiere cuenta ni clave de API.
- **Idioma:** Español (Colombia, \`es-CO\`).
- **Licencia:** MIT (código abierto).

## Enlaces y documentación

- [Inicio](https://rnit.co/)
- [Acerca de rnit.co](https://rnit.co/about)
- [Contacto](https://rnit.co/contact)
- [Política de privacidad](https://rnit.co/privacy)
- [Modo agente (vista estructurada)](https://rnit.co/?mode=agent)
- [llms.txt](https://rnit.co/llms.txt)
- [Sitemap XML](https://rnit.co/sitemap.xml)
- [Repositorio en GitHub (MIT)](https://github.com/colfirma/rnit.co)
- [Colfirma — Inteligencia empresarial](https://colfirma.com)
`;
}

export function renderAboutMarkdown(): string {
  return `# Acerca de rnit.co

**rnit.co** es una herramienta gratuita y de código abierto (licencia MIT) creada en Colombia por [Colfirma](https://colfirma.com) para simplificar dos tareas cotidianas en flujos B2B, contables y de compras: verificar un NIT al instante y leer uno o varios RUT en PDF (Formulario 001 de la DIAN) directamente desde el navegador.

## Qué problema resuelve

En Colombia, la validación de proveedores y clientes suele depender de enlaces compartidos por WhatsApp y de archivos PDF del RUT recibidos por correo. rnit.co convierte cualquier NIT en un enlace verificable (\`rnit.co/890903938\`) con tarjeta visual lista para compartir y permite procesar lotes de RUTs en PDF para copiarlos a Excel o Google Sheets en segundos.

## Arquitectura abierta y verificable

El proyecto está construido con **Astro**, **React**, **Tailwind CSS** y **Cloudflare Workers**, y utiliza librerías especializadas de código abierto:

- [\`nit-verifier\`](https://github.com/colfirma/nit-verifier) para el cálculo oficial módulo 11 del dígito de verificación de la DIAN.
- [\`ciiu-co\`](https://github.com/colfirma/ciiu-co) para la descripción de códigos de actividad económica CIIU Rev. 4 A.C.
- \`pdfjs-dist\` con worker propio autohospedado para leer PDFs sin depender de CDNs externos ni subir documentos a un servidor.
- \`satori\` y \`@resvg/resvg-wasm\` para generar tarjetas OpenGraph (\`1200×630\`) por empresa.

Los datos públicos de personas jurídicas se consultan en modo de solo lectura desde [colfirma.com](https://colfirma.com). Cuando necesitas información adicional —establecimientos, contratos públicos en SECOP II, calendario tributario o comercio exterior—, cada tarjeta enlaza directamente a la ficha completa en Colfirma.

## Enlaces

- [Inicio](https://rnit.co/)
- [Contacto](https://rnit.co/contact)
- [Privacidad](https://rnit.co/privacy)
- [Código fuente en GitHub](https://github.com/colfirma/rnit.co)
- [Colfirma](https://colfirma.com)
`;
}

export function renderContactMarkdown(): string {
  return `# Contacto — rnit.co

rnit.co es un proyecto gratuito y de código abierto mantenido por [Colfirma](https://colfirma.com) y [Mauricio Robayo](https://github.com/MauricioRobayo). Puedes comunicarte con el equipo por el canal más adecuado según tu necesidad.

## Canales oficiales

- **Consultas comerciales, soporte o datos empresariales:** Utiliza el formulario oficial en [colfirma.com/contacto](https://colfirma.com/contacto).
- **Errores técnicos, mejoras o casos borde del lector de RUT:** Abre un issue en [github.com/colfirma/rnit.co/issues](https://github.com/colfirma/rnit.co/issues).
- **Reportes de seguridad o privacidad:** No publiques un issue abierto. Envía un reporte privado a través de [GitHub Security Advisories](https://github.com/colfirma/rnit.co/security/advisories) o mediante [colfirma.com/contacto](https://colfirma.com/contacto).

## Recomendación importante al reportar problemas con un RUT

**Nunca compartas ni subas un PDF real de RUT** en issues públicos, comentarios o capturas de pantalla. Si un formato del Formulario 001 de la DIAN no se interpreta correctamente, describe únicamente el número de casilla afectada o envía coordenadas anonimizadas sin nombres, NITs personales, correos ni teléfonos reales.

## Enlaces útiles

- [Inicio](https://rnit.co/)
- [Acerca de rnit.co](https://rnit.co/about)
- [Política de privacidad](https://rnit.co/privacy)
- [Guía de contribución](https://github.com/colfirma/rnit.co/blob/main/CONTRIBUTING.md)
- [Política de seguridad](https://github.com/colfirma/rnit.co/blob/main/SECURITY.md)
`;
}

export function renderPrivacyMarkdown(): string {
  return `# Política de privacidad — rnit.co

**rnit.co** fue diseñado desde el inicio para minimizar la exposición de datos personales y empresariales. Su código fuente está publicado bajo licencia MIT en [github.com/colfirma/rnit.co](https://github.com/colfirma/rnit.co) para que contadores, equipos financieros y desarrolladores puedan auditar exactamente qué ocurre con cada archivo.

## Principios de privacidad

1. **Los PDFs del RUT nunca salen de tu navegador:** El lector del Formulario 001 de la DIAN se ejecuta 100% en tu equipo mediante \`pdfjs-dist\` con un Web Worker autohospedado (\`/pdf.worker.min.mjs\`). Los bytes del documento jamás se transmiten ni almacenan en nuestros servidores ni en servicios de terceros.
2. **Sin consultas en línea para personas naturales:** Las cédulas y los NITs de personas naturales nunca se consultan en servicios externos. Si los escribes en el buscador de la página de inicio, el dígito de verificación (módulo 11 DIAN) se calcula en tu navegador y el número no se envía. Si abres directamente un enlace \`rnit.co/<número>\`, el número llega a nuestro servidor como parte de la URL: solo se usa para calcular el dígito de verificación y no se guarda, aunque los registros técnicos de Cloudflare, nuestro proveedor de infraestructura, pueden conservar la URL solicitada durante unos días para diagnóstico.
3. **Consultas limitadas a personas jurídicas:** Únicamente cuando el NIT tiene 9 dígitos y comienza por \`8\` o \`9\`, la aplicación puede hacer una petición de solo lectura a \`/api/nit/<NIT>\` para mostrar información empresarial pública (razón social, estado de matrícula, ciudad, año de renovación y códigos CIIU) proveniente de [colfirma.com](https://colfirma.com).
4. **Servidor sin estado y sin cuentas:** rnit.co no utiliza base de datos de usuarios, inicio de sesión ni almacenamiento de sesiones en el servidor.
5. **Analítica de uso con Google Analytics 4:** Medimos de forma agregada las visitas al sitio con Google Analytics 4, que usa cookies propias (\`_ga\`) y recibe datos técnicos como la dirección de la página, el navegador, el dispositivo y la ubicación aproximada. Nunca recibe el contenido de los PDFs, y en las páginas de cédulas o NITs de personas naturales la dirección y el título se reemplazan por un valor genérico antes de enviarse. Puedes bloquearlo con un bloqueador de contenido o con el [complemento de inhabilitación de Google Analytics](https://tools.google.com/dlpage/gaoptout?hl=es).

## Qué datos se transmiten

| Tipo de dato | Procesamiento | Transmisión al servidor |
| --- | --- | --- |
| Archivos PDF del RUT | Local en el navegador | Nunca |
| NIT o cédula de persona natural escrito en el buscador | Cálculo módulo 11 en el navegador | No |
| NIT o cédula de persona natural abierto como enlace \`rnit.co/<número>\` | Cálculo módulo 11 en el servidor, sin consultas a terceros | Sí, en la URL (no se guarda; puede quedar en registros técnicos temporales de Cloudflare) |
| NIT de persona jurídica (9 dígitos iniciado en 8 o 9) | Consulta pública de solo lectura | Solo los 9 dígitos del NIT |
| Uso del sitio (páginas visitadas, navegador, dispositivo, ubicación aproximada) | Google Analytics 4 | Sí, a Google, sin PDFs ni cédulas |

## Dudas o reportes de privacidad

Si identificas un posible riesgo de privacidad o una ruta que pueda exponer información sensible, repórtalo de manera privada mediante [GitHub Security Advisories](https://github.com/colfirma/rnit.co/security/advisories) o en [colfirma.com/contacto](https://colfirma.com/contacto).

## Enlaces

- [Inicio](https://rnit.co/)
- [Acerca de rnit.co](https://rnit.co/about)
- [Contacto](https://rnit.co/contact)
- [Código fuente en GitHub](https://github.com/colfirma/rnit.co)
`;
}

export function renderNotFoundMarkdown(pathname: string): string {
  const safePath = pathname || "/";
  return `# 404 — Página no encontrada

La ruta solicitada (\`${safePath}\`) no existe en **rnit.co** o no corresponde a un NIT válido de Colombia.

## Formatos válidos

- Página principal y lector de RUT PDF: [https://rnit.co/](https://rnit.co/)
- Ficha rápida de un NIT colombiano: \`https://rnit.co/<NIT>\` (por ejemplo: [https://rnit.co/890903938](https://rnit.co/890903938))
- API JSON de persona jurídica: \`GET https://rnit.co/api/nit/<NIT>\` (9 dígitos iniciados en \`8\` o \`9\`)

## Recursos para navegar y descubrir contenido

- [Índice para agentes (llms.txt)](https://rnit.co/llms.txt)
- [Sitemap XML](https://rnit.co/sitemap.xml)
- [Modo agente (?mode=agent)](https://rnit.co/?mode=agent)
- [Acerca de rnit.co](https://rnit.co/about)
- [Contacto](https://rnit.co/contact)
- [Política de privacidad](https://rnit.co/privacy)
`;
}

export interface AgentModePayload {
  name: string;
  url: string;
  description: string;
  language: string;
  license: string;
  pricing: string;
  maintainer: {
    name: string;
    url: string;
    repository: string;
  };
  authentication: {
    required: boolean;
    type: string;
    details: string;
  };
  contentNegotiation: {
    markdownHeader: string;
    supportedRoutes: string[];
    agentModeUrl: string;
    varyHeader: string;
  };
  capabilities: Array<{
    id: string;
    name: string;
    execution: string;
    description: string;
  }>;
  endpoints: Array<{
    method: string;
    path: string;
    responseType: string;
    auth: string;
    description: string;
  }>;
  privacy: {
    rutPdfUploads: string;
    naturalPersonLookups: string;
    legalEntityLookups: string;
    cookiesOrSessions: string;
  };
  links: Record<string, string>;
}

export function buildAgentModePayload(): AgentModePayload {
  return {
    name: "rnit.co",
    url: "https://rnit.co",
    description:
      "Fast Colombian NIT verification and lookup (rnit.co/<NIT>) with WhatsApp OpenGraph cards, plus a 100% browser-only DIAN Form 001 RUT PDF to Excel/CSV/JSON reader.",
    language: "es-CO",
    license: "MIT",
    pricing: "free (0 COP, no signup)",
    maintainer: {
      name: "Colfirma",
      url: "https://colfirma.com",
      repository: "https://github.com/colfirma/rnit.co",
    },
    authentication: {
      required: false,
      type: "none",
      details:
        "All public pages and GET /api/nit/{nit} are read-only and require no account, cookie, or API key.",
    },
    contentNegotiation: {
      markdownHeader: "Accept: text/markdown",
      supportedRoutes: ["/", "/about", "/contact", "/privacy", "404 responses"],
      agentModeUrl: "https://rnit.co/?mode=agent",
      varyHeader: "Accept",
    },
    capabilities: [
      {
        id: "nit-verification",
        name: "Colombian NIT lookup & DIAN mod-11 DV calculation",
        execution: "server + local",
        description:
          "Normalizes NITs with or without dots/hyphens, computes the DIAN modulus-11 verification digit, and returns public company cards for 9-digit legal entities starting with 8 or 9.",
      },
      {
        id: "rut-pdf-reader",
        name: "DIAN Form 001 RUT PDF reader",
        execution: "client-only (browser)",
        description:
          "Extracts NIT, DV, legal name, address, email, phone, CIIU codes, and Casilla 53 tax responsibilities from single or batched PDFs using pdfjs-dist with zero server uploads. Exports TSV, UTF-8 CSV, and JSON.",
      },
      {
        id: "og-cards",
        name: "Dynamic OpenGraph PNG cards",
        execution: "server (edge cached)",
        description:
          "Generates 1200x630 PNG preview cards at /og/{nit}.png for WhatsApp and social sharing.",
      },
    ],
    endpoints: [
      {
        method: "GET",
        path: "/api/nit/{nit}",
        responseType: "application/json",
        auth: "none",
        description:
          "Returns public company preview JSON for a valid 9-digit Colombian legal-entity NIT (starts with 8 or 9). Returns 400 for non-company NITs, 404 if not found, 503 if upstream is unavailable.",
      },
      {
        method: "GET",
        path: "/{nit}",
        responseType: "text/html",
        auth: "none",
        description:
          "Renders a company verification card for legal entities, or a DIAN mod-11 verification digit page (no external lookup) for other numbers.",
      },
      {
        method: "GET",
        path: "/og/{nit}.png",
        responseType: "image/png",
        auth: "none",
        description:
          "Cached 1200x630 OpenGraph card for a Colombian company NIT.",
      },
      {
        method: "GET",
        path: "/llms.txt",
        responseType: "text/plain",
        auth: "none",
        description:
          "Concise LLM-friendly index of rnit.co capabilities and URLs.",
      },
      {
        method: "GET",
        path: "/sitemap.xml",
        responseType: "application/xml",
        auth: "none",
        description: "XML sitemap of all indexable URLs with lastmod dates.",
      },
    ],
    privacy: {
      rutPdfUploads: "Never. PDF bytes stay 100% inside the browser.",
      naturalPersonLookups:
        "Never looked up in any external service. Typed into the home page search box, they stay in the browser (mod-11 math runs client-side). Opened directly as rnit.co/{number}, the number reaches the server in the URL and is only used to compute the mod-11 digit; it is not stored, but Cloudflare request logs may briefly retain the URL.",
      legalEntityLookups:
        "Read-only lookup using only the 9-digit NIT (prefix 8 or 9).",
      cookiesOrSessions:
        "No server-side sessions or accounts. Google Analytics 4 sets first-party _ga cookies for aggregate usage analytics; it never receives PDF contents, and URLs/titles of natural-person ID pages are replaced with a generic placeholder before being sent.",
    },
    links: {
      home: "https://rnit.co/",
      about: "https://rnit.co/about",
      contact: "https://rnit.co/contact",
      privacy: "https://rnit.co/privacy",
      llmsTxt: "https://rnit.co/llms.txt",
      sitemap: "https://rnit.co/sitemap.xml",
      robots: "https://rnit.co/robots.txt",
      github: "https://github.com/colfirma/rnit.co",
      colfirma: "https://colfirma.com",
    },
  };
}

export function renderAgentModeJson(): string {
  return JSON.stringify(buildAgentModePayload(), null, 2);
}

export function renderAgentModeMarkdown(): string {
  const payload = buildAgentModePayload();
  const endpointsTable = payload.endpoints
    .map(
      (ep) =>
        `| \`${ep.method}\` | \`${ep.path}\` | \`${ep.responseType}\` | ${ep.auth} | ${ep.description} |`,
    )
    .join("\n");

  const capabilitiesList = payload.capabilities
    .map(
      (cap) => `- **${cap.name}** (\`${cap.execution}\`): ${cap.description}`,
    )
    .join("\n");

  return `# rnit.co — Agent Mode

Structured machine-readable view for autonomous agents and developer tools. Pass \`Accept: application/json\` to \`https://rnit.co/?mode=agent\` for the JSON equivalent.

## Service Metadata

- **Name:** ${payload.name}
- **URL:** ${payload.url}
- **Description:** ${payload.description}
- **Language:** \`${payload.language}\`
- **License:** \`${payload.license}\`
- **Pricing:** ${payload.pricing}
- **Maintainer:** [${payload.maintainer.name}](${payload.maintainer.url})
- **Source Code:** ${payload.maintainer.repository}

## Authentication

- **Required:** \`${payload.authentication.required}\`
- **Type:** \`${payload.authentication.type}\`
- **Details:** ${payload.authentication.details}

## Capabilities

${capabilitiesList}

## API Endpoints

| Method | Path | Response Type | Auth | Description |
| --- | --- | --- | --- | --- |
${endpointsTable}

## Content Negotiation

- Send \`${payload.contentNegotiation.markdownHeader}\` to receive Markdown on: ${payload.contentNegotiation.supportedRoutes.map((r) => `\`${r}\``).join(", ")}.
- All negotiated responses include \`Vary: ${payload.contentNegotiation.varyHeader}\`.
- Agent mode URL: ${payload.contentNegotiation.agentModeUrl}

## Privacy Guarantees

- **RUT PDF uploads:** ${payload.privacy.rutPdfUploads}
- **Natural-person lookups:** ${payload.privacy.naturalPersonLookups}
- **Legal-entity lookups:** ${payload.privacy.legalEntityLookups}
- **Cookies / Sessions:** ${payload.privacy.cookiesOrSessions}

## Discovery Links

- [Home](${payload.links.home})
- [About](${payload.links.about})
- [Contact](${payload.links.contact})
- [Privacy](${payload.links.privacy})
- [llms.txt](${payload.links.llmsTxt})
- [Sitemap](${payload.links.sitemap})
- [robots.txt](${payload.links.robots})
- [GitHub](${payload.links.github})
- [Colfirma](${payload.links.colfirma})
`;
}
