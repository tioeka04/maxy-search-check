import { NextResponse } from "next/server";
import { z } from "zod";
import { isAllowedHost } from "@/lib/config";
import { extract } from "@/lib/extract";
import { err, guard, readJson } from "@/lib/http";
import { fetchPublicPage } from "@/lib/safeFetch";
import { pageSpeed } from "@/lib/speed";

export const runtime = "nodejs";
export const maxDuration = 300;

const url = z.string().trim().max(2000).refine((v) => { try { return /^https?:$/.test(new URL(v).protocol); } catch { return false; } }, "URL tidak valid");
const schema = z.object({ maxyUrl: url, competitorUrl: url, withSpeed: z.boolean() }).strict();

async function side(u: string, withSpeed: boolean) {
  const page = await fetchPublicPage(u);
  const ex = extract(page.html, page.url);
  const speed = withSpeed ? await pageSpeed(page.url, "mobile") : null;
  return {
    url: page.url, status: page.status, title: ex.title, metaDescription: ex.metaDescription, h1: ex.h1, lang: ex.lang,
    canonical: ex.canonical, wordCount: ex.wordCount, jsonLdTypes: ex.jsonLdTypes, ogTitle: ex.ogTitle, ogImage: ex.ogImage,
    performance: speed?.performance ?? null, speedError: speed?.error ?? null,
  };
}

/** Bandingkan 1 halaman MAXY dengan 1 halaman kompetitor (tanpa crawl). */
export async function POST(req: Request) {
  const g = guard(req); if (g) return g;
  const body = await readJson(req, schema); if ("error" in body) return body.error;
  if (!isAllowedHost(new URL(body.data.maxyUrl).hostname)) return err("URL MAXY harus di domain yang diizinkan");
  try {
    const maxy = await side(body.data.maxyUrl, body.data.withSpeed);
    const comp = await side(body.data.competitorUrl, body.data.withSpeed);
    return NextResponse.json({ ok: true, maxy, competitor: comp });
  } catch (e) {
    return err(e instanceof Error ? e.message : "Gagal mengambil halaman", 502);
  }
}
