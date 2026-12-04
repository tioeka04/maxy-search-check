import { toCsv } from "./csv";
import { allFindings } from "./rules";
import type { Run } from "./types";

const ORDER = { P0: 0, P1: 1, P2: 2 } as const;

export function findingsCsv(run: Run) {
  const rows = allFindings(run)
    .sort((a, b) => ORDER[a.severity] - ORDER[b.severity] || a.ruleId.localeCompare(b.ruleId))
    .map((f) => [f.severity, f.ruleId, f.message, f.url ?? "", f.evidence]);
  return toCsv(["severity", "ruleId", "pesan", "url", "bukti"], rows);
}

export function pagesCsv(run: Run) {
  return toCsv(
    ["url", "status", "di_sitemap", "kedalaman", "judul", "panjang_judul", "meta_description", "canonical", "lang", "h1", "jumlah_kata", "json_ld", "jumlah_temuan"],
    run.pages.map((p) => [p.url, p.status, p.inSitemap ? "ya" : "tidak", p.depth, p.title ?? "", p.title?.length ?? 0, p.metaDescription ?? "", p.canonical ?? "", p.lang ?? "", p.h1.join(" | "), p.wordCount, p.jsonLdTypes.join(" "), p.findings.length]),
  );
}

/** Ringkasan per aturan untuk dashboard. */
export function groupByRule(run: Run) {
  const map = new Map<string, { ruleId: string; severity: "P0" | "P1" | "P2"; count: number; sample: string; pageRule: boolean }>();
  const pageIds = new Set(run.pages.flatMap((p) => p.findings.map((f) => f.ruleId)));
  for (const f of allFindings(run)) {
    const g = map.get(f.ruleId) ?? { ruleId: f.ruleId, severity: f.severity, count: 0, sample: f.message, pageRule: pageIds.has(f.ruleId) };
    g.count++;
    map.set(f.ruleId, g);
  }
  return [...map.values()].sort((a, b) => ORDER[a.severity] - ORDER[b.severity] || b.count - a.count);
}
