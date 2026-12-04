import JSZip from "jszip";
import { XMLValidator } from "fast-xml-parser";
import { z } from "zod";
import { toCsv } from "./csv";
import { findingsCsv } from "./reports";
import type { Run } from "./types";
import { LOGIN_LIKE } from "./urls";
import { buildPlan } from "./plan";

const httpsUrl = z.string().trim().max(500).refine((v) => { try { return ["https:", "http:"].includes(new URL(v).protocol); } catch { return false; } }, "Harus URL http/https lengkap");
const short = (n: number) => z.string().trim().max(n);

export const fixkitInputSchema = z.object({
  host: z.enum(["www", "non-www"]),
  organization: z.object({
    name: short(120).min(1, "Nama organisasi wajib"),
    url: httpsUrl,
    logo: httpsUrl.or(z.literal("")),
    sameAs: z.array(httpsUrl).max(10),
  }),
  courses: z.array(z.object({ name: short(150).min(1), description: short(500).min(1), url: httpsUrl.or(z.literal("")) })).max(30),
  faqPageUrl: httpsUrl.or(z.literal("")),
  faqs: z.array(z.object({ q: short(300).min(1), a: short(1500).min(1) })).max(30),
  redirects: z.array(z.object({ from: short(300), to: short(500) })).max(200),
}).strict();
export type FixkitInput = z.infer<typeof fixkitInputSchema>;

export type FixkitFiles = Record<string, string>;
export type FixkitResult = { ok: true; files: FixkitFiles; warnings: string[] } | { ok: false; errors: string[] };

const xmlEsc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
/** JSON-LD aman di dalam <script>: cegah penutupan tag lebih awal. */
const ldJson = (o: unknown) => JSON.stringify(o, null, 2).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");

function siteHost(run: Run, choice: "www" | "non-www") {
  const h = new URL(run.domain).hostname.replace(/^www\./, "");
  return choice === "www" ? `www.${h}` : h;
}
function withHost(u: string, host: string) { const x = new URL(u); x.hostname = host; x.protocol = "https:"; return x.toString(); }

export function indexablePages(run: Run) {
  return run.pages.filter((p) => {
    if (p.status !== 200) return false;
    const u = new URL(p.url);
    if (u.search || LOGIN_LIKE.test(u.pathname) || /noindex/i.test(p.robotsMeta ?? "")) return false;
    if (p.canonical) { try { const c = new URL(p.canonical); if (c.pathname.replace(/\/$/, "") !== u.pathname.replace(/\/$/, "")) return false; } catch { return false; } }
    return true;
  });
}

