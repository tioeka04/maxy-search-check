/** Konfigurasi dari .env.local. Tidak ada secret di kode. */
export const USER_AGENT = "MAXY-Search-Check/1.0 (internal audit)";
export const REQUEST_INTERVAL_MS = 500; // maks 2 permintaan/detik
export const TIMEOUT_MS = 15_000;
export const MAX_REDIRECTS = 5;
export const MAX_PAGES_LIMIT = 500;
export const MAX_HTML_BYTES = 3 * 1024 * 1024;

export function allowedDomains(): string[] {
  return (process.env.ALLOWED_DOMAINS ?? "maxy.academy")
    .split(",")
    .map((d) => d.trim().toLowerCase().replace(/^www\./, ""))
    .filter((d) => /^[a-z0-9.-]+$/.test(d));
}

export function targetLang(): string {
  return (process.env.TARGET_LANG ?? "id").toLowerCase();
}

/** Host diizinkan bila sama dengan domain yang diizinkan atau varian www-nya. */
export function isAllowedHost(host: string, domains = allowedDomains()): boolean {
  const h = host.toLowerCase().replace(/^www\./, "");
  return domains.includes(h);
}

/** Maks varian ?query per path yang diperiksa (varian ?lang= dapat jatah +2). */
export const MAX_QUERY_VARIANTS = 2;
/** Jumlah varian ?lang= (dan varian ?query lain) yang diperiksa lebih awal sebagai sampel bukti. */
export const VARIANT_SAMPLE = 10;
