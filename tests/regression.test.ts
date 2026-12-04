import { before, test } from "node:test";
import assert from "node:assert/strict";
import { crawl } from "../src/lib/crawler";
import type { Fetcher } from "../src/lib/fetcher";
import { allFindings } from "../src/lib/rules";
import type { Run } from "../src/lib/types";
import { mockFetcher } from "./fixture";

const blank = (domain: string): Run => ({ id: "2026-12-03T18-00-00", domain, startedAt: "", status: "running", pagesCrawled: 0, maxPages: 50, score: 100, counts: { P0: 0, P1: 0, P2: 0 }, siteChecks: [], pages: [] });
let run: Run;
const of = (id: string) => allFindings(run).filter((f) => f.ruleId === id);

before(async () => {
  // Kasus nyata: mulai dari www, sedangkan sitemap memakai host tanpa www.
  run = await crawl(blank("https://www.maxy.academy"), { domain: "https://www.maxy.academy", maxPages: 50, fetcher: mockFetcher, intervalMs: 0, allowed: ["maxy.academy"] });
});

test("www vs non-www: tiap halaman hanya diperiksa sekali", () => {
  const paths = run.pages.map((p) => new URL(p.requestedUrl).pathname + new URL(p.requestedUrl).search);
  assert.equal(new Set(paths).size, paths.length, `dobel: ${paths.join(", ")}`);
  assert.ok(run.pages.every((p) => new URL(p.requestedUrl).hostname === "www.maxy.academy"));
});

test("www vs non-www: halaman yang ada di sitemap tidak dituduh hilang dari sitemap", () => {
  const flagged = of("SITEMAP_MISSING_IMPORTANT").map((f) => new URL(f.url!).pathname);
  assert.ok(!flagged.includes("/"), "beranda ada di sitemap");
  assert.ok(flagged.includes("/enterprise"));
  const home = run.pages.find((p) => new URL(p.url).pathname === "/")!;
  assert.equal(home.inSitemap, true);
});

test("www vs non-www: host sitemap yang beda tetap dilaporkan", () => {
  assert.equal(of("SITEMAP_HOST_MISMATCH").length, 1);
  assert.equal(of("HOST_DUPLICATE").length, 1);
});

test("Jumlah temuan sama persis dengan pemeriksaan dari host tanpa www", async () => {
  const bare = await crawl(blank("https://maxy.academy"), { domain: "https://maxy.academy", maxPages: 50, fetcher: mockFetcher, intervalMs: 0, allowed: ["maxy.academy"] });
  assert.equal(run.pages.length, bare.pages.length);
  for (const id of ["TITLE_DUPLICATE", "LANG_NOT_ID", "NO_JSONLD", "CANONICAL_MISSING"]) {
    assert.equal(of(id).length, allFindings(bare).filter((f) => f.ruleId === id).length, id);
  }
});

test("Varian ?query dari halaman yang sama tidak dihitung judul duplikat", async () => {
  const f: Fetcher = async (url) => {
    const u = new URL(url);
    const h = (b: string) => new Response(b, { status: 200, headers: { "content-type": "text/html" } });
    if (u.pathname === "/robots.txt" || u.pathname === "/sitemap.xml") return new Response("", { status: 404 });
    if (u.pathname === "/") return h(`<html lang="id"><title>Beranda Maxy Academy contoh</title><a href="/kelas">a</a><a href="/kelas?urut=baru">b</a></html>`);
    return h(`<html lang="id"><title>Kelas Maxy Academy untuk semua orang</title></html>`);
  };
  const r = await crawl(blank("https://maxy.academy"), { domain: "https://maxy.academy", maxPages: 10, fetcher: f, intervalMs: 0, allowed: ["maxy.academy"] });
  assert.equal(allFindings(r).filter((x) => x.ruleId === "TITLE_DUPLICATE").length, 0);
});

test("Gangguan sesaat (503 lalu 200) tidak dicatat sebagai halaman rusak", async () => {
  let hit = 0;
  const f: Fetcher = async (url) => {
    const u = new URL(url);
    if (u.pathname === "/robots.txt" || u.pathname === "/sitemap.xml") return new Response("", { status: 404 });
    if (u.pathname === "/") return new Response(`<html lang="id"><title>Beranda Maxy Academy contoh</title><a href="/kadang">x</a></html>`, { status: 200, headers: { "content-type": "text/html" } });
    hit++;
    return hit === 1 ? new Response("", { status: 503 }) : new Response(`<html lang="id"><title>Kadang</title></html>`, { status: 200, headers: { "content-type": "text/html" } });
  };
  const r = await crawl(blank("https://maxy.academy"), { domain: "https://maxy.academy", maxPages: 10, fetcher: f, intervalMs: 0, allowed: ["maxy.academy"] });
  assert.equal(allFindings(r).filter((x) => x.ruleId === "BROKEN_PAGE").length, 0);
});
