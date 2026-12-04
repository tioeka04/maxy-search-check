import { before, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import JSZip from "jszip";
import { XMLValidator } from "fast-xml-parser";
import { crawl } from "../src/lib/crawler";
import { compareRuns } from "../src/lib/compare";
import { csvCell, parseCsv, toCsv } from "../src/lib/csv";
import { buildFixkit, validateRedirect, zipFixkit, type FixkitInput } from "../src/lib/fixkit";
import { importMetaCsv } from "../src/lib/metaImport";
import { evaluate } from "../src/lib/rules";
import { isPrivateIp } from "../src/lib/safeFetch";
import type { Run } from "../src/lib/types";
import { mockFetcher } from "./fixture";

process.env.DATA_DIR = mkdtempSync(path.join(tmpdir(), "msc-"));
import { listRuns, loadRun, saveRun } from "../src/lib/store";

const blank = (id: string): Run => ({ id, domain: "https://maxy.academy", startedAt: new Date().toISOString(), status: "running", pagesCrawled: 0, maxPages: 50, score: 100, counts: { P0: 0, P1: 0, P2: 0 }, siteChecks: [], pages: [] });
let run: Run;
before(async () => { run = await crawl(blank("2026-12-04T10-00-00"), { domain: "https://maxy.academy", maxPages: 50, fetcher: mockFetcher, intervalMs: 0, allowed: ["maxy.academy"] }); });

const input: FixkitInput = {
  host: "www",
  organization: { name: "Maxy Academy", url: "https://www.maxy.academy", logo: "", sameAs: ["https://www.instagram.com/maxy.academy"] },
  courses: [{ name: "Pelatihan AI untuk Perusahaan", description: "Pelatihan AI terapan </script><b>", url: "https://www.maxy.academy/enterprise" }],
  faqPageUrl: "https://www.maxy.academy/enterprise",
  faqs: [{ q: "Berapa lama pelatihannya?", a: "Bisa 1 sampai 5 hari." }],
  redirects: [{ from: "/lama", to: "/enterprise" }],
};

test("CSV: escape kutip dan cegah formula injection", () => {
  assert.equal(csvCell('a"b'), '"a""b"');
  assert.equal(csvCell("=HYPERLINK(1)"), "'=HYPERLINK(1)");
  const back = parseCsv(toCsv(["a", "b"], [["x,y", "baris\nbaru"]]).replace(/^﻿/, ""));
  assert.deepEqual(back[1], ["x,y", "baris\nbaru"]);
});

test("U9: impor CSV melaporkan URL yang salah", () => {
  const known = run.pages.filter((p) => p.status === 200).map((p) => p.url);
  const csv = "url,title,description\nhttps://maxy.academy/enterprise,Pelatihan AI untuk Perusahaan | Maxy Academy,Program pelatihan AI\nhttps://maxy.academy/tidak-ada,X,Y\n";
  const r = importMetaCsv(csv, known);
  assert.equal(Object.keys(r.rows).length, 1);
  assert.deepEqual(r.unknown, ["https://maxy.academy/tidak-ada"]);
  assert.ok(importMetaCsv("a,b\n1,2", known).error);
});

test("U10: ZIP berisi 6 file dan semuanya valid", async () => {
  const r = buildFixkit({ ...run, proposals: { "https://maxy.academy/enterprise": { title: "Pelatihan AI untuk Perusahaan | Maxy Academy", description: "Program pelatihan AI" } } }, input);
  assert.ok(r.ok, JSON.stringify(!r.ok && r.errors));
  if (!r.ok) return;
  const zip = await JSZip.loadAsync(await zipFixkit(r.files));
  const names = Object.keys(zip.files).sort();
  assert.deepEqual(names, [".htaccess", "PANDUAN.md", "meta.csv", "schema-jsonld.html", "sitemap.xml", "temuan.csv"]);
  const sitemap = await zip.file("sitemap.xml")!.async("string");
  assert.equal(XMLValidator.validate(sitemap), true);
  assert.ok(sitemap.includes("https://www.maxy.academy/enterprise"));
  assert.ok(!/login|payment_link|rahasia|hilang/.test(sitemap), "sitemap baru bersih");
  const html = await zip.file("schema-jsonld.html")!.async("string");
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">\n([\s\S]*?)\n<\/script>/g)].map((m) => JSON.parse(m[1]));
  const types = blocks.map((b) => b["@type"]);
  for (const t of ["EducationalOrganization", "Course", "FAQPage", "BreadcrumbList"]) assert.ok(types.includes(t), t);
  assert.ok(!html.includes("</script><b>"), "teks tidak bisa menutup tag script");
  const ht = await zip.file(".htaccess")!.async("string");
  assert.ok(ht.includes("RewriteCond %{HTTP_HOST} ^maxy\\.academy$ [NC]"));
  assert.ok(ht.includes("Redirect 301 /lama https://www.maxy.academy/enterprise"));
  assert.ok((await zip.file("meta.csv")!.async("string")).includes("Pelatihan AI untuk Perusahaan | Maxy Academy"));
});

test("Paket ditolak bila redirect berbahaya", () => {
  assert.ok(validateRedirect("/a b", "/c", "www.maxy.academy"));
  assert.ok(validateRedirect("/a\nRewriteRule", "/c", "www.maxy.academy"));
  assert.ok(validateRedirect("/a", "https://evil.com/x", "www.maxy.academy"));
  const r = buildFixkit(run, { ...input, redirects: [{ from: "/x", to: "/y [R]\nRewriteEngine Off" }] });
  assert.equal(r.ok, false);
});

test("U11: pemeriksaan ulang tersimpan terpisah dan bisa dibandingkan", async () => {
  const before = { ...run, id: "2026-12-04T10-00-00" };
  await saveRun(before);
  const fixed: Run = structuredClone(run);
  fixed.id = "2026-12-04T11-00-00";
  const ent = fixed.pages.find((p) => p.url.endsWith("/enterprise"))!;
  ent.title = "Pelatihan AI untuk Perusahaan | Maxy Academy"; ent.metaDescription = "Program pelatihan AI untuk tim perusahaan dan instansi, dari dasar sampai penerapan di pekerjaan sehari-hari.";
  ent.canonical = ent.url;
  evaluate(fixed, "id");
  await saveRun(fixed);
  const list = await listRuns();
  assert.equal(list.length, 2);
  const d = compareRuns((await loadRun(before.id))!, (await loadRun(fixed.id))!);
  assert.ok(d.resolved.some((f) => f.ruleId === "TITLE_MISSING" && f.url?.endsWith("/enterprise")));
  assert.ok(d.counts.after.P0 < d.counts.before.P0 && d.scoreDelta >= 0);
});

test("Store menolak ID berbahaya (path traversal)", async () => {
  assert.equal(await loadRun("../../etc/passwd"), null);
});

test("Pengaman SSRF: alamat internal diblokir", () => {
  for (const ip of ["127.0.0.1", "10.1.2.3", "192.168.1.1", "172.20.0.1", "169.254.169.254", "::1", "fd00::1", "::ffff:127.0.0.1"]) assert.ok(isPrivateIp(ip), ip);
  for (const ip of ["8.8.8.8", "104.21.3.4"]) assert.ok(!isPrivateIp(ip), ip);
});
