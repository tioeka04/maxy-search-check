import { before, test } from "node:test";
import assert from "node:assert/strict";
import { crawl } from "../src/lib/crawler";
import { detectLang, extract } from "../src/lib/extract";
import type { Fetcher } from "../src/lib/fetcher";
import { buildPlan } from "../src/lib/plan";
import { allFindings } from "../src/lib/rules";
import { buildTemplateMap } from "../src/lib/templates";
import type { Run } from "../src/lib/types";
import { verifyDiff } from "../src/lib/verifyDiff";

const blank = (): Run => ({ id: "2026-12-03T19-00-00", domain: "https://www.maxy.academy", startedAt: "", status: "running", pagesCrawled: 0, maxPages: 60, score: 100, counts: { P0: 0, P1: 0, P2: 0 }, siteChecks: [], pages: [] });
const ID_TEXT = "Akselerasi karier digitalmu bersama kami. Program pelatihan untuk kamu yang ingin belajar dan mulai kerja di bidang digital dengan mentor yang berpengalaman.";
const EN_TEXT = "Accelerate your digital career with us. A training program for you to learn and start working in digital with experienced mentors from the industry.";

// Situs tiruan yang meniru data crawl asli 3 Des 2026: ?lang=id berisi bahasa Indonesia tapi lang="en".
const site: Fetcher = async (url) => {
  const u = new URL(url);
  const h = (b: string, status = 200) => new Response(b, { status, headers: { "content-type": "text/html" } });
  if (u.pathname === "/robots.txt" || u.pathname === "/sitemap.xml") return new Response("", { status: 404 });
  const id = u.searchParams.get("lang") === "id";
  const page = (title: string, body: string, links: string[] = []) => h(`<html lang="en"><head><title>${title}</title></head><body><h1>Akselerasi<br>Karier</h1><p>${body}</p>${links.map((l) => `<a href="${l}">x</a>`).join("")}</body></html>`);
  if (u.pathname === "/") return page(id ? "Beranda | Maxy Academy" : "Home | Maxy Academy", id ? ID_TEXT : EN_TEXT,
    ["/?lang=id", "/?lang=en", "/enterprise", ...Array.from({ length: 6 }, (_, i) => `/browse-courses/course/b${i}/kelas-${i}`), "/browse-courses/course/b0/kelas-0?category=1", "/browse-courses/course/b0/kelas-0?category=2", "/browse-courses/course/b0/kelas-0?category=3", "/browse-courses/course/b0/kelas-0?category=4", "/partners"]);
  if (u.pathname === "/enterprise") return page("Enterprise | Maxy Academy | Maxy Academy", EN_TEXT);
  if (u.pathname === "/partners") return page("Partner | Maxy Academy", EN_TEXT, ["google.com"]);
  if (u.pathname.startsWith("/browse-courses/course/")) return page("Detail Course | Maxy Academy", EN_TEXT);
  return h("not found", 404);
};

let run: Run;
const of = (id: string) => allFindings(run).filter((f) => f.ruleId === id);
before(async () => { run = await crawl(blank(), { domain: "https://www.maxy.academy", maxPages: 60, fetcher: site, intervalMs: 0, allowed: ["maxy.academy"] }); });

test("Deteksi bahasa isi", () => {
  assert.equal(detectLang(ID_TEXT), "id");
  assert.equal(detectLang(EN_TEXT), "en");
  assert.equal(detectLang("Maxy"), null);
});

test("<br> tidak menempelkan kata (AkselerasiKarier)", () => {
  assert.deepEqual(extract("<h1>Akselerasi<br>Karier</h1>", "https://x.id/").h1, ["Akselerasi Karier"]);
});

test("Cuplikan HTML asli disimpan sebagai bukti", () => {
  const home = run.pages.find((p) => p.url === "https://www.maxy.academy/")!;
  assert.match(home.headSnippet ?? "", /<html lang="en">/);
  assert.match(home.headSnippet ?? "", /<title>Home \| Maxy Academy<\/title>/);
  assert.ok(home.fetchedAt);
});

test("LANG_CONTENT_MISMATCH: ?lang=id berbahasa Indonesia tapi lang=en", () => {
  const f = of("LANG_CONTENT_MISMATCH");
  assert.ok(f.some((x) => x.url?.endsWith("?lang=id")));
  assert.ok(!f.some((x) => x.url?.endsWith("?lang=en")));
  assert.ok(!of("LANG_NOT_ID").some((x) => x.url?.endsWith("?lang=id")), "tidak dihitung dua kali");
});

test("HREFLANG_MISSING dilaporkan sekali", () => assert.equal(of("HREFLANG_MISSING").length, 1));

