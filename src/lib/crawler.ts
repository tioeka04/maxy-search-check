import { isAllowedHost, MAX_PAGES_LIMIT, MAX_QUERY_VARIANTS, VARIANT_SAMPLE, REQUEST_INTERVAL_MS, USER_AGENT } from "./config";
import { extract } from "./extract";
import { defaultFetcher, getWithRedirects, type Fetcher } from "./fetcher";
import { isAllowed, parseRobots, type Robots } from "./robots";
import { evaluate } from "./rules";
import { parseSitemap } from "./sitemap";
import type { Page, Run } from "./types";
import { isCrawlableResource, normalize, siteKey } from "./urls";

export type CrawlOptions = {
  domain: string;
  maxPages: number;
  fetcher?: Fetcher;
  intervalMs?: number;
  allowed?: string[]; // override daftar domain (untuk tes)
  onProgress?: (run: Run) => void | Promise<void>;
  now?: () => Date;
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function originOf(domain: string): string {
  const withProto = /^https?:\/\//i.test(domain) ? domain : `https://${domain}`;
  const u = new URL(withProto);
  return `${u.protocol}//${u.hostname.toLowerCase()}`;
}

export async function crawl(run: Run, opts: CrawlOptions): Promise<Run> {
  const fetcher = opts.fetcher ?? defaultFetcher;
  const interval = opts.intervalMs ?? REQUEST_INTERVAL_MS;
  const hostOk = (h: string) => isAllowedHost(h, opts.allowed);
  const origin = originOf(opts.domain);
  const host = new URL(origin).hostname;
  if (!hostOk(host)) throw new Error("Domain tidak ada di ALLOWED_DOMAINS");
  const maxPages = Math.min(Math.max(1, opts.maxPages), MAX_PAGES_LIMIT);
  run.maxPages = maxPages;

  // Batas kecepatan global: maks 1 permintaan per `interval` ms (2/detik).
  let last = 0;
  const politeGet = async (url: string, readBody = true) => {
    const wait = last + interval - Date.now();
    if (wait > 0) await sleep(wait);
    last = Date.now();
    return getWithRedirects(url, fetcher, hostOk, readBody);
  };

  // 1. robots.txt
  let robots: Robots = { rules: [], sitemaps: [] };
  const robotsRes = await politeGet(`${origin}/robots.txt`);
  run.robotsFound = robotsRes.status === 200;
  if (robotsRes.status === 200) robots = parseRobots(robotsRes.body, USER_AGENT);
  const allowedPath = (u: string) => { const x = new URL(u); return isAllowed(robots, x.pathname + x.search); };

  // 2. Host www vs non-www
  const alt = host.startsWith("www.") ? host.slice(4) : `www.${host}`;
  run.hostChecks = [];
  for (const h of [host, alt]) {
    const r = await politeGet(`${new URL(origin).protocol}//${h}/`, false);
    const status = r.chain.length ? 301 : r.status;
    run.hostChecks.push({ url: `https://${h}/`, status, location: r.chain.length ? r.finalUrl : undefined });
  }

  // 3. Sitemap (dukung sitemap index, maks 20 anak)
  const smStart = robots.sitemaps.filter((s) => { try { return hostOk(new URL(s).hostname); } catch { return false; } });
  const smQueue = smStart.length ? smStart : [`${origin}/sitemap.xml`];
  const smLocs: string[] = []; const smLastmods: string[] = []; let smFound = false; let smFetched = 0;
  while (smQueue.length && smFetched < 21) {
    const smUrl = smQueue.shift()!; smFetched++;
    const r = await politeGet(smUrl);
    if (r.status !== 200) continue;
    const parsed = parseSitemap(r.body);
    if (parsed.kind === "index") { smFound = true; smQueue.push(...parsed.locs.filter((l) => { try { return hostOk(new URL(l).hostname); } catch { return false; } })); }
    if (parsed.kind === "urlset") { smFound = true; smLocs.push(...parsed.locs); smLastmods.push(...parsed.lastmods); }
  }
  const smHosts = [...new Set(smLocs.map((l) => { try { return new URL(l).hostname; } catch { return "?"; } }))];
  run.sitemap = { url: smStart[0] ?? `${origin}/sitemap.xml`, found: smFound, urls: smLocs, lastmods: smLastmods, hosts: smHosts };
  const key = (u: string) => siteKey(u, origin);
  const sitemapSet = new Set(smLocs.map(key).filter(Boolean) as string[]);

  // 4. Crawl: link dari homepage (BFS) didahulukan, lalu URL sitemap.
  const pages = new Map<string, Page>();
  const linkedFrom = new Map<string, Set<string>>();
  const seen = new Set<string>();
  const linkQueue: { url: string; depth: number }[] = [{ url: normalize(`${origin}/`)!, depth: 0 }];
  seen.add(linkQueue[0].url);
  const smQ: string[] = [];
  // Varian ?query (mis. ?lang=id, ?category=2) hampir selalu halaman yang sama dengan isi serupa.
  // Supaya jatah halaman dipakai untuk halaman unik: hanya SAMPEL varian yang diperiksa lebih awal
  // (cukup untuk membuktikan masalah bahasa & duplikat), sisanya antre paling belakang.
  const variants = new Map<string, number>();
  const sampled = { lang: 0, other: 0 };
  const variantQ: { url: string; depth: number }[] = [];
  let capSkipped = 0;
  const variantPolicy = (u: string): "now" | "later" | "skip" => {
    const x = new URL(u);
    if (!x.search) return "now";
    const isLang = /[?&]lang=/i.test(x.search);
    const base = x.origin + x.pathname;
    const n = variants.get(base) ?? 0;
    if (n >= (isLang ? MAX_QUERY_VARIANTS + 2 : MAX_QUERY_VARIANTS)) { capSkipped++; return "skip"; }
    variants.set(base, n + 1);
    const k = isLang ? "lang" : "other";
    if (sampled[k] < VARIANT_SAMPLE) { sampled[k]++; return "now"; }
    return "later";
  };
  for (const l of smLocs) {
    const n = key(l);
    if (n && !seen.has(n)) { try { if (hostOk(new URL(n).hostname)) { smQ.push(n); seen.add(n); } } catch { /* abaikan */ } }
  }
  run.pagesPlanned = Math.min(maxPages, seen.size);
  let sinceSave = 0;

  while (pages.size < maxPages && (linkQueue.length || smQ.length || variantQ.length)) {
    // Urutan: halaman dari link → halaman dari sitemap → sisa varian ?query.
    const item = linkQueue.length ? linkQueue.shift()! : smQ.length ? { url: smQ.shift()!, depth: -1 } : variantQ.shift()!;
    if (!allowedPath(item.url)) continue; // patuhi robots.txt
    if (!isCrawlableResource(item.url)) continue;
    let r = await politeGet(item.url);
    if (r.status === 0 || r.status === 429 || r.status >= 500) {
      // Coba sekali lagi setelah jeda: bedakan gangguan sesaat dari halaman yang benar-benar rusak.
      await sleep(opts.intervalMs === 0 ? 0 : 3000);
      r = await politeGet(item.url);
    }
    const finalKey = key(r.finalUrl) ?? r.finalUrl;
    if (r.chain.length && finalKey !== item.url && seen.has(finalKey)) {
      // Redirect ke URL yang sudah/akan diperiksa: catat sebagai redirect saja, jangan dobel temuan.
      pages.set(item.url, {
        url: item.url, requestedUrl: item.url, redirectTo: r.finalUrl, status: 301, redirectChain: r.chain,
        inSitemap: sitemapSet.has(item.url), depth: item.depth, title: null, metaDescription: null, canonical: null, robotsMeta: null,
        lang: null, h1: [], h2Count: 0, wordCount: 0, imagesWithoutAlt: 0, internalLinks: [], jsonLdTypes: [], ogTitle: null, ogImage: null, findings: [],
      });
      run.pagesCrawled = pages.size; run.pages = [...pages.values()];
      continue;
    }
    if (r.chain.length) seen.add(finalKey);
    const page: Page = {
      url: r.finalUrl, requestedUrl: item.url, status: r.status, redirectChain: r.chain,
      inSitemap: sitemapSet.has(item.url) || sitemapSet.has(key(r.finalUrl) ?? ""), depth: item.depth,
      title: null, metaDescription: null, canonical: null, robotsMeta: null, lang: null, h1: [], h2Count: 0,
      wordCount: 0, imagesWithoutAlt: 0, internalLinks: [], jsonLdTypes: [], ogTitle: null, ogImage: null, findings: [],
      error: r.error, fetchedAt: new Date().toISOString(),
    };
    if (r.status === 200 && /html/i.test(r.contentType || "text/html")) {
      const ex = extract(r.body, r.finalUrl);
      Object.assign(page, {
        title: ex.title, metaDescription: ex.metaDescription, canonical: ex.canonical, robotsMeta: ex.robotsMeta, lang: ex.lang,
        h1: ex.h1, h2Count: ex.h2Count, wordCount: ex.wordCount, imagesWithoutAlt: ex.imagesWithoutAlt,
        jsonLdTypes: ex.jsonLdTypes, ogTitle: ex.ogTitle, ogImage: ex.ogImage,
        contentLang: ex.contentLang, hreflang: ex.hreflang, headSnippet: ex.headSnippet,
      });
      const internal = ex.links.filter((l) => { try { return hostOk(new URL(l).hostname) && isCrawlableResource(l); } catch { return false; } })
        .map(key).filter(Boolean) as string[];
      page.internalLinks = [...new Set(internal)].slice(0, 300);
      for (const l of page.internalLinks) {
        if (!linkedFrom.has(l)) linkedFrom.set(l, new Set());
        linkedFrom.get(l)!.add(item.url);
        if (!seen.has(l)) {
          seen.add(l);
          const policy = variantPolicy(l);
          if (policy === "skip") continue;
          (policy === "now" ? linkQueue : variantQ).push({ url: l, depth: item.depth < 0 ? -1 : item.depth + 1 });
        }
        else if (item.depth >= 0) {
          // URL sitemap yang ternyata juga ditaut: pindahkan ke antrean link dengan kedalaman benar.
          const i = smQ.indexOf(l);
          if (i >= 0) { smQ.splice(i, 1); linkQueue.push({ url: l, depth: item.depth + 1 }); }
        }
      }
    }
    pages.set(item.url, page);
    run.pagesCrawled = pages.size;
    run.pagesPlanned = Math.min(maxPages, pages.size + linkQueue.length + smQ.length + variantQ.length);
    run.pages = [...pages.values()];
    if (++sinceSave >= 10) { sinceSave = 0; await opts.onProgress?.(run); }
  }

  run.queryVariantsSkipped = capSkipped + variantQ.length;
  for (const [u, p] of pages) p.linkedFrom = [...(linkedFrom.get(u) ?? [])].slice(0, 20);
  run.pages = [...pages.values()];
  evaluate(run);
  if (run.pages.length && run.pages.every((p) => p.status === 0)) {
    run.status = "failed";
    run.error = `Situs tidak bisa dihubungi (${run.pages[0].error ?? "tidak ada respons"}). Cek koneksi internet lalu coba lagi.`;
  } else run.status = "done";
  run.finishedAt = (opts.now?.() ?? new Date()).toISOString();
  await opts.onProgress?.(run);
  return run;
}
