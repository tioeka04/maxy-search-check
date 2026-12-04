import { cut, type SiteRule } from "./types";

const rule: SiteRule = {
  id: "SITEMAP_HOST_MISMATCH",
  severity: "P2",
  scope: "site",
  title: "Host di sitemap berbeda",
  check(ctx) {
    const site = new URL(ctx.run.domain).hostname;
    const other = (ctx.run.sitemap?.hosts ?? []).filter((h) => h !== site);
    if (!other.length) return [];
    return [{ url: ctx.run.sitemap?.url, message: "Sitemap memakai host yang berbeda dari situs yang diperiksa", evidence: cut(`situs: ${site} | sitemap: ${ctx.run.sitemap?.hosts.join(", ")}`) }];
  },
};
export default rule;
