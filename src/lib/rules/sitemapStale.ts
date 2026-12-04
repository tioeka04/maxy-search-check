import { cut, type SiteRule } from "./types";

const rule: SiteRule = {
  id: "SITEMAP_STALE",
  severity: "P1",
  scope: "site",
  title: "Sitemap usang",
  check(ctx) {
    const lm = (ctx.run.sitemap?.lastmods ?? []).filter(Boolean);
    if (!lm.length) return [];
    const days = lm.map((d) => d.slice(0, 10));
    const freq = new Map<string, number>(); days.forEach((d) => freq.set(d, (freq.get(d) ?? 0) + 1));
    const [topDay, topN] = [...freq.entries()].sort((a, b) => b[1] - a[1])[0];
    const share = topN / days.length;
    const newest = days.slice().sort().pop()!;
    const ageDays = (Date.now() - Date.parse(newest)) / 86_400_000;
    if (share <= 0.8 && ageDays <= 365) return [];
    return [{ url: ctx.run.sitemap?.url, message: share > 0.8 ? `${Math.round(share * 100)}% URL di sitemap punya tanggal update yang sama (${topDay})` : `Tanggal update terbaru di sitemap sudah ${Math.round(ageDays)} hari lalu`, evidence: `lastmod terbanyak: ${topDay} (${topN} dari ${days.length}), terbaru: ${newest}` }];
  },
};
export default rule;
