import { NextResponse } from "next/server";
import { z } from "zod";
import { err, guard, readJson } from "@/lib/http";
import { loadRun, RUN_ID_RE, saveRun } from "@/lib/store";
import { verifyPages } from "@/lib/verify";

export const runtime = "nodejs";
export const maxDuration = 900;

const schema = z.object({ urls: z.array(z.string().max(2000)).min(1).max(20) }).strict();
let busy = false;

/** Verifikasi maks 20 halaman dengan browser sungguhan. Hanya URL dari hasil ini (status 200). */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = guard(req); if (g) return g;
  const { id } = await params;
  if (!RUN_ID_RE.test(id)) return err("ID tidak valid");
  const run = await loadRun(id);
  if (!run || run.status !== "done") return err("Hasil belum selesai atau tidak ditemukan", 404);
  const body = await readJson(req, schema); if ("error" in body) return body.error;
  const byUrl = new Map(run.pages.filter((p) => p.status === 200).map((p) => [p.url, p]));
  const pages = [...new Set(body.data.urls)].map((u) => byUrl.get(u)).filter((p): p is NonNullable<typeof p> => !!p);
  if (!pages.length) return err("URL harus dipilih dari halaman hasil pemeriksaan");
  if (busy) return err("Verifikasi lain masih berjalan", 409);
  busy = true;
  try {
    const results = await verifyPages(pages);
    const fresh = (await loadRun(id))!;
    const urls = new Set(results.map((r) => r.url));
    fresh.verify = [...(fresh.verify ?? []).filter((r) => !urls.has(r.url)), ...results];
    await saveRun(fresh);
    return NextResponse.json({ ok: true, results });
  } catch (e) {
    return err(e instanceof Error ? e.message : "Verifikasi gagal", 500);
  } finally {
    busy = false;
  }
}
