import type { APIRoute } from "astro";

const LAST_MOD = "2026-12-18";

const URLS = [
  { loc: "https://rnit.co/", changefreq: "weekly", priority: "1.0" },
  { loc: "https://rnit.co/about", changefreq: "monthly", priority: "0.7" },
  { loc: "https://rnit.co/contact", changefreq: "monthly", priority: "0.6" },
  { loc: "https://rnit.co/privacy", changefreq: "monthly", priority: "0.6" },
];

export const GET: APIRoute = () => {
  const entries = URLS.map(
    ({ loc, changefreq, priority }) =>
      `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${LAST_MOD}</lastmod>\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>\n  </url>`,
  ).join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`;

  return new Response(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
    },
  });
};