test("TITLE_BRAND_REPEATED menangkap brand ganda", () => {
  assert.deepEqual(of("TITLE_BRAND_REPEATED").map((f) => new URL(f.url!).pathname), ["/enterprise"]);
});

test("Varian ?query: dibatasi, dilaporkan QUERY_DUPLICATE, tidak dinilai ulang per halaman", () => {
  assert.ok((run.queryVariantsSkipped ?? 0) >= 2);
  assert.ok(of("QUERY_DUPLICATE").some((f) => f.url?.endsWith("/kelas-0")));
  assert.ok(!of("NO_JSONLD").some((f) => f.url?.includes("?category")));
  assert.ok(of("LANG_CONTENT_MISMATCH").length >= 1, "varian ?lang=id tetap dicek bahasanya");
});

test("Link tanpa https:// dikenali", () => {
  assert.ok(of("BROKEN_PAGE").some((f) => f.url?.endsWith("/google.com") && /tanpa https/.test(f.message)));
});

test("Template: halaman detail dikelompokkan", () => {
  const m = buildTemplateMap(["https://x.id/browse-courses/course/a/b", "https://x.id/browse-courses/course/c/d", "https://x.id/browse-courses/course/e/f", "https://x.id/enterprise"]);
  assert.equal(m.get("https://x.id/browse-courses/course/a/b"), "/browse-courses/*/*/*");
  assert.equal(m.get("https://x.id/enterprise"), "/enterprise");
});

test("Rencana perbaikan: layout dulu, temuan sitemap digabung, skor kedua bergerak", () => {
  const plan = buildPlan(run);
  assert.ok(plan.length > 0);
  assert.ok(plan.findIndex((p) => p.ruleIds.includes("LANG_CONTENT_MISMATCH") || p.ruleIds.includes("LANG_NOT_ID")) < 3);
  assert.ok(plan.every((p, i) => i === 0 || plan[i - 1].priority >= p.priority));
  const total = plan.reduce((a, b) => a + b.findings, 0);
  assert.equal(total, allFindings(run).length, "tiap temuan masuk tepat satu langkah");
  assert.ok((run.ruleScore ?? 0) > 0);
});

test("Verifikasi JS: beda HTML awal vs render terdeteksi", () => {
  const raw = { title: "A", h1: [], lang: "en", canonical: null, wordCount: 10 };
  assert.deepEqual(verifyDiff({ url: "u", fetchedAt: "", raw, rendered: { ...raw } }), []);
  assert.deepEqual(verifyDiff({ url: "u", fetchedAt: "", raw, rendered: { ...raw, h1: ["Halo"], wordCount: 300 } }), ["H1", "jumlah kata"]);
});

test("Jatah halaman dipakai untuk halaman unik dulu, varian ?lang= cukup sampel", async () => {
  const N = 60;
  const sm = `<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${Array.from({ length: N }, (_, i) => `<url><loc>https://maxy.academy/kelas/k${i}</loc></url>`).join("")}</urlset>`;
  const f: Fetcher = async (url) => {
    const u = new URL(url);
    if (u.pathname === "/robots.txt") return new Response("", { status: 404 });
    if (u.pathname === "/sitemap.xml") return new Response(sm, { status: 200, headers: { "content-type": "application/xml" } });
    const links = ["?lang=id", "?lang=en", ...Array.from({ length: 20 }, (_, i) => `/menu/m${i}`)].map((l) => `<a href="${l.startsWith("?") ? u.pathname + l : l}">x</a>`).join("");
    return new Response(`<html lang="en"><title>Halaman ${u.pathname} Maxy Academy</title><body>${u.searchParams.get("lang") === "id" ? ID_TEXT : EN_TEXT}${links}</body></html>`, { status: 200, headers: { "content-type": "text/html" } });
  };
  const r = await crawl(blank(), { domain: "https://www.maxy.academy", maxPages: 70, fetcher: f, intervalMs: 0, allowed: ["maxy.academy"] });
  const variants = r.pages.filter((p) => new URL(p.url).search);
  assert.ok(variants.length <= 20, `varian terlalu banyak: ${variants.length}`);
  assert.ok(variants.some((p) => p.url.includes("lang=id")), "sampel ?lang=id tetap diperiksa");
  assert.ok(r.pages.filter((p) => p.url.includes("/kelas/")).length >= 30, "halaman dari sitemap ikut diperiksa");
  assert.ok((r.queryVariantsSkipped ?? 0) > 0);
  assert.ok(allFindings(r).some((x) => x.ruleId === "LANG_CONTENT_MISMATCH"));
});
