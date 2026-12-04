const SKIP_EXT = /\.(png|jpe?g|gif|webp|svg|ico|pdf|zip|rar|mp3|mp4|webm|mov|avi|docx?|xlsx?|pptx?|css|js|json|woff2?|ttf|eot)$/i;

/** Normalisasi URL untuk antrean: tanpa hash, tanpa slash akhir (kecuali root). */
export function normalize(u: string): string | null {
  try {
    const url = new URL(u);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    url.hash = "";
    if (url.pathname.length > 1 && url.pathname.endsWith("/")) url.pathname = url.pathname.slice(0, -1);
    return url.toString();
  } catch { return null; }
}

export function isCrawlableResource(u: string): boolean {
  try { return !SKIP_EXT.test(new URL(u).pathname); } catch { return false; }
}

export function pathOf(u: string) {
  try { const x = new URL(u); return x.pathname + x.search; } catch { return u; }
}

export const LOGIN_LIKE = /^\/(login|register|forgot|logout|choose-plan|password|reset)(\/|$|\?)/i;

/**
 * Kunci URL satu situs: www dan non-www (dan http/https) dianggap halaman yang sama,
 * mengikuti host awal pemeriksaan. Mencegah satu halaman dihitung dua kali.
 */
export function siteKey(u: string, origin: string): string | null {
  const n = normalize(u);
  if (!n) return null;
  const x = new URL(n);
  const o = new URL(origin);
  const bare = (h: string) => h.toLowerCase().replace(/^www\./, "");
  if (bare(x.hostname) === bare(o.hostname)) { x.hostname = o.hostname; x.protocol = o.protocol; x.port = ""; }
  return x.toString();
}
