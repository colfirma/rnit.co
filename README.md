# rnit.co

**Instant Colombian NIT lookup (`rnit.co/<NIT>`) with rich WhatsApp preview cards, plus a 100% browser-only DIAN RUT PDF reader to Excel.**

[![CI](https://github.com/colfirma/rnit.co/actions/workflows/ci.yml/badge.svg)](https://github.com/colfirma/rnit.co/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Built with Astro](https://img.shields.io/badge/Astro-7-bc52ee?logo=astro&logoColor=white)](https://astro.build)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-f38020?logo=cloudflare&logoColor=white)](https://workers.cloudflare.com)
[![Live at rnit.co](https://img.shields.io/badge/Live-rnit.co-0e3064)](https://rnit.co)

---

## Why `rnit.co`?

Colombian B2B workflows run on WhatsApp and RUT PDFs:

1. **Shareable NIT shortcut (`rnit.co/890903938`)** — Type or paste any Colombian NIT (with or without dots or check digit, e.g. `rnit.co/890.903.938-8`) directly into a browser bar or WhatsApp chat. Every company URL renders a dynamic `1200×630` OpenGraph card (`/og/<NIT>.png`) showing legal name, active/renewal status, formatted NIT + verification digit (DV), location, and primary CIIU code.
2. **Zero-upload RUT PDF reader (`rnit.co`)** — Drag and drop one or dozens of DIAN Form 001 RUT PDFs at once. All PDF parsing runs locally inside your browser via [`pdfjs-dist`](https://mozilla.github.io/pdf.js/). Extract NIT, DV, legal name, address, email, phone, CIIU codes, and Casilla 53 tax responsibilities, then copy straight into Excel / Google Sheets (TSV), download UTF-8 CSV, or copy JSON.

---

## Privacy Guarantee

`rnit.co` is open source so accountants, finance teams, and developers can verify what happens to sensitive RUT documents:

| Data | Where it is processed | Sent to server? |
| --- | --- | --- |
| **RUT PDF files** | 100% client-side in your browser (`pdfjs-dist` Web Worker) | **Never** |
| **Natural persons / cédulas typed in the search box** | Modulus-11 check digit calculated in the browser | **Never** |
| **Natural persons / cédulas opened as a `rnit.co/<number>` link** | Modulus-11 check digit calculated by the Worker, no upstream lookup | **In the URL only** (not stored; Cloudflare request logs may briefly retain it) |
| **Legal entities (9-digit NIT starting with `8` or `9`)** | Read-only company card lookup via `/api/nit/<NIT>` | **Only the 9-digit NIT** (optional live status enrichment) |

---

## Tech Stack

- **Framework:** [Astro](https://astro.build) + `@astrojs/cloudflare` (SSR pages with Markdown content negotiation and cache headers on Cloudflare Workers, plus Static Assets)
- **Interactive Islands:** React 19 + Tailwind CSS v4 + `lucide-react`
- **Colombian Domain Packages:**
  - [`nit-verifier`](https://github.com/colfirma/nit-verifier) — DIAN modulus-11 verification digit calculation
  - [`ciiu-co`](https://github.com/colfirma/ciiu-co) — Colombian CIIU Rev. 4 A.C. code dictionary
- **In-Browser PDF Parsing:** `pdfjs-dist` with a self-hosted worker ([`public/pdf.worker.min.mjs`](public/pdf.worker.min.mjs), no external CDN)
- **Dynamic OG Cards:** `satori/standalone` + `@resvg/resvg-wasm` + self-hosted `@fontsource/inter`
- **Company Data:** Stateless read-only preview lookup powered by [colfirma.com](https://colfirma.com)
- **Tooling:** TypeScript, Vitest, Biome

---

## Project Structure

```text
src/
├── components/
│   ├── BrandLogo.astro         # Brand mark + wordmark
│   ├── CopyButton.tsx          # 1-click clipboard copy button
│   ├── NitQuickInput.tsx       # rnit.co/<NIT> bar with live DV validation
│   ├── RutReader.tsx           # Drag-and-drop RUT reader + batch Excel/CSV/JSON export
│   └── ShareBar.tsx            # WhatsApp share & link copy controls
├── layouts/
│   └── BaseLayout.astro        # Shared shell, metadata, and header/footer
├── lib/
│   ├── colfirmaClient.ts       # Stateless company preview client & formatters
│   ├── dianResponsibilities.ts # DIAN Casilla 53 tax responsibility dictionary
│   ├── exportRut.ts            # TSV (Excel/Sheets), UTF-8 BOM CSV, and JSON exporters
│   ├── nit.ts                  # NIT input normalization & DIAN mod-11 DV logic
│   ├── ogCard.ts               # 1200×630 PNG WhatsApp preview card renderer
│   └── rutParser.ts            # Coordinate-aware DIAN Form 001 parser
└── pages/
    ├── index.astro             # Prerendered homepage (NIT bar + RUT reader)
    ├── [nit].astro             # SSR company card & local DV fallback (noindex, follow)
    ├── api/nit/[nit].ts        # Thin company status endpoint for legal-entity NITs
    ├── og/
    │   ├── [nit].png.ts        # Cached 1200×630 company OpenGraph PNG route
    │   └── home.png.ts         # Cached 1200×630 homepage OpenGraph PNG route
    └── robots.txt.ts
```

---

## Quick Start

**Prerequisites:** Node.js 22+ and pnpm.

```bash
git clone https://github.com/colfirma/rnit.co.git
cd rnit.co
pnpm install
pnpm dev
```

Open `http://localhost:4321`.

- Try clicking **“Probar con un ejemplo”** in the RUT reader to test the full card, live company verification, and Excel/CSV export without needing a PDF file.
- Visit `http://localhost:4321/890903938` to inspect a live company card and `http://localhost:4321/og/890903938.png` to preview the generated OpenGraph image.

---

## Scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Start the local Astro + Cloudflare dev server on port 4321 |
| `pnpm build` | Build static assets + Cloudflare Worker output |
| `pnpm test` | Run Vitest unit tests (`nit`, `colfirmaClient`, `rutParser`, `exportRut`) |
| `pnpm typecheck` | Run `astro check` across Astro, TS, and TSX files |
| `pnpm check` | Run Biome lint and formatting checks |
| `pnpm check:write` | Auto-format and apply safe Biome fixes |

---

## Environment Variables

All environment variables are optional; defaults point to `https://colfirma.com`. See [`.env.example`](.env.example).

| Variable | Description |
| --- | --- |
| `COLFIRMA_API_URL` | Upstream base URL for company previews (defaults to `https://colfirma.com`) |
| `RNIT_CO_API_KEY` | Bearer key for Colfirma's `/api/internal/companies/[nit]` endpoint (falls back to `/api/companies/[nit]/preview` when unset) |
| `PUBLIC_GA_MEASUREMENT_ID` | Google Analytics 4 measurement ID (`G-…`). Inlined at build time; GA4 is not loaded when unset |

---

## Contributing

Contributions—especially anonymized coordinate fixtures for edge-case DIAN Form 001 layouts—are very welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a PR, and **never** commit or upload real RUT PDFs containing personal or confidential data.

---

## License

[MIT](LICENSE) © [Colfirma](https://colfirma.com) / [Mauricio Robayo](https://github.com/MauricioRobayo) · Business information powered by [colfirma.com](https://colfirma.com).
