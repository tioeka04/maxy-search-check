import { allFindings, ruleMeta } from "./rules";
import { groupByTemplate, type TemplateGroup } from "./templates";
import type { Run, Severity } from "./types";

type Where = "Layout utama" | "Template halaman" | "Konten" | "Server" | "Sitemap";
const FIX: Record<string, { action: string; where: Where; effort: 1 | 2 | 3 }> = {
  LANG_NOT_ID: { action: 'Tetapkan bahasa utama situs dan isi <html lang="id"> untuk versi Indonesia', where: "Layout utama", effort: 1 },
  LANG_CONTENT_MISMATCH: { action: 'Isi atribut <html lang> sesuai bahasa yang sedang tampil (lang="id" saat versi Indonesia)', where: "Layout utama", effort: 1 },
  HREFLANG_MISSING: { action: 'Pasang <link rel="alternate" hreflang="id"/"en"/"x-default"> di layout untuk tiap versi bahasa', where: "Layout utama", effort: 2 },
  CANONICAL_MISSING: { action: 'Tambahkan <link rel="canonical"> ke alamat halaman tanpa ?query di layout', where: "Layout utama", effort: 1 },
  QUERY_DUPLICATE: { action: "Canonical ke alamat tanpa ?query, dan jangan pasang ?payment_link di link publik", where: "Layout utama", effort: 1 },
  NO_OG: { action: "Tambahkan og:title dan og:image di layout (ambil dari judul & gambar halaman)", where: "Layout utama", effort: 1 },
  NO_JSONLD: { action: "Pasang JSON-LD dari schema-jsonld.html di paket perbaikan", where: "Template halaman", effort: 2 },
  TITLE_DUPLICATE: { action: "Masukkan nama kelas/event/artikel ke judul di template detail supaya tiap judul unik", where: "Template halaman", effort: 1 },
  TITLE_BRAND_REPEATED: { action: 'Hapus nama brand ganda: template sudah menambah " | Maxy Academy", jangan ditulis lagi di judul', where: "Template halaman", effort: 1 },
  META_DESC_MISSING: { action: "Isi meta description; di template detail ambil dari ringkasan konten", where: "Template halaman", effort: 2 },
  H1_MISSING: { action: "Pastikan tiap halaman punya satu H1 di HTML awal", where: "Template halaman", effort: 1 },
  H1_MULTIPLE: { action: "Sisakan satu H1, ubah yang lain jadi H2", where: "Template halaman", effort: 1 },
  TITLE_MISSING: { action: "Isi <title> unik di HTML awal (bukan lewat JavaScript)", where: "Konten", effort: 2 },
  TITLE_LENGTH: { action: "Sesuaikan panjang judul ke 30–60 karakter (pakai Editor judul & meta)", where: "Konten", effort: 2 },
  META_DESC_LENGTH: { action: "Sesuaikan panjang deskripsi ke 70–160 karakter", where: "Konten", effort: 1 },
  CANONICAL_MISMATCH: { action: "Arahkan canonical ke alamat halaman itu sendiri", where: "Konten", effort: 1 },
  IMG_NO_ALT: { action: "Isi teks alt pada gambar", where: "Konten", effort: 2 },
  THIN_CONTENT: { action: "Tambah isi halaman (minimal ±200 kata yang berguna)", where: "Konten", effort: 3 },
  DEEP_PAGE: { action: "Tambahkan link ke halaman ini dari menu atau beranda", where: "Konten", effort: 2 },
  BROKEN_PAGE: { action: "Perbaiki atau redirect halaman rusak; tulis link luar lengkap dengan https://", where: "Konten", effort: 1 },
  NOINDEX: { action: "Cek apakah noindex memang disengaja; hapus bila halaman perlu muncul di Google", where: "Konten", effort: 1 },
  HOST_DUPLICATE: { action: "Pasang redirect 301 ke satu host (.htaccess di paket perbaikan)", where: "Server", effort: 1 },
  REDIRECT_CHAIN: { action: "Arahkan redirect langsung ke tujuan akhir", where: "Server", effort: 1 },
  SITEMAP_MISSING: { action: "Pasang sitemap.xml dari paket perbaikan", where: "Sitemap", effort: 1 },
  SITEMAP_STALE: { action: "Ganti sitemap.xml dengan versi baru dan buat otomatis dari database", where: "Sitemap", effort: 1 },
  SITEMAP_JUNK: { action: "Ganti sitemap.xml dengan versi baru (tanpa login dan ?query)", where: "Sitemap", effort: 1 },
  SITEMAP_MISSING_IMPORTANT: { action: "Ganti sitemap.xml dengan versi baru yang memuat semua halaman penting", where: "Sitemap", effort: 1 },
  SITEMAP_HOST_MISMATCH: { action: "Samakan host di sitemap dengan host utama situs", where: "Sitemap", effort: 1 },
};
const W: Record<Severity, number> = { P0: 5, P1: 2, P2: 0.5 };
/** Aturan seluruh situs yang dampaknya mengenai semua halaman walau hanya 1 temuan. */
const SITE_WIDE = new Set(["HREFLANG_MISSING", "HOST_DUPLICATE", "SITEMAP_MISSING"]);

