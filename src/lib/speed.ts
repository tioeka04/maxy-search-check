import type { SpeedResult } from "./types";

const PSI = "https://www.googleapis.com/pagespeedonline/v5/runPagespeed";

type Lhr = {
  categories?: Record<string, { score?: number | null }>;
  audits?: Record<string, { title?: string; score?: number | null; numericValue?: number; displayValue?: string; details?: { type?: string } }>;
};

/** Ambil skor PageSpeed satu URL. API key opsional dari env (server-side saja). */
export async function pageSpeed(url: string, strategy: "mobile" | "desktop", fetcher: typeof fetch = fetch): Promise<SpeedResult> {
  const q = new URLSearchParams({ url, strategy });
  for (const c of ["performance", "seo", "accessibility"]) q.append("category", c);
  if (process.env.PAGESPEED_API_KEY) q.set("key", process.env.PAGESPEED_API_KEY);
  const base: SpeedResult = { url, strategy, performance: null, seo: null, accessibility: null, lcpMs: null, cls: null, tbtMs: null, topSuggestions: [], fetchedAt: new Date().toISOString() };
  try {
    const res = await fetcher(`${PSI}?${q}`, { signal: AbortSignal.timeout(90_000) });
    if (res.status === 429) return { ...base, error: "Kuota PageSpeed API habis. Isi PAGESPEED_API_KEY di .env.local atau coba lagi nanti." };
    if (!res.ok) return { ...base, error: `PageSpeed API menolak permintaan (status ${res.status})` };
    const data = (await res.json()) as { lighthouseResult?: Lhr };
    const l = data.lighthouseResult;
    if (!l) return { ...base, error: "Respons PageSpeed tidak berisi hasil Lighthouse" };
    const pct = (k: string) => { const s = l.categories?.[k]?.score; return typeof s === "number" ? Math.round(s * 100) : null; };
    const num = (k: string) => l.audits?.[k]?.numericValue ?? null;
    const suggestions = Object.values(l.audits ?? {})
      .filter((a) => typeof a.score === "number" && a.score < 0.9 && (a.details?.type === "opportunity" || a.displayValue))
      .sort((a, b) => (a.score ?? 1) - (b.score ?? 1))
      .slice(0, 3)
      .map((a) => ({ title: a.title ?? "", savings: a.displayValue }));
    return { ...base, performance: pct("performance"), seo: pct("seo"), accessibility: pct("accessibility"), lcpMs: num("largest-contentful-paint"), cls: num("cumulative-layout-shift"), tbtMs: num("total-blocking-time"), topSuggestions: suggestions };
  } catch {
    return { ...base, error: "Gagal menghubungi PageSpeed API (timeout atau jaringan)" };
  }
}
