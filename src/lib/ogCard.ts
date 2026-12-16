import interRegularDataUri from "@fontsource/inter/files/inter-latin-400-normal.woff?inline";
import interBoldDataUri from "@fontsource/inter/files/inter-latin-700-normal.woff?inline";
import { initWasm, Resvg } from "@resvg/resvg-wasm";
import resvgWasm from "@resvg/resvg-wasm/index_bg.wasm?module";
import satoriWasm from "satori/layout.wasm?module";
import satori, { init as initSatori } from "satori/standalone";
import { type CompanyCardData, formatScoreValue } from "./colfirmaClient";

let wasmInitPromise: Promise<void> | null = null;

function ensureWasm(): Promise<void> {
  if (!wasmInitPromise) {
    wasmInitPromise = Promise.all([initWasm(resvgWasm), initSatori(satoriWasm)])
      .then(() => undefined)
      .catch((err) => {
        wasmInitPromise = null;
        throw err;
      });
  }
  return wasmInitPromise;
}

function decodeDataUri(dataUri: string): ArrayBuffer {
  const commaIdx = dataUri.indexOf(",");
  const base64 = commaIdx === -1 ? dataUri : dataUri.slice(commaIdx + 1);
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

let cachedFonts: Array<{
  name: string;
  data: ArrayBuffer;
  weight: 400 | 700;
  style: "normal";
}> | null = null;

function getFonts() {
  if (!cachedFonts) {
    cachedFonts = [
      {
        name: "Inter",
        data: decodeDataUri(interRegularDataUri),
        weight: 400,
        style: "normal",
      },
      {
        name: "Inter",
        data: decodeDataUri(interBoldDataUri),
        weight: 700,
        style: "normal",
      },
    ];
  }
  return cachedFonts;
}

function statusColors(color: "green" | "yellow" | "red" | "gray") {
  switch (color) {
    case "green":
      return { bg: "#dcfce7", text: "#166534", border: "#86efac" };
    case "yellow":
      return { bg: "#fef9c3", text: "#854d0e", border: "#fde047" };
    case "red":
      return { bg: "#fee2e2", text: "#991b1b", border: "#fca5a5" };
    default:
      return { bg: "#f1f5f9", text: "#334155", border: "#cbd5e1" };
  }
}

function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength - 1).trimEnd()}…`;
}

export async function renderCompanyOgPng(
  company: CompanyCardData,
): Promise<Uint8Array> {
  await ensureWasm();

  const statusTone = statusColors(company.status?.color ?? "gray");
  const companyTitle = truncateText(company.name, 78);
  const primaryActivity = company.economicActivities[0]
    ? truncateText(
        `${company.economicActivities[0].code} · ${company.economicActivities[0].description}`,
        64,
      )
    : null;

  const statusLabel = company.status?.label
    ? company.lastRenewalYear
      ? `${company.status.label} · Renovada ${company.lastRenewalYear}`
      : company.status.label
    : "Ficha empresarial";
  const scoreBadge = formatScoreValue(company.score);

  // biome-ignore lint/suspicious/noExplicitAny: Satori virtual DOM accepts plain element trees without React runtime on the server
  const tree: any = {
    type: "div",
    props: {
      style: {
        width: "1200px",
        height: "630px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        backgroundColor: "#f8fafc",
        fontFamily: "Inter",
        color: "#0e3064",
      },
      children: [
        {
          type: "div",
          props: {
            style: {
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              backgroundColor: "#0e3064",
              color: "#ffffff",
              padding: "28px 56px",
            },
            children: [
              {
                type: "div",
                props: {
                  style: {
                    display: "flex",
                    alignItems: "center",
                    fontSize: "34px",
                    fontWeight: 700,
                    letterSpacing: "-0.02em",
                  },
                  children: "rnit.co",
                },
              },
              {
                type: "div",
                props: {
                  style: {
                    display: "flex",
                    fontSize: "22px",
                    color: "#cbd5e1",
                  },
                  children: "Consulta rápida de NIT",
                },
              },
            ],
          },
        },
        {
          type: "div",
          props: {
            style: {
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              padding: "40px 56px",
              flex: 1,
              gap: "22px",
            },
            children: [
              {
                type: "div",
                props: {
                  style: {
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    gap: "16px",
                  },
                  children: [
                    {
                      type: "div",
                      props: {
                        style: {
                          display: "flex",
                          alignItems: "center",
                          backgroundColor: statusTone.bg,
                          color: statusTone.text,
                          border: `2px solid ${statusTone.border}`,
                          borderRadius: "999px",
                          padding: "8px 22px",
                          fontSize: "24px",
                          fontWeight: 700,
                        },
                        children: statusLabel,
                      },
                    },
                    scoreBadge
                      ? {
                          type: "div",
                          props: {
                            style: {
                              display: "flex",
                              alignItems: "center",
                              backgroundColor: "#eff6ff",
                              color: "#1d4ed8",
                              border: "2px solid #bfdbfe",
                              borderRadius: "999px",
                              padding: "8px 20px",
                              fontSize: "22px",
                              fontWeight: 700,
                            },
                            children: `Puntaje ${scoreBadge}`,
                          },
                        }
                      : null,
                  ].filter(Boolean),
                },
              },
              {
                type: "div",
                props: {
                  style: {
                    display: "flex",
                    fontSize: companyTitle.length > 46 ? "40px" : "48px",
                    fontWeight: 700,
                    lineHeight: 1.15,
                    color: "#0f172a",
                  },
                  children: companyTitle,
                },
              },
              {
                type: "div",
                props: {
                  style: {
                    display: "flex",
                    alignItems: "baseline",
                    gap: "16px",
                  },
                  children: [
                    {
                      type: "div",
                      props: {
                        style: {
                          display: "flex",
                          fontSize: "24px",
                          fontWeight: 700,
                          color: "#64748b",
                        },
                        children: "NIT",
                      },
                    },
                    {
                      type: "div",
                      props: {
                        style: {
                          display: "flex",
                          fontSize: "44px",
                          fontWeight: 700,
                          color: "#1d4ed8",
                          letterSpacing: "-0.02em",
                        },
                        children: company.formattedNit,
                      },
                    },
                  ],
                },
              },
              {
                type: "div",
                props: {
                  style: {
                    display: "flex",
                    flexDirection: "column",
                    gap: "8px",
                    fontSize: "24px",
                    color: "#475569",
                  },
                  children: [
                    {
                      type: "div",
                      props: {
                        style: { display: "flex" },
                        children: [
                          company.location,
                          company.companyTypeLabel,
                          company.ageLabel,
                        ]
                          .filter(Boolean)
                          .join(" · "),
                      },
                    },
                    primaryActivity
                      ? {
                          type: "div",
                          props: {
                            style: {
                              display: "flex",
                              fontSize: "21px",
                              color: "#64748b",
                            },
                            children: `CIIU ${primaryActivity}`,
                          },
                        }
                      : null,
                  ].filter(Boolean),
                },
              },
            ],
          },
        },
        {
          type: "div",
          props: {
            style: {
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderTop: "2px solid #e2e8f0",
              backgroundColor: "#ffffff",
              padding: "22px 56px",
              fontSize: "21px",
              color: "#475569",
            },
            children: [
              {
                type: "div",
                props: {
                  style: { display: "flex", fontWeight: 700, color: "#0e3064" },
                  children: `rnit.co/${company.nit}`,
                },
              },
              {
                type: "div",
                props: {
                  style: { display: "flex" },
                  children: "Información empresarial por Colfirma",
                },
              },
            ],
          },
        },
      ],
    },
  };

  return renderSatoriPng(tree);
}

export async function renderHomeOgPng(): Promise<Uint8Array> {
  await ensureWasm();

  // biome-ignore lint/suspicious/noExplicitAny: Satori virtual DOM accepts plain element trees without React runtime on the server
  const tree: any = {
    type: "div",
    props: {
      style: {
        width: "1200px",
        height: "630px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        backgroundColor: "#f8fafc",
        fontFamily: "Inter",
        color: "#0e3064",
      },
      children: [
        {
          type: "div",
          props: {
            style: {
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              backgroundColor: "#0e3064",
              color: "#ffffff",
              padding: "28px 56px",
            },
            children: [
              {
                type: "div",
                props: {
                  style: {
                    display: "flex",
                    alignItems: "center",
                    fontSize: "36px",
                    fontWeight: 700,
                    letterSpacing: "-0.02em",
                  },
                  children: "rnit.co",
                },
              },
              {
                type: "div",
                props: {
                  style: {
                    display: "flex",
                    fontSize: "22px",
                    color: "#cbd5e1",
                  },
                  children: "Colombia · NIT & RUT",
                },
              },
            ],
          },
        },
        {
          type: "div",
          props: {
            style: {
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              padding: "44px 56px",
              flex: 1,
              gap: "24px",
            },
            children: [
              {
                type: "div",
                props: {
                  style: {
                    display: "flex",
                    alignItems: "center",
                  },
                  children: [
                    {
                      type: "div",
                      props: {
                        style: {
                          display: "flex",
                          alignItems: "center",
                          backgroundColor: "#dcfce7",
                          color: "#166534",
                          border: "2px solid #86efac",
                          borderRadius: "999px",
                          padding: "8px 22px",
                          fontSize: "22px",
                          fontWeight: 700,
                        },
                        children: "100% en tu navegador · Código abierto",
                      },
                    },
                  ],
                },
              },
              {
                type: "div",
                props: {
                  style: {
                    display: "flex",
                    fontSize: "52px",
                    fontWeight: 700,
                    lineHeight: 1.15,
                    color: "#0e3064",
                  },
                  children: "Consulta cualquier NIT y pasa tu RUT PDF a Excel",
                },
              },
              {
                type: "div",
                props: {
                  style: {
                    display: "flex",
                    fontSize: "26px",
                    color: "#475569",
                  },
                  children:
                    "Verifica empresas con rnit.co/<NIT> o extrae RUTs sin subir archivos a ningún servidor.",
                },
              },
            ],
          },
        },
        {
          type: "div",
          props: {
            style: {
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderTop: "2px solid #e2e8f0",
              backgroundColor: "#ffffff",
              padding: "22px 56px",
              fontSize: "21px",
              color: "#475569",
            },
            children: [
              {
                type: "div",
                props: {
                  style: { display: "flex", fontWeight: 700, color: "#1d4ed8" },
                  children: "rnit.co",
                },
              },
              {
                type: "div",
                props: {
                  style: { display: "flex" },
                  children: "Información empresarial por Colfirma",
                },
              },
            ],
          },
        },
      ],
    },
  };

  return renderSatoriPng(tree);
}

// biome-ignore lint/suspicious/noExplicitAny: Satori virtual DOM accepts plain element trees without React runtime on the server
async function renderSatoriPng(tree: any): Promise<Uint8Array> {
  const svg = await satori(tree, {
    width: 1200,
    height: 630,
    fonts: getFonts(),
  });

  const resvg = new Resvg(svg, {
    fitTo: { mode: "width", value: 1200 },
  });
  let rendered: ReturnType<typeof resvg.render> | null = null;
  try {
    rendered = resvg.render();
    return rendered.asPng();
  } finally {
    rendered?.free();
    resvg.free();
  }
}
