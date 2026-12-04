import * as cheerio from "cheerio";

export type Extracted = {
  title: string | null;
  metaDescription: string | null;
  canonical: string | null;
  robotsMeta: string | null;
  lang: string | null;
  h1: string[];
  h2Count: number;
  wordCount: number;
  imagesWithoutAlt: number;
  links: string[];
  jsonLdTypes: string[];
  ogTitle: string | null;
  ogImage: string | null;
  /** Bahasa isi halaman menurut teksnya: "id", "en", atau null bila tidak jelas. */
  contentLang: string | null;
  /** Isi <link rel="alternate" hreflang>: "id → https://..." */
  hreflang: string[];
  /** Cuplikan HTML asli sebagai bukti: tag <html> dan tag SEO di <head>. */
  headSnippet: string;
};

const ID_WORDS = new Set("yang dan untuk dengan di ini itu dari ke kami anda kamu akan dalam tidak pada bisa lebih juga adalah atau sebagai karier karir pelatihan kelas belajar program peserta mulai daftar sekarang tentang kerja impianmu bersama melalui menjadi".split(" "));
const EN_WORDS = new Set("the and for with to of in is your you our we this that are will from on by can more as about learn career training class program start now join get be have it".split(" "));

/** Deteksi bahasa isi sederhana berdasarkan kata umum. Cukup untuk membedakan Indonesia vs Inggris. */
export function detectLang(text: string): string | null {
  let id = 0, en = 0;
  for (const w of text.toLowerCase().match(/[a-z]+/g) ?? []) { if (ID_WORDS.has(w)) id++; else if (EN_WORDS.has(w)) en++; }
  if (id + en < 8) return null;
  if (id >= en * 1.5) return "id";
  if (en >= id * 1.5) return "en";
  return null;
}

const clean = (s: string | undefined | null) => {
  if (s == null) return null;
  const t = s.replace(/\s+/g, " ").trim();
  return t.length ? t : null;
};

function collectTypes(node: unknown, out: Set<string>) {
  if (Array.isArray(node)) { node.forEach((n) => collectTypes(n, out)); return; }
  if (node && typeof node === "object") {
    const o = node as Record<string, unknown>;
    const t = o["@type"];
    if (typeof t === "string") out.add(t);
    else if (Array.isArray(t)) t.forEach((x) => typeof x === "string" && out.add(x));
    if (o["@graph"]) collectTypes(o["@graph"], out);
  }
}

/** Ekstrak field SEO dari HTML mentah (tanpa menjalankan JavaScript). */
export function extract(html: string, baseUrl: string): Extracted {
  const $ = cheerio.load(html);
  $("br").replaceWith(" "); // "Akselerasi<br>Karier" dibaca sebagai dua kata, bukan "AkselerasiKarier"
  const titleTag = $("head title").first().text() || $("title").first().text();
  const types = new Set<string>();
  $('script[type="application/ld+json"]').each((_, el) => {
    try { collectTypes(JSON.parse($(el).contents().text()), types); } catch { types.add("INVALID_JSON"); }
  });
  const links: string[] = [];
  $("a[href]").each((_, el) => {
    const href = ($(el).attr("href") ?? "").trim();
    if (!href || /^(mailto:|tel:|javascript:|#)/i.test(href)) return;
    try {
      const u = new URL(href, baseUrl);
      if (u.protocol !== "http:" && u.protocol !== "https:") return;
      u.hash = "";
      links.push(u.toString());
    } catch { /* abaikan href rusak */ }
  });
  const imgs = $("img");
  let noAlt = 0;
  imgs.each((_, el) => { if ($(el).attr("alt") === undefined) noAlt++; });
  const $body = $("body").clone();
  $body.find("script,style,noscript,template,svg").remove();
  const text = $body.text().replace(/\s+/g, " ").trim();
  const canonicalHref = $('link[rel="canonical"]').first().attr("href");
  let canonical: string | null = null;
  if (canonicalHref) { try { canonical = new URL(canonicalHref, baseUrl).toString(); } catch { canonical = canonicalHref; } }
  const snippet = [
    (/<html\b[^>]*>/i.exec(html)?.[0] ?? "<html> tidak ditemukan"),
    ...$("head title, head meta[name='description' i], head meta[name='robots' i], head link[rel='canonical'], head link[rel='alternate'][hreflang], head meta[property^='og:']").map((_, el) => $.html(el)).get(),
    ...$('script[type="application/ld+json"]').map((_, el) => $.html(el).slice(0, 300)).get(),
  ].join("\n").slice(0, 2500);
  const hreflang = $('link[rel="alternate"][hreflang]').map((_, el) => `${$(el).attr("hreflang")} → ${$(el).attr("href") ?? ""}`).get().slice(0, 20);
  return {
    title: clean(titleTag),
    metaDescription: clean($('meta[name="description" i]').first().attr("content")),
    canonical,
    robotsMeta: clean($('meta[name="robots" i]').first().attr("content")),
    lang: clean($("html").attr("lang")),
    h1: $("h1").map((_, el) => clean($(el).text()) ?? "").get(),
    h2Count: $("h2").length,
    wordCount: text ? text.split(" ").length : 0,
    imagesWithoutAlt: noAlt,
    links: [...new Set(links)],
    jsonLdTypes: [...types],
    ogTitle: clean($('meta[property="og:title"]').first().attr("content")),
    ogImage: clean($('meta[property="og:image"]').first().attr("content")),
    contentLang: detectLang(`${titleTag} ${$("h1").text()} ${text.slice(0, 6000)}`),
    hreflang,
    headSnippet: snippet,
  };
}
