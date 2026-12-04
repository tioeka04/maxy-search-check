import { lookup } from "node:dns/promises";
import net from "node:net";
import { MAX_HTML_BYTES, TIMEOUT_MS, USER_AGENT } from "./config";

/** Blokir alamat internal (SSRF): loopback, private, link-local, metadata cloud. */
export function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number);
    return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
  }
  const v = ip.toLowerCase();
  return v === "::1" || v === "::" || v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe80") || v.startsWith("::ffff:") && isPrivateIp(v.slice(7));
}

async function assertPublic(u: URL) {
  if (!["http:", "https:"].includes(u.protocol)) throw new Error("Hanya http/https");
  if (u.port && !["80", "443"].includes(u.port)) throw new Error("Port tidak diizinkan");
  if (u.username || u.password) throw new Error("URL tidak boleh berisi kredensial");
  const addrs = await lookup(u.hostname, { all: true });
  if (!addrs.length || addrs.some((a) => isPrivateIp(a.address))) throw new Error("Alamat internal tidak diizinkan");
}

/** Ambil satu halaman publik (untuk perbandingan kompetitor), redirect dicek per hop. */
export async function fetchPublicPage(raw: string): Promise<{ url: string; status: number; html: string }> {
  let url = new URL(raw);
  for (let hop = 0; hop < 5; hop++) {
    await assertPublic(url);
    const res = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(TIMEOUT_MS), headers: { "User-Agent": USER_AGENT, Accept: "text/html" } });
    const loc = res.headers.get("location");
    if (res.status >= 300 && res.status < 400 && loc) { url = new URL(loc, url); continue; }
    const buf = await res.arrayBuffer();
    return { url: url.toString(), status: res.status, html: new TextDecoder().decode(buf.byteLength > MAX_HTML_BYTES ? buf.slice(0, MAX_HTML_BYTES) : buf) };
  }
  throw new Error("Terlalu banyak redirect");
}
