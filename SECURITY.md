# Security & Privacy Policy

## Privacy Architecture

`rnit.co` is intentionally designed to minimize data exposure:

1. **Client-side PDF parsing:** Uploaded RUT PDFs are parsed exclusively in the user's browser using `pdfjs-dist`. PDF bytes are never transmitted to any server.
2. **No natural-person lookups:** Only 9-digit company NITs starting with `8` or `9` trigger an upstream company preview request. Any other number typed into the home page search box (possibly a cédula) gets its verification digit computed in the browser and is never sent. A direct `rnit.co/<number>` link does send the number to the Worker in the URL; the Worker only computes the verification digit, makes no upstream request and stores nothing, but Cloudflare Workers observability logs may retain the request URL for a few days.
3. **Stateless server:** `rnit.co` maintains no user database or server-side session storage.
4. **Usage analytics:** Google Analytics 4 (first-party `_ga` cookies) measures aggregate page views when `PUBLIC_GA_MEASUREMENT_ID` is set at build time. It never receives PDF contents, and the URL and title of `/<digits>` pages that are not company NITs (possible cédulas) are replaced with a generic placeholder before being sent to Google.

## Reporting a Vulnerability

If you discover a security or privacy issue (for example, a path that could inadvertently leak client-side RUT fields or natural-person identifiers to the server), please do not open a public issue first. Report it privately via GitHub Security Advisories or contact the maintainer through [colfirma.com/contacto](https://colfirma.com/contacto).
