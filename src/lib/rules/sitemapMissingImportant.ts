import { cut, type SiteRule } from "./types";
import { LOGIN_LIKE } from "../urls";

const rule: SiteRule = {
  id: "SITEMAP_MISSING_IMPORTANT",
  severity: "P1",
  scope: "site",
  title: "Halaman penting tidak ada di sitemap",
  check(ctx) {
    if (!ctx.run.sitemap?.found) return [];
    return ctx.run.pages
      .filter((p) => p.status === 200 && p.depth >= 0 && !p.inSitemap && !new URL(p.url).search && !LOGIN_LIKE.test(new URL(p.url).pathname) && !/noindex/i.test(p.robotsMeta ?? ""))
      .map((p) => ({ url: p.url, message: "Halaman ini bisa dibuka dari menu/link, tapi tidak ada di sitemap (URL dengan ?query tidak dihitung)", evidence: cut(`depth ${p.depth} | ditautkan dari: ${(p.linkedFrom ?? []).slice(0, 2).join(", ") || "-"}`) }));
  },
};
export default rule;
