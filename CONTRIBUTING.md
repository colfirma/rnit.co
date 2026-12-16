# Contributing to rnit.co

Thank you for helping improve `rnit.co`!

## Local Setup

```bash
pnpm install
pnpm dev
```

Before opening a pull request, please verify all checks pass:

```bash
pnpm check
pnpm typecheck
pnpm test
pnpm build
```

## Improving the RUT PDF Parser

DIAN Form 001 layouts vary across years, page sizes (Letter/Legal), and taxpayer types.

- Keep PDF parsing strictly in [`src/lib/rutParser.ts`](src/lib/rutParser.ts) using coordinate-aware extraction (`parseRutTextItems`) so everything stays fast and deterministic in Vitest.
- **Never commit real RUT PDFs or personal taxpayer information** (cédulas, personal emails, addresses, or phone numbers) to the repository, tests, or GitHub issues.
- Add new layout edge cases as **anonymized synthetic `PdfTextItem[]` fixtures** inside [`src/lib/rutParser.test.ts`](src/lib/rutParser.test.ts).
- Any network enrichment must strictly check `isCompanyNit(nit)` (`^[89]\d{8}$`) so natural-person document numbers are never sent off the user's device.

## Coding Standards

- Formatting and linting are enforced by Biome (`pnpm check`).
- Use `tú` (not `usted`) in Spanish user-facing copy.
