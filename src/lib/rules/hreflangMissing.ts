import { cut, type SiteRule } from "./types";

const rule: SiteRule = {
  id: "HREFLANG_MISSING",
  severity: "P1",
  scope: "site",
  title: "Versi bahasa tidak dihubungkan (hreflang)",
  check(ctx) {
    const ok = ctx.run.pages.filter((p) => p.status === 200);
    const langVariants = ok.filter((p) => /[?&]lang=|\/(id|en)(\/|$)/i.test(new URL(p.url).pathname + new URL(p.url).search));
    const langs = new Set(ok.map((p) => p.contentLang).filter(Boolean));
    if (!langVariants.length && langs.size < 2) return [];
    if (ok.some((p) => (p.hreflang ?? []).length)) return [];
    const sample = langVariants.slice(0, 3).map((p) => p.url);
    return [{
      url: ctx.run.domain,
      message: `Situs punya versi bahasa berbeda (${langVariants.length} URL varian bahasa${langs.size > 1 ? `, isi ${[...langs].join(" & ")}` : ""}), tapi tidak ada satu pun <link rel="alternate" hreflang>. Google tidak tahu mana versi Indonesia dan mana versi Inggris, sehingga bisa dianggap halaman kembar.`,
      evidence: cut(`contoh: ${sample.join(" , ") || "-"}`),
    }];
  },
};
export default rule;
