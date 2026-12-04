import type { Finding, Page, Run, Severity } from "../types";

export type RuleContext = {
  run: Run;
  targetLang: string;
  titleCount: Map<string, number>;
  sitemapSet: Set<string>;
  /** URL varian ?query yang path dasarnya juga ikut diperiksa (tidak dinilai ulang per halaman). */
  variantUrls: Set<string>;
};

export type PageRule = {
  id: string;
  severity: Severity;
  scope: "page";
  title: string; // nama aturan untuk UI
  /** true = tetap dinilai di varian ?query (mis. ?lang=id). Default: varian dilewati agar tidak dihitung dobel. */
  includeVariants?: boolean;
  /** Hanya dipanggil untuk halaman status 200. */
  check: (page: Page, ctx: RuleContext) => Omit<Finding, "ruleId" | "severity" | "url"> | null;
};

export type SiteRule = {
  id: string;
  severity: Severity;
  scope: "site";
  title: string;
  check: (ctx: RuleContext) => Omit<Finding, "ruleId" | "severity">[];
};

export type Rule = PageRule | SiteRule;

export const cut = (s: string, n = 300) => (s.length > n ? s.slice(0, n - 1) + "…" : s);
