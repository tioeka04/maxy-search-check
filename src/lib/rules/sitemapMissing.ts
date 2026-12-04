import { cut, type SiteRule } from "./types";

const rule: SiteRule = {
  id: "SITEMAP_MISSING",
  severity: "P0",
  scope: "site",
  title: "Sitemap tidak ada",
  check(ctx) {
    if (ctx.run.sitemap?.found) return [];
    return [{ url: ctx.run.sitemap?.url, message: "Tidak ada sitemap.xml yang bisa dibaca Google", evidence: `Tidak ditemukan di ${ctx.run.sitemap?.url ?? "/sitemap.xml"}` }];
  },
};
export default rule;
