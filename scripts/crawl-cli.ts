/**
 * Jalankan pemeriksaan dari terminal tanpa membuka web:
 *   npm run crawl -- https://www.maxy.academy 200
 * Hasil tersimpan di data/runs/ dan langsung muncul di aplikasi web.
 */
import { crawl, originOf } from "../src/lib/crawler";
import { isAllowedHost, MAX_PAGES_LIMIT } from "../src/lib/config";
import { newRunId, saveRun } from "../src/lib/store";
import type { Run } from "../src/lib/types";

async function main() {
  const domain = process.argv[2] ?? "https://www.maxy.academy";
  const max = Math.min(MAX_PAGES_LIMIT, Math.max(1, Number(process.argv[3] ?? 200) || 200));
  const origin = originOf(domain);
  if (!isAllowedHost(new URL(origin).hostname)) { console.error("Domain tidak ada di ALLOWED_DOMAINS"); process.exit(1); }
  const run: Run = { id: newRunId(), domain: origin, startedAt: new Date().toISOString(), status: "running", pagesCrawled: 0, maxPages: max, score: 100, counts: { P0: 0, P1: 0, P2: 0 }, siteChecks: [], pages: [] };
  console.log(`Memeriksa ${origin} (maks ${max} halaman)…`);
  await crawl(run, { domain: origin, maxPages: max, onProgress: async (r) => { console.log(`  ${r.pagesCrawled} halaman`); await saveRun(r); } });
  await saveRun(run);
  console.log(`Selesai. Skor ${run.score} · P0 ${run.counts.P0} · P1 ${run.counts.P1} · P2 ${run.counts.P2}`);
  console.log(`Buka http://127.0.0.1:3000/runs/${run.id}`);
}
main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
