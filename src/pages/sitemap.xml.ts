import type { APIRoute } from "astro";

const SITE = "https://johelostudio.com";

interface SitemapEntry {
  path: string;
  changefreq: "weekly" | "monthly" | "yearly";
  priority: string;
  bilingual?: boolean;
}

const ROUTES: SitemapEntry[] = [
  { path: "/", changefreq: "weekly", priority: "1.0", bilingual: true },
  { path: "/planes", changefreq: "weekly", priority: "0.9", bilingual: true },
  { path: "/servicios/edicion-video-bucaramanga", changefreq: "weekly", priority: "0.9", bilingual: false },
  { path: "/servicios/diseno-web-bucaramanga", changefreq: "weekly", priority: "0.9", bilingual: false },
  { path: "/servicios/identidad-empaques-bucaramanga", changefreq: "weekly", priority: "0.85", bilingual: false },
  { path: "/agendar", changefreq: "weekly", priority: "0.8", bilingual: true },
  { path: "/privacidad", changefreq: "yearly", priority: "0.3", bilingual: false },
];

export const GET: APIRoute = async () => {
  const lastmod = new Date().toISOString().slice(0, 10);

  const urlsXml = ROUTES.map((route) => {
    const loc = `${SITE}${route.path}`;
    const enLoc = route.path === "/" ? `${SITE}/?lang=en` : `${SITE}${route.path}?lang=en`;
    const alternates = route.bilingual
      ? `
    <xhtml:link rel="alternate" hreflang="es-CO" href="${loc}" />
    <xhtml:link rel="alternate" hreflang="es" href="${loc}" />
    <xhtml:link rel="alternate" hreflang="en" href="${enLoc}" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${loc}" />`
      : "";

    return `  <url>
    <loc>${loc}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${route.changefreq}</changefreq>
    <priority>${route.priority}</priority>${alternates}
  </url>`;
  }).join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urlsXml}
</urlset>
`;

  return new Response(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
};
