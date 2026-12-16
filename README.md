# rnit.co

Atajo de verificación de NIT en Colombia (`rnit.co/<NIT>`) y lector local de RUT en PDF (Formulario 001 de la DIAN) 100% en el navegador.

## Qué hace

- **`rnit.co/<NIT>`**: acepta NITs con o sin puntos y dígito de verificación (`/890903938`, `/890.903.938-8`), muestra una ficha de verificación rápida con tarjeta OpenGraph dinámica para WhatsApp/LinkedIn (`/og/<NIT>.png`) y enlaza a la ficha completa en [colfirma.com](https://colfirma.com).
- **Lector local de RUT PDF**: usa `pdfjs-dist` en el navegador para extraer NIT, DV, razón social o nombre, ubicación, dirección, correo, teléfono, códigos CIIU y responsabilidades fiscales (Casilla 53) de uno o varios RUTs a la vez, con exportación en un clic para Excel/Google Sheets (TSV), CSV y JSON.
- **Privacidad por diseño**: los archivos PDF nunca se suben al servidor y las cédulas / personas naturales nunca se consultan contra la API.

## Desarrollo local

```bash
pnpm install
pnpm dev
```

Abre `http://localhost:4321`.

## Scripts

- `pnpm test` — ejecuta las pruebas unitarias con Vitest
- `pnpm typecheck` — ejecuta `astro check`
- `pnpm check` — ejecuta Biome (`biome check src`)
- `pnpm build` — genera el build de producción para Cloudflare Workers con Static Assets

## Despliegue en Cloudflare

Configurado con Astro + `@astrojs/cloudflare`. En el plan gratuito de Cloudflare Workers (límite de 1 MB comprimido), puedes definir la variable de entorno `COLFIRMA_OG_URL` para delegar la generación PNG de `/og/<NIT>.png` a una ruta `next/og` cacheada en el borde.
