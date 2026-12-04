# MAXY Search Check

Alat internal Squad A (PBL MAXY Academy) untuk memeriksa SEO teknis **maxy.academy** dari luar, lalu membuat **paket perbaikan** (sitemap, meta, JSON-LD, .htaccess, panduan) yang tinggal dipasang tim web MAXY.

> Alat ini tidak mengubah apa pun di website MAXY. Ia hanya membaca halaman publik dan menghasilkan file.

## Fitur

| Kode | Fitur | Halaman |
|---|---|---|
| F1 | Crawler sopan: patuh robots.txt, maks 2 permintaan/detik, hanya domain maxy.academy, maks 500 halaman | `/` |
| F2 | 28 aturan pemeriksaan (18 per halaman + 10 seluruh situs), prioritas P0/P1/P2 | `/runs/[id]` |
| F3 | Dashboard skor + daftar masalah + detail bukti + unduh CSV | `/runs/[id]`, `/runs/[id]/issues/[ruleId]`, `/runs/[id]/pages` |
| F4 | Editor judul & meta: hitung karakter, pratinjau Google, impor CSV, peringatan duplikat | `/runs/[id]/meta` |
| F5 | Paket perbaikan ZIP (6 file), divalidasi sebelum diunduh | `/runs/[id]/fixkit` |
| F6 | PageSpeed Insights untuk maks 5 halaman (mobile + desktop) | `/runs/[id]/speed` |
| F7 | Simpan & bandingkan dua hasil (masalah hilang hijau, baru merah) | `/compare?a=&b=` |
| F8 | Bandingkan 1 halaman MAXY vs 1 halaman kompetitor (tanpa crawl) | `/competitor` |
| + | **Rencana perbaikan**: ratusan temuan diringkas jadi langkah berurutan, lengkap dengan pola URL/template | `/runs/[id]/plan` |
| + | **Bukti HTML asli** per halaman (cuplikan `<head>` + waktu pengambilan) di detail masalah | `/runs/[id]/issues/[ruleId]` |
| + | **Verifikasi JavaScript**: buka maks 20 halaman sampel di Chrome/Edge, bandingkan HTML awal vs setelah JavaScript | `/runs/[id]/verify` |

## Cara menjalankan

Butuh **Node.js 20.9 atau lebih baru** (cek: `node -v`).

```bash
npm install
cp .env.example .env.local     # Windows PowerShell: copy .env.example .env.local
npm run dev
```

Buka **http://127.0.0.1:3000**, isi domain `https://www.maxy.academy`, klik **Mulai pemeriksaan**. 200 halaman butuh sekitar 2 menit (dibatasi 2 permintaan/detik).

Perintah lain:

```bash
npm test             # 36 tes otomatis (U1–U11 + keamanan), tanpa internet
npm run typecheck    # cek TypeScript
npm run build && npm start   # mode produksi
npm run crawl -- https://www.maxy.academy 200   # periksa lewat terminal
```

### Isi `.env.local`

| Variabel | Wajib | Isi |
|---|---|---|
| `ALLOWED_DOMAINS` | ya | `maxy.academy` (www ikut otomatis). Domain lain ditolak. |
| `PAGESPEED_API_KEY` | tidak | Tanpa key tetap jalan, tapi kuota Google kecil. Ambil gratis di Google Cloud Console → PageSpeed Insights API. |
| `TARGET_LANG` | tidak | Default `id`. Dipakai aturan `LANG_NOT_ID`. |

API key hanya dibaca di server, tidak pernah dikirim ke browser. Jangan commit `.env.local` (sudah ada di `.gitignore`).

## Alur kerja

1. Mulai pemeriksaan → tunggu progres (halaman memperbarui diri tiap 2 detik).
2. Lihat dashboard → klik masalah → lihat halaman yang kena beserta buktinya.
3. Tim DM mengisi judul/meta baru di **Editor judul & meta** (atau impor CSV `url,title,description`) → Simpan.
4. **Paket perbaikan** → isi data organisasi, kelas, FAQ, redirect → Pratinjau & validasi → Unduh ZIP.
5. Serahkan ZIP ke tim web MAXY (ikuti `PANDUAN.md` di dalamnya).
6. Setelah dipasang, periksa ulang → **Bandingkan hasil**.

## Skor

`Skor = 100 − (P0 × 5 + P1 × 2 + P2 × 0,5)`, dihitung per aturan unik per halaman, minimum 0 (sesuai PRD). Lihat juga "Skor kedua".

