import { MAX_HTML_BYTES, MAX_REDIRECTS, TIMEOUT_MS, USER_AGENT } from "./config";

export type Fetcher = (url: string, init: RequestInit) => Promise<Response>;
export const defaultFetcher: Fetcher = (url, init) => fetch(url, init);

export type FetchResult = { finalUrl: string; status: number; chain: string[]; body: string; contentType: string; error?: string };

/**
 * GET dengan redirect manual (maks 5). Setiap hop dicek dengan `hostOk`
 * supaya crawler tidak dibawa keluar domain yang diizinkan.
 */
export async function getWithRedirects(url: string, fetcher: Fetcher, hostOk: (h: string) => boolean, readBody = true): Promise<FetchResult> {
  const chain: string[] = [];
  let current = url;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    try {
      const res = await fetcher(current, { method: "GET", redirect: "manual", signal: ctrl.signal, headers: { "User-Agent": USER_AGENT, Accept: "text/html,application/xml;q=0.9,*/*;q=0.5" } });
      const loc = res.headers.get("location");
      if (res.status >= 300 && res.status < 400 && loc) {
        chain.push(current);
        const next = new URL(loc, current);
        if (!hostOk(next.hostname)) return { finalUrl: next.toString(), status: res.status, chain, body: "", contentType: "", error: "Redirect keluar domain, tidak diikuti" };
        current = next.toString();
        continue;
      }
      const contentType = res.headers.get("content-type") ?? "";
      let body = "";
      if (readBody && (/html|xml|text\/plain/i.test(contentType) || contentType === "")) {
        const buf = await res.arrayBuffer();
        body = new TextDecoder().decode(buf.byteLength > MAX_HTML_BYTES ? buf.slice(0, MAX_HTML_BYTES) : buf);
      }
      return { finalUrl: current, status: res.status, chain, body, contentType };
    } catch (e) {
      const msg = e instanceof Error && e.name === "AbortError" ? "Timeout 15 detik" : "Gagal terhubung";
      return { finalUrl: current, status: 0, chain, body: "", contentType: "", error: msg };
    } finally {
      clearTimeout(timer);
    }
  }
  return { finalUrl: current, status: 0, chain, body: "", contentType: "", error: "Lebih dari 5 redirect" };
}
