import { XMLParser } from "fast-xml-parser";

const parser = new XMLParser({ ignoreAttributes: true, processEntities: true });
const arr = <T,>(x: T | T[] | undefined): T[] => (x === undefined ? [] : Array.isArray(x) ? x : [x]);

export type ParsedSitemap = { kind: "urlset" | "index" | "invalid"; locs: string[]; lastmods: string[] };

export function parseSitemap(xml: string): ParsedSitemap {
  try {
    const doc = parser.parse(xml);
    if (doc.urlset) {
      const urls = arr<{ loc?: string; lastmod?: string }>(doc.urlset.url);
      return { kind: "urlset", locs: urls.map((u) => String(u.loc ?? "").trim()).filter(Boolean), lastmods: urls.map((u) => String(u.lastmod ?? "").trim()) };
    }
    if (doc.sitemapindex) {
      const sms = arr<{ loc?: string }>(doc.sitemapindex.sitemap);
      return { kind: "index", locs: sms.map((s) => String(s.loc ?? "").trim()).filter(Boolean), lastmods: [] };
    }
  } catch { /* jatuh ke invalid */ }
  return { kind: "invalid", locs: [], lastmods: [] };
}