Catatan: karena dihitung per halaman, situs dengan banyak halaman bisa cepat menyentuh 0 walau masalahnya berulang di template yang sama. Perubahan tetap terlihat dari jumlah P0/P1/P2 di halaman **Bandingkan hasil**.

## Membuktikan hasilnya real (validasi)

1. **Bukti per temuan**: buka detail masalah → "Lihat HTML asli". Itu potongan HTML yang benar-benar diterima dari server, dengan waktu pengambilannya.
2. **Cek manual acak**: ambil 10 URL dari CSV, buka dengan Ctrl+U (view source), cocokkan `<title>`, `lang`, `canonical`.
3. **Verifikasi JavaScript**: menu Verifikasi JS → hasilnya "X dari Y halaman sama". Kalau sama, temuan dari HTML awal tidak salah baca.
4. **Bandingkan dengan tool lain**: crawl situs yang sama dengan Screaming Frog (gratis 500 URL), bandingkan jumlah halaman tanpa canonical, lang, judul duplikat.

## Skor kedua

Skor PRD dihitung per halaman sehingga situs besar cepat menyentuh 0. Dashboard juga menampilkan **skor jenis masalah**: `100 − (jenis P0 × 10 + jenis P1 × 4 + jenis P2 × 1)`. Satu jenis masalah dihitung sekali, jadi skor naik setiap satu jenis masalah dibereskan. Ini pelengkap, rumus PRD tetap ditampilkan.

## Daftar aturan

| Kode | Prioritas | Arti |
|---|---|---|
| TITLE_MISSING | P0 | `<title>` kosong |
| LANG_NOT_ID | P0 | `<html lang>` bukan `id` |
| NOINDEX | P0 | Halaman diberi noindex |
| BROKEN_PAGE | P0 | Status 4xx/5xx atau gagal diakses (dengan halaman yang menautkannya) |
| SITEMAP_MISSING | P0 | sitemap.xml tidak ada |
| TITLE_DUPLICATE | P1 | Judul sama dengan halaman lain |
| META_DESC_MISSING | P1 | Meta description kosong |
| CANONICAL_MISSING | P1 | Tidak ada canonical |
| H1_MISSING | P1 | Tidak ada H1 |
| NO_JSONLD | P1 | Tidak ada structured data |
| HOST_DUPLICATE | P1 | www dan non-www sama-sama 200 |
| SITEMAP_STALE | P1 | lastmod sitemap usang/seragam |
| SITEMAP_JUNK | P1 | Sitemap berisi URL login, query, atau error |
| SITEMAP_MISSING_IMPORTANT | P1 | Halaman penting tidak ada di sitemap |
| TITLE_LENGTH | P2 | Judul di luar 30–60 karakter |
| META_DESC_LENGTH | P2 | Deskripsi di luar 70–160 karakter |
| CANONICAL_MISMATCH | P2 | Canonical menunjuk URL lain |
| H1_MULTIPLE | P2 | Lebih dari satu H1 |
| NO_OG | P2 | Tidak ada og:title/og:image |
| IMG_NO_ALT | P2 | Gambar tanpa alt |
| THIN_CONTENT | P2 | Kurang dari 200 kata |
| DEEP_PAGE | P2 | Lebih dari 3 klik dari beranda |
| REDIRECT_CHAIN | P2 | Lebih dari 1 kali redirect |
| SITEMAP_HOST_MISMATCH | P2 | Host di sitemap beda dengan host situs |
| LANG_CONTENT_MISMATCH | P0 | Isi halaman berbahasa Indonesia tapi ditandai `lang="en"` (atau sebaliknya) |
| HREFLANG_MISSING | P1 | Ada versi bahasa (`?lang=id`, `/id/`) tapi tidak ada `hreflang` |
| QUERY_DUPLICATE | P1 | Halaman yang sama terbuka di banyak alamat `?query` tanpa canonical |
| TITLE_BRAND_REPEATED | P2 | Nama brand dua kali di judul ("… \| Maxy Academy \| Maxy Academy") |

Catatan perhitungan:
- Varian `?query` dari halaman yang sudah diperiksa (mis. `/?lang=en`) tidak dinilai ulang per halaman, supaya satu halaman tidak dihitung 3 kali. Bahasanya tetap dicek.
- Crawler hanya memeriksa maks 2 varian `?query` per halaman (4 untuk `?lang=`), supaya jatah halaman dipakai untuk halaman unik.

