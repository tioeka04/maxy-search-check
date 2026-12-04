import { cut, type SiteRule } from "./types";

const rule: SiteRule = {
  id: "QUERY_DUPLICATE",
  severity: "P1",
  scope: "site",
  title: "Satu halaman terbuka di banyak alamat ?query",
  check(ctx) {
    const groups = new Map<string, string[]>();
    for (const p of ctx.run.pages) {
      if (p.status !== 200) continue;
      const u = new URL(p.url);
      if (!u.search) continue;
      if (p.canonical) { try { if (!new URL(p.canonical).search) continue; } catch { /* canonical rusak: tetap laporkan */ } }
      const base = u.origin + u.pathname;
      groups.set(base, [...(groups.get(base) ?? []), u.search]);
    }
    const skipped = ctx.run.queryVariantsSkipped ?? 0;
    return [...groups].map(([base, qs]) => ({
      url: base,
      message: `Halaman ini juga terbuka di ${qs.length} alamat dengan ?query tanpa canonical, jadi Google melihatnya sebagai halaman kembar`,
      evidence: cut(`${qs.join(" , ")}${skipped ? ` | ${skipped} varian lain di seluruh situs tidak diperiksa untuk hemat jatah` : ""}`),
    }));
  },
};
export default rule;