export type PlanItem = {
  key: string; action: string; where: Where; effort: 1 | 2 | 3; severity: Severity;
  ruleIds: string[]; findings: number; pages: number; impact: number; priority: number; templates: TemplateGroup[]; layoutWide: boolean;
};

/** Susun rencana perbaikan: gabungkan aturan yang selesai dengan langkah sama, urutkan dampak ÷ usaha. */
export function buildPlan(run: Run): PlanItem[] {
  const findings = allFindings(run);
  const base = Math.max(1, run.evaluatedPages ?? run.pages.filter((p) => p.status === 200).length);
  const allUrls = run.pages.map((p) => p.url);
  const items = new Map<string, PlanItem>();
  for (const id of new Set(findings.map((f) => f.ruleId))) {
    const fix = FIX[id] ?? { action: ruleMeta(id)?.title ?? id, where: "Konten" as Where, effort: 2 as const };
    const fs = findings.filter((f) => f.ruleId === id);
    const pages = SITE_WIDE.has(id) ? base : new Set(fs.map((f) => f.url ?? "")).size;
    const sev = fs[0].severity;
    const key = fix.where === "Sitemap" ? "SITEMAP" : id; // semua masalah sitemap beres dengan satu langkah
    const cur = items.get(key);
    const impact = W[sev] * (SITE_WIDE.has(id) ? base : fs.length);
    if (cur) {
      cur.ruleIds.push(id); cur.findings += fs.length; cur.impact += impact; cur.pages = Math.max(cur.pages, pages);
      if (W[sev] > W[cur.severity]) cur.severity = sev;
      continue;
    }
    const isPageRule = run.pages.some((p) => p.findings.some((f) => f.ruleId === id));
    items.set(key, {
      key, action: key === "SITEMAP" ? "Ganti sitemap.xml dengan versi baru dari paket perbaikan, lalu buat otomatis dari database" : fix.action,
      where: fix.where, effort: fix.effort, severity: sev, ruleIds: [id], findings: fs.length, pages, impact, priority: 0,
      templates: key === "SITEMAP" || SITE_WIDE.has(id) ? [] : groupByTemplate(fs.map((f) => f.url ?? run.domain), allUrls).slice(0, 5),
      layoutWide: isPageRule && pages / base >= 0.8,
    });
  }
  for (const it of items.values()) {
    if (it.layoutWide) it.where = "Layout utama";
    it.priority = Math.round((it.impact / it.effort) * 10) / 10;
  }
  return [...items.values()].sort((a, b) => b.priority - a.priority);
}
