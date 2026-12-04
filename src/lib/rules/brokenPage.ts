import { cut, type SiteRule } from "./types";

const rule: SiteRule = {
  id: "BROKEN_PAGE",
  severity: "P0",
  scope: "site",
  title: "Halaman rusak (4xx/5xx)",
  check(ctx) {
    return ctx.run.pages.filter((p) => (p.status >= 400 && p.status !== 429) || p.status === 0).map((p) => ({
      url: p.requestedUrl,
      message: p.status === 0 ? `Halaman tidak bisa dibuka (${p.error ?? "gagal"})`
        : /^\/(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)*\.(com|id|org|net|ac\.id|co\.id|io)(\/|$)/i.test(new URL(p.requestedUrl).pathname)
          ? `Status ${p.status}: link ditulis tanpa https:// sehingga browser menganggapnya halaman di dalam situs`
          : `Halaman mengembalikan status ${p.status}`,
      evidence: cut(`status ${p.status}${p.linkedFrom?.length ? ` | ditautkan dari: ${p.linkedFrom.slice(0, 3).join(", ")}` : p.inSitemap ? " | tercantum di sitemap" : ""}`),
    }));
  },
};
export default rule;