## Menambah aturan baru

1. Buat file di `src/lib/rules/`, misalnya `titleBrand.ts`:

```ts
import type { PageRule } from "./types";

const rule: PageRule = {
  id: "TITLE_NO_BRAND",
  severity: "P2",
  scope: "page",
  title: "Judul tidak memuat nama brand",
  check(p) {
    if (!p.title || /maxy/i.test(p.title)) return null;
    return { message: "Judul tidak menyebut Maxy Academy", evidence: p.title };
  },
};
export default rule;
```

2. Daftarkan di `src/lib/rules/registry.ts` (import lalu tambahkan ke array `RULES`).
3. Tambah tes di `tests/` lalu jalankan `npm test`.

Aturan seluruh situs memakai `scope: "site"` dan `check(ctx)` yang mengembalikan array temuan (lihat `sitemapJunk.ts`).

## Contoh hasil

Folder `contoh/` berisi hasil dari **situs simulasi** (data tes, bukan maxy.academy asli):

- `temuan-SIMULASI.csv`: daftar temuan dengan prioritas dan bukti
- `paket-perbaikan-SIMULASI.zip`: contoh paket 6 file

Hasil asli didapat dengan menjalankan pemeriksaan dari komputer sendiri. Data tersimpan di `data/runs/<id>.json` (tidak ikut di-commit).

## Etika dan batasan pemeriksaan

- Patuh `robots.txt`; User-Agent `MAXY-Search-Check/1.0 (internal audit)`.
- Maks 2 permintaan per detik, satu pemeriksaan sekaligus.
- Hanya `maxy.academy` dan `www.maxy.academy`; redirect ke domain lain tidak diikuti.
- `www` dan tanpa `www` dianggap satu situs (mengikuti host yang diisi di form), jadi satu halaman tidak dihitung dua kali. Kalau keduanya sama-sama terbuka, itu dilaporkan sekali lewat `HOST_DUPLICATE`.
- Halaman yang gagal/503/429 dicoba ulang sekali sebelum dicatat rusak. Halaman `noindex` hanya dilaporkan sebagai noindex.
- Tidak login, tidak mengisi form, tidak mengirim data ke MAXY, tidak menyimpan data pribadi, tidak cek ranking.
- Maks 500 halaman (default 200), timeout 15 detik, maks 5 redirect.
- Halaman dibaca dari **HTML mentah**. Jika judul diisi lewat JavaScript, alat ini tetap menganggapnya kosong. Itu disengaja: cek juga di Search Console → URL Inspection.

## Keamanan

- Server hanya mendengar di `127.0.0.1` (tidak bisa diakses dari jaringan lain), karena alat ini tidak memakai login.
- Semua input API divalidasi Zod dengan whitelist field (`.strict()`), ID hasil dicek pola tanggal (cegah path traversal).
- POST/PUT dari origin lain ditolak (cegah CSRF ke localhost).
- Pembanding kompetitor memblokir alamat internal (127.x, 10.x, 192.168.x, 169.254.x, IPv6 lokal) per redirect (cegah SSRF).
- Isi `.htaccess` divalidasi (tanpa spasi/baris baru, tujuan harus domain sendiri); JSON-LD di-escape agar tidak bisa menutup tag `<script>`.
- CSV dilindungi dari formula injection (`=`, `+`, `-`, `@`).
- Link dari hasil crawl hanya ditampilkan bila http/https; React meng-escape semua teks.
- Tidak ada database, jadi tidak ada SQL; tidak ada akun pengguna.

## Struktur

```
src/app/            halaman dan API (Next.js App Router)
src/components/     komponen UI
src/lib/crawler.ts  crawler
src/lib/rules/      28 aturan, satu file per aturan
src/lib/fixkit.ts   generator + validasi paket ZIP
src/lib/plan.ts     rencana perbaikan (urut dampak ÷ usaha)
src/lib/templates.ts  pengelompokan URL per template
src/lib/verify.ts   verifikasi dengan browser (playwright-core + Chrome/Edge terpasang)
src/lib/speed.ts    PageSpeed Insights
src/lib/safeFetch.ts  pengambil halaman kompetitor (anti-SSRF)
tests/              tes dengan situs simulasi
data/runs/          hasil pemeriksaan (JSON)
```