export function buildSitemap(run: Run, choice: "www" | "non-www", today = new Date().toISOString().slice(0, 10)) {
  const host = siteHost(run, choice);
  const urls = [...new Set(indexablePages(run).map((p) => withHost(p.url, host)))].sort();
  const body = urls.map((u) => `  <url>\n    <loc>${xmlEsc(u)}</loc>\n    <lastmod>${today}</lastmod>\n  </url>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}

export function buildMetaCsv(run: Run, choice: "www" | "non-www") {
  const host = siteHost(run, choice);
  const rows = indexablePages(run).map((p) => {
    const pr = run.proposals?.[p.url];
    return [p.url, pr?.title || p.title || "", pr?.description || p.metaDescription || "", withHost(p.url, host)];
  });
  return toCsv(["url", "title", "description", "canonical"], rows);
}

function breadcrumb(url: string, titles: Map<string, string>) {
  const u = new URL(url);
  const parts = u.pathname.split("/").filter(Boolean);
  const items = [{ name: "Beranda", item: `${u.origin}/` }];
  let acc = "";
  for (const part of parts) {
    acc += `/${part}`;
    const full = `${u.origin}${acc}`;
    items.push({ name: titles.get(full) ?? decodeURIComponent(part).replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()), item: full });
  }
  return { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: it.item })) };
}

export function buildSchemas(run: Run, input: FixkitInput) {
  const host = siteHost(run, input.host);
  const blocks: { place: string; obj: Record<string, unknown> }[] = [];
  const org: Record<string, unknown> = { "@context": "https://schema.org", "@type": "EducationalOrganization", name: input.organization.name, url: input.organization.url };
  if (input.organization.logo) org.logo = input.organization.logo;
  if (input.organization.sameAs.length) org.sameAs = input.organization.sameAs;
  blocks.push({ place: "Beranda (/)", obj: org });
  for (const c of input.courses) {
    const course: Record<string, unknown> = { "@context": "https://schema.org", "@type": "Course", name: c.name, description: c.description, provider: { "@type": "EducationalOrganization", name: input.organization.name, sameAs: input.organization.url } };
    if (c.url) course.url = c.url;
    blocks.push({ place: c.url || "Halaman kelas terkait", obj: course });
  }
  if (input.faqs.length) {
    blocks.push({ place: input.faqPageUrl || "Halaman yang menampilkan FAQ ini", obj: { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: input.faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) } });
  }
  const pages = indexablePages(run).filter((p) => new URL(p.url).pathname !== "/").slice(0, 100);
  const titles = new Map(indexablePages(run).map((p) => [withHost(p.url, host).replace(/\/$/, ""), (run.proposals?.[p.url]?.title || p.title || "").split("|")[0].trim()]));
  for (const p of pages) blocks.push({ place: withHost(p.url, host), obj: breadcrumb(withHost(p.url, host).replace(/\/$/, ""), titles) });
  return blocks;
}

const PATH_RE = /^\/[A-Za-z0-9\-._~/%]*$/;
export function validateRedirect(from: string, to: string, allowedHost: string): string | null {
  if (!PATH_RE.test(from)) return `Alamat lama "${from}" harus diawali / dan tanpa spasi atau karakter khusus`;
  if (PATH_RE.test(to)) return null;
  try {
    const u = new URL(to);
    if (u.protocol !== "https:" || u.hostname.replace(/^www\./, "") !== allowedHost.replace(/^www\./, "")) return `Alamat baru "${to}" harus di domain situs sendiri`;
    if (/\s/.test(to)) return `Alamat baru "${to}" mengandung spasi`;
    return null;
  } catch { return `Alamat baru "${to}" tidak valid`; }
}

export function buildHtaccess(run: Run, input: FixkitInput) {
  const host = siteHost(run, input.host);
  const bare = host.replace(/^www\./, "");
  const other = input.host === "www" ? bare : `www.${bare}`;
  const lines = [
    "# Dibuat oleh MAXY Search Check. Pasang di .htaccess root (Apache, mod_rewrite aktif).",
    "# Uji di staging dulu. Simpan cadangan .htaccess lama sebelum mengganti.",
    "RewriteEngine On",
    "",
    `# 1) Satukan host: ${other} -> ${host} (301)`,
    `RewriteCond %{HTTP_HOST} ^${other.replace(/\./g, "\\.")}$ [NC]`,
    `RewriteRule ^(.*)$ https://${host}/$1 [L,R=301]`,
  ];
  const valid = input.redirects.filter((r) => r.from && r.to && !validateRedirect(r.from, r.to, host));
  if (valid.length) {
    lines.push("", "# 2) URL lama -> URL baru (301)");
    for (const r of valid) lines.push(`Redirect 301 ${r.from} ${PATH_RE.test(r.to) ? `https://${host}${r.to}` : r.to}`);
  }
  return lines.join("\n") + "\n";
}

export function buildGuide(run: Run, input: FixkitInput, schemaCount: number, sitemapCount: number) {
  const host = siteHost(run, input.host);
  return `# Panduan Pemasangan Paket Perbaikan SEO

Dibuat oleh MAXY Search Check dari hasil pemeriksaan \`${run.id}\` (${run.pagesCrawled} halaman, skor ${run.score}).
Host utama yang dipilih: **https://${host}**

Paket ini hanya berisi file dan panduan. Tidak ada yang otomatis berubah di website. Pasang di staging dulu.

## Rencana perbaikan (urut prioritas)

${buildPlan(run).slice(0, 10).map((it, i) => `${i + 1}. **${it.action}** (${it.severity}, ${it.where}). Membereskan ${it.findings} temuan di ${it.pages} halaman.${it.templates.length ? ` Pola URL: ${it.templates.slice(0, 3).map((t) => `\`${t.template}\` (${t.count})`).join(", ")}.` : ""}`).join("\n")}

## Isi paket

| File | Isi |
|---|---|
| sitemap.xml | ${sitemapCount} URL bersih (status 200, tanpa query, tanpa halaman login, tidak noindex) |
| meta.csv | Judul, deskripsi, dan canonical per halaman (usulan tim DM bila ada) |
| schema-jsonld.html | ${schemaCount} blok JSON-LD siap tempel, dengan keterangan halaman tujuannya |
| .htaccess | Redirect host ${input.host === "www" ? "non-www → www" : "www → non-www"} dan redirect URL lama → baru |
| temuan.csv | Semua masalah yang ditemukan, dengan prioritas P0/P1/P2 dan bukti |
| PANDUAN.md | File ini |

