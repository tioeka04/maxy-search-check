import { test } from "node:test";
import assert from "node:assert/strict";
import { crawl } from "../src/lib/crawler";
import { allFindings } from "../src/lib/rules";
import type { Run } from "../src/lib/types";
import { mockFetcher, requests } from "./fixture";

const newRun = (): Run => ({ id: "2026-12-04T09-30-00", domain: "https://maxy.academy", startedAt: new Date().toISOString(), status: "running", pagesCrawled: 0, maxPages: 50, score: 100, counts: { P0: 0, P1: 0, P2: 0 }, siteChecks: [], pages: [] });

let run: Run;
const has = (rule: string, urlPart?: string) => allFindings(run).some((f) => f.ruleId === rule && (!urlPart || (f.url ?? "").includes(urlPart)));

test("crawl simulasi MAXY", async () => {
  run = await crawl(newRun(), { domain: "https://maxy.academy", maxPages: 50, fetcher: mockFetcher, intervalMs: 0, allowed: ["maxy.academy"] });
  assert.equal(run.status, "done");
  assert.ok(run.pagesCrawled >= 8);
});

test("U1: /enterprise tanpa judul, meta, canonical", () => {
  assert.ok(has("TITLE_MISSING", "/enterprise"));
  assert.ok(has("META_DESC_MISSING", "/enterprise"));
  assert.ok(has("CANONICAL_MISSING", "/enterprise"));
});
test("U2: lang=en terdeteksi", () => assert.ok(has("LANG_NOT_ID", "/sektor/k-12")));
test("U3: sitemap usang", () => assert.ok(has("SITEMAP_STALE")));
test("U4: /login dan ?payment_link di sitemap", () => {
  assert.ok(has("SITEMAP_JUNK", "/login"));
  assert.ok(has("SITEMAP_JUNK", "payment_link"));
});
test("U5: /enterprise dan /sektor/* tidak ada di sitemap", () => {
  assert.ok(has("SITEMAP_MISSING_IMPORTANT", "/enterprise"));
  assert.ok(has("SITEMAP_MISSING_IMPORTANT", "/sektor/k-12"));
  assert.ok(!has("SITEMAP_MISSING_IMPORTANT", "/login"), "halaman login tidak dianggap penting");
});
test("U6: www dan non-www sama-sama 200", () => assert.ok(has("HOST_DUPLICATE")));
test("U7: tidak ada JSON-LD", () => {
  assert.ok(has("NO_JSONLD", "/enterprise"));
  assert.ok(!has("NO_JSONLD", "/sektor/university"));
});
test("U8: URL tidak ada tercatat 404 dan crawl tetap jalan", () => {
  const p = run.pages.find((x) => x.requestedUrl.endsWith("/hilang"));
  assert.equal(p?.status, 404);
  assert.ok(has("BROKEN_PAGE", "/hilang"));
});
test("etika: robots.txt dipatuhi, tidak keluar domain, tidak buka file/mailto", () => {
  assert.ok(!requests.some((r) => r.includes("/rahasia")));
  assert.ok(!requests.some((r) => r.includes("evil.example.com")));
  assert.ok(!requests.some((r) => r.endsWith(".pdf") || r.startsWith("mailto")));
});
test("redirect chain dan judul duplikat", () => {
  assert.ok(has("REDIRECT_CHAIN", "/lama"));
  assert.ok(has("TITLE_DUPLICATE", "/sektor/university"));
});
test("skor dan jumlah konsisten", () => {
  assert.ok(run.score >= 0 && run.score < 100);
  assert.ok(run.counts.P0 > 0 && run.counts.P1 > 0 && run.counts.P2 > 0);
});
