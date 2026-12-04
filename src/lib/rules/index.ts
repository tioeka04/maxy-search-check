import { targetLang } from "../config";
import type { Finding, Run } from "../types";
import { siteKey } from "../urls";
import { RULES } from "./registry";
import type { RuleContext } from "./types";

export { RULES };

export const SEVERITY_WEIGHT = { P0: 5, P1: 2, P2: 0.5 } as const;
export const SCORE_FORMULA = "Skor = 100 − (P0 × 5 + P1 × 2 + P2 × 0,5), dihitung per aturan unik per halaman, minimum 0";

export const RULE_SCORE_FORMULA = "Skor jenis masalah = 100 − (jenis P0 × 10 + jenis P1 × 4 + jenis P2 × 1). Satu jenis masalah dihitung sekali berapa pun halamannya. Pelengkap, bukan rumus PRD";

/** Skor pelengkap: tiap jenis masalah dihitung sekali, jadi skor bergerak setiap satu jenis masalah dibereskan. */
export function computeRuleScore(findings: Finding[]) {
  const kinds = new Map(findings.map((f) => [f.ruleId, f.severity]));
  let pen = 0;
  for (const sev of kinds.values()) pen += sev === "P0" ? 10 : sev === "P1" ? 4 : 1;
  return Math.max(0, 100 - pen);
}

export function computeScore(findings: Finding[]) {
  const seen = new Set<string>();
  const counts = { P0: 0, P1: 0, P2: 0 };
  for (const f of findings) {
    const key = `${f.ruleId}|${f.url ?? "site"}`;
    if (seen.has(key)) continue;
    seen.add(key);
    counts[f.severity]++;
  }
  const raw = 100 - (counts.P0 * 5 + counts.P1 * 2 + counts.P2 * 0.5);
  return { score: Math.max(0, Math.round(raw * 10) / 10), counts };
}

/** Jalankan semua aturan pada hasil crawl, isi findings, skor, dan jumlah. */
export function evaluate(run: Run, lang = targetLang()): Run {
  const ok = run.pages.filter((p) => p.status === 200);
  // Hitung judul per PATH unik: varian ?query dari halaman yang sama tidak dianggap duplikat.
  const titlePaths = new Map<string, Set<string>>();
  ok.forEach((p) => { if (!p.title) return; const s = titlePaths.get(p.title) ?? new Set(); s.add(new URL(p.url).pathname); titlePaths.set(p.title, s); });
  const titleCount = new Map([...titlePaths].map(([t, s]) => [t, s.size]));
  const ctx: RuleContext = { run, targetLang: lang, titleCount, sitemapSet: new Set((run.sitemap?.urls ?? []).map((u) => siteKey(u, run.domain) ?? u)), variantUrls: new Set() };
  // Varian ?query yang path dasarnya juga diperiksa tidak dinilai ulang (cegah hitungan 3x untuk halaman yang sama).
  const basePaths = new Set(ok.filter((p) => !new URL(p.url).search).map((p) => new URL(p.url).origin + new URL(p.url).pathname));
  ctx.variantUrls = new Set(ok.filter((p) => { const u = new URL(p.url); return u.search && basePaths.has(u.origin + u.pathname); }).map((p) => p.url));
  for (const p of run.pages) p.findings = [];
  run.evaluatedPages = ok.filter((p) => !ctx.variantUrls.has(p.url) && !/noindex/i.test(p.robotsMeta ?? "")).length;
  const siteChecks: Finding[] = [];
  for (const rule of RULES) {
    if (rule.scope === "page") {
      for (const p of ok) {
        // Halaman noindex tidak akan tampil di Google: cukup laporkan noindex-nya, jangan ditambah temuan lain.
        if (rule.id !== "NOINDEX" && /noindex/i.test(p.robotsMeta ?? "")) continue;
        if (!rule.includeVariants && ctx.variantUrls.has(p.url)) continue;
        const f = rule.check(p, ctx);
        if (f) p.findings.push({ ...f, ruleId: rule.id, severity: rule.severity, url: p.url });
      }
    } else {
      for (const f of rule.check(ctx)) siteChecks.push({ ...f, ruleId: rule.id, severity: rule.severity });
    }
  }
  run.siteChecks = siteChecks;
  const all = [...siteChecks, ...run.pages.flatMap((p) => p.findings)];
  const { score, counts } = computeScore(all);
  run.score = score;
  run.ruleScore = computeRuleScore(all);
  run.counts = counts;
  return run;
}

export function allFindings(run: Run): Finding[] {
  return [...run.siteChecks, ...run.pages.flatMap((p) => p.findings)];
}

export function ruleMeta(id: string) {
  return RULES.find((r) => r.id === id);
}
