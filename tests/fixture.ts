/** Simulasi maxy.academy dengan masalah persis seperti checklist uji U1–U8. Tanpa jaringan. */
import type { Fetcher } from "../src/lib/fetcher";

const page = (o: { title?: string; lang?: string; desc?: string; canonical?: string; body: string; links?: string[]; h1?: string; jsonld?: boolean }) => `<!doctype html>
<html lang="${o.lang ?? "en"}"><head>${o.title !== undefined ? `<title>${o.title}</title>` : ""}
${o.desc ? `<meta name="description" content="${o.desc}">` : ""}${o.canonical ? `<link rel="canonical" href="${o.canonical}">` : ""}
${o.jsonld ? `<script type="application/ld+json">{"@context":"https://schema.org","@type":"Organization","name":"X"}</script>` : ""}
</head><body>${o.h1 ? `<h1>${o.h1}</h1>` : ""}<nav>${(o.links ?? []).map((l) => `<a href="${l}">${l}</a>`).join(" ")}</nav><p>${o.body}</p><img src="/a.png"></body></html>`;

const words = (n: number) => Array.from({ length: n }, (_, i) => `kata${i}`).join(" ");
const NAV = ["/", "/enterprise", "/sektor/k-12", "/sektor/university", "/login", "/hilang", "mailto:a@b.c", "#top", "/brosur.pdf"];

const SITEMAP = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${["/", "/browse-courses", "/login", "/browse-courses/course/bootcamp/backend?payment_link=abcd", "/products/upskilling", "/rahasia"]
  .map((p) => `<url><loc>https://maxy.academy${p.replace("&", "&amp;")}</loc><lastmod>2024-08-22T11:41:45+00:00</lastmod></url>`).join("\n")}
</urlset>`;

export const requests: string[] = [];

export const mockFetcher: Fetcher = async (url) => {
  requests.push(url);
  const u = new URL(url);
  const html = (b: string, status = 200) => new Response(b, { status, headers: { "content-type": "text/html; charset=utf-8" } });
  if (u.pathname === "/robots.txt") return new Response("User-agent: *\nDisallow: /rahasia\nSitemap: https://maxy.academy/sitemap.xml\n", { status: 200, headers: { "content-type": "text/plain" } });
  if (u.pathname === "/sitemap.xml") return new Response(SITEMAP, { status: 200, headers: { "content-type": "application/xml" } });
  if (u.pathname === "/lama") return new Response(null, { status: 301, headers: { location: "/lama2" } });
  if (u.pathname === "/lama2") return new Response(null, { status: 301, headers: { location: "/enterprise" } });
  switch (u.pathname) {
    case "/": return html(page({ title: "Home | Maxy Academy", desc: "Maxy Academy trains digital and AI talent: bootcamp, real projects, then an internship.", h1: "From your first class", body: words(300), links: [...NAV, "/lama", "https://evil.example.com/x"] }));
    case "/enterprise": return html(page({ title: "", h1: "AI for companies", body: words(250), links: NAV }));
    case "/sektor/k-12": return html(page({ title: "AI curriculum & teacher training for schools | Maxy Academy", desc: "Applied AI and digital literacy for K-12 students plus certification for teachers and school leaders.", h1: "K-12", body: words(250) }));
    case "/sektor/university": return html(page({ title: "Home | Maxy Academy", lang: "id", desc: "Pelatihan AI untuk dosen dan perguruan tinggi bersama Maxy Academy di seluruh Indonesia.", canonical: "https://maxy.academy/sektor/university", h1: "Kampus", body: words(250), jsonld: true }));
    case "/browse-courses": return html(page({ title: "Browse classes | Maxy Academy", h1: "Classes", body: words(50) }));
    case "/products/upskilling": return html(page({ title: "Upskilling | Maxy Academy", h1: "Upskilling", body: words(250) }));
    case "/login": return html(page({ title: "Login", h1: "Login", body: words(20) }));
    case "/browse-courses/course/bootcamp/backend": return html(page({ title: "Backend", h1: "Backend", body: words(220) }));
    default: return html("<h1>Not found</h1>", 404);
  }
};
