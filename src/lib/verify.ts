import { isAllowedHost, USER_AGENT } from "./config";
import type { Page, VerifyResult } from "./types";

/** Layanan pelacak/iklan tidak dimuat: verifikasi tidak boleh tercatat sebagai kunjungan atau mengirim data. */
const BLOCK = /google-analytics|googletagmanager|doubleclick|facebook|fbcdn|hotjar|clarity\.ms|tiktok|analytics|pixel|ads\./i;

type Rendered = NonNullable<VerifyResult["rendered"]>;

const RENDER_SCRIPT = `(() => {
  const clean = (s) => ((s || "").replace(/\\s+/g, " ").trim()) || null;
  const text = ((document.body && document.body.innerText) || "").replace(/\\s+/g, " ").trim();
  const c = document.querySelector('link[rel="canonical"]');
  return {
    title: clean(document.title),
    h1: Array.from(document.querySelectorAll("h1")).map((e) => clean(e.innerText) || ""),
    lang: clean(document.documentElement.getAttribute("lang")),
    canonical: c ? c.getAttribute("href") : null,
    wordCount: text ? text.split(" ").length : 0,
  };
})()`;

/**
 * Buka halaman di browser sungguhan (Chrome atau Edge yang sudah terpasang di komputer) lalu baca
 * judul/H1/lang/canonical SETELAH JavaScript berjalan. Hasilnya dibandingkan dengan HTML awal
 * untuk memastikan temuan bukan salah baca karena konten dimuat lewat JavaScript.
 */
export async function verifyPages(pages: Page[], intervalMs = 500): Promise<VerifyResult[]> {
  const { chromium } = await import("playwright-core");
  let browser;
  let lastErr = "";
  for (const channel of ["chrome", "msedge", "chromium"]) {
    try { browser = await chromium.launch({ channel, headless: true }); break; } catch (e) { lastErr = e instanceof Error ? e.message.split("\n")[0] : String(e); }
  }
  if (!browser) throw new Error(`Chrome atau Edge tidak ditemukan di komputer ini (${lastErr.slice(0, 120)})`);
  const ctx = await browser.newContext({ userAgent: `${USER_AGENT} (render check)`, javaScriptEnabled: true });
  await ctx.route("**/*", (route) => {
    const req = route.request();
    const t = req.resourceType();
    if (["image", "media", "font"].includes(t) || BLOCK.test(req.url())) return route.abort();
    if (req.method() !== "GET") return route.abort(); // tidak pernah mengirim data (form, POST) ke situs
    if (req.isNavigationRequest() && req.frame() === req.frame().page().mainFrame()) {
      try { if (!isAllowedHost(new URL(req.url()).hostname)) return route.abort(); } catch { return route.abort(); }
    }
    return route.continue();
  });
  const out: VerifyResult[] = [];
  try {
    for (const p of pages) {
      const raw = { title: p.title, h1: p.h1, lang: p.lang, canonical: p.canonical, wordCount: p.wordCount };
      const page = await ctx.newPage();
      try {
        await page.goto(p.url, { waitUntil: "networkidle", timeout: 30_000 });
        // Dikirim sebagai teks agar tidak terpengaruh helper hasil kompilasi (mis. __name dari esbuild).
        const rendered = (await page.evaluate(RENDER_SCRIPT)) as Rendered;
        out.push({ url: p.url, fetchedAt: new Date().toISOString(), raw, rendered });
      } catch (e) {
        out.push({ url: p.url, fetchedAt: new Date().toISOString(), raw, rendered: null, error: e instanceof Error ? e.message.split("\n")[0].slice(0, 200) : "Gagal membuka halaman" });
      } finally {
        await page.close();
      }
      await new Promise((r) => setTimeout(r, intervalMs));
    }
  } finally {
    await browser.close();
  }
  return out;
}

