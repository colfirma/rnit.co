import type { APIRoute } from "astro";

const LLMS_TXT = `# rnit.co

> Fast Colombian NIT verification and lookup (rnit.co/<NIT>) with WhatsApp OpenGraph preview cards, plus a 100% browser-only DIAN Form 001 RUT PDF to Excel/CSV/JSON reader. Built by Colfirma, free and open source (MIT).

## Core Tools & URLs

- [Home — NIT Lookup & RUT PDF Reader](https://rnit.co/): Calculate DIAN modulus-11 verification digits, jump directly to any Colombian NIT card, or batch-parse DIAN Form 001 RUT PDFs locally in the browser.
- [Example Company Card (NIT 890903938)](https://rnit.co/890903938): Company card URL pattern \`https://rnit.co/{nit}\` accepts Colombian NITs with or without dots and verification digit and returns a public company card and 1200x630 OpenGraph preview image (\`/og/{nit}.png\`) for legal entities (9 digits starting with 8 or 9).
- [Agent Mode View](https://rnit.co/?mode=agent): Structured machine-readable overview of capabilities, endpoints, authentication, and privacy rules (supports Markdown by default and JSON with \`Accept: application/json\`).

## API

- \`GET https://rnit.co/api/nit/{nit}\`: Public, read-only JSON endpoint (no authentication required) returning company status, location, last renewal year, and CIIU codes for valid 9-digit legal-entity NITs starting with 8 or 9.
- Markdown content negotiation: Send \`Accept: text/markdown\` to \`/\`, \`/about\`, \`/contact\`, \`/privacy\`, or nonexistent paths (404) to receive Markdown responses with \`Vary: Accept\`.

## Privacy Guarantee

- Uploaded RUT PDFs are parsed 100% locally in the browser using \`pdfjs-dist\` with a self-hosted worker (\`/pdf.worker.min.mjs\`). PDF bytes are never uploaded to any server.
- Natural-person identifiers and cédulas are never looked up in any external service. Typed into the home page search box, they never leave the browser. Opened directly as \`https://rnit.co/{number}\`, the number reaches the server in the URL and is only used to compute the verification digit; it is not stored, but Cloudflare request logs may briefly retain the URL.
- Only 9-digit legal-entity NITs starting with 8 or 9 trigger a stateless read-only lookup to \`/api/nit/{nit}\`.

## Project & Trust Pages

- [About rnit.co](https://rnit.co/about)
- [Contact](https://rnit.co/contact)
- [Privacy Policy](https://rnit.co/privacy)
- [XML Sitemap](https://rnit.co/sitemap.xml)
- [GitHub Repository (MIT)](https://github.com/colfirma/rnit.co)
- [Colfirma — Business Intelligence](https://colfirma.com)
`;

export const GET: APIRoute = () => {
  return new Response(LLMS_TXT, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
};