## Urutan pemasangan

1. **.htaccess**: gabungkan aturan di file ini ke .htaccess root. Cek bahwa \`https://${host.replace(/^www\./, input.host === "www" ? "" : "www.")}/\` dialihkan (301) ke \`https://${host}/\`.
2. **Judul, deskripsi, canonical (meta.csv)**: isi \`<title>\`, \`<meta name="description">\`, dan \`<link rel="canonical">\` tiap halaman sesuai CSV. Pastikan judul ada di HTML awal, bukan hanya diisi lewat JavaScript.
3. **Bahasa**: untuk halaman berbahasa Indonesia, pastikan \`<html lang="id">\`. Bila ada versi Inggris, beri alamat terpisah (misalnya \`/en/...\`) dan pasang \`hreflang\`.
4. **JSON-LD (schema-jsonld.html)**: tempel tiap blok \`<script type="application/ld+json">\` di \`<head>\` halaman yang tertulis di komentarnya.
5. **sitemap.xml**: ganti sitemap lama. Kolom \`lastmod\` sementara berisi tanggal hari ini; sebaiknya diganti dengan tanggal update asli tiap halaman bila sistem web bisa menyediakannya. Pastikan robots.txt memuat baris \`Sitemap: https://${host}/sitemap.xml\`.

## Cara mengecek hasil

- **Rich Results Test** (https://search.google.com/test/rich-results): masukkan URL halaman yang diberi JSON-LD, pastikan tidak ada error.
- **Schema Markup Validator** (https://validator.schema.org): cek struktur JSON-LD.
- **Google Search Console**: submit sitemap baru, lalu pakai URL Inspection untuk halaman prioritas (misalnya /enterprise).
- **MAXY Search Check**: jalankan pemeriksaan ulang, lalu buka menu Bandingkan untuk melihat masalah yang sudah hilang.
`;
}

export function buildFixkit(run: Run, input: FixkitInput): FixkitResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const host = siteHost(run, input.host);
  for (const r of input.redirects) {
    if (!r.from && !r.to) continue;
    const e = validateRedirect(r.from, r.to, host);
    if (e) errors.push(e);
  }
  const sitemap = buildSitemap(run, input.host);
  const v = XMLValidator.validate(sitemap);
  if (v !== true) errors.push(`sitemap.xml tidak valid: ${v.err.msg}`);
  const urlCount = (sitemap.match(/<loc>/g) ?? []).length;
  if (urlCount === 0) errors.push("sitemap.xml kosong: tidak ada halaman yang layak dimasukkan");
  if (urlCount > 50000) errors.push("sitemap.xml melebihi 50.000 URL");
  const blocks = buildSchemas(run, input);
  const schemaParts: string[] = [];
  for (const b of blocks) {
    const text = ldJson(b.obj);
    try {
      const back = JSON.parse(text) as Record<string, unknown>;
      if (back["@context"] !== "https://schema.org" || !back["@type"]) errors.push(`JSON-LD untuk ${b.place} tidak lengkap`);
    } catch { errors.push(`JSON-LD untuk ${b.place} bukan JSON valid`); }
    schemaParts.push(`<!-- Pasang di: ${b.place.replace(/--/g, "-")} -->\n<script type="application/ld+json">\n${text}\n</script>`);
  }
  if (!input.courses.length) warnings.push("Belum ada data kelas (Course). Isi di form agar JSON-LD Course ikut dibuat.");
  if (!input.faqs.length) warnings.push("Belum ada FAQ. Isi di form agar JSON-LD FAQPage ikut dibuat.");
  if (!run.proposals || !Object.keys(run.proposals).length) warnings.push("Belum ada usulan judul/meta dari editor. meta.csv berisi judul/meta yang sekarang.");
  if (errors.length) return { ok: false, errors };
  return {
    ok: true, warnings,
    files: {
      "sitemap.xml": sitemap,
      "meta.csv": buildMetaCsv(run, input.host),
      "schema-jsonld.html": schemaParts.join("\n\n") + "\n",
      ".htaccess": buildHtaccess(run, input),
      "PANDUAN.md": buildGuide(run, input, blocks.length, urlCount),
      "temuan.csv": findingsCsv(run),
    },
  };
}

export async function zipFixkit(files: FixkitFiles): Promise<Buffer> {
  const zip = new JSZip();
  for (const [name, content] of Object.entries(files)) zip.file(name, content);
  return zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
}
