import { NextResponse } from "next/server";
import { z } from "zod";
import { err, guard, readJson } from "@/lib/http";
import { pageSpeed } from "@/lib/speed";
import { loadRun, RUN_ID_RE, saveRun } from "@/lib/store";

export const runtime = "nodejs";
export const maxDuration = 600;

const schema = z.object({ urls: z.array(z.string().max(2000)).min(1).max(5) }).strict();

/** Panggil PageSpeed berurutan (bukan sekaligus) untuk maks 5 URL milik hasil ini. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = guard(req); if (g) return g;
  const { id } = await params;
  if (!RUN_ID_RE.test(id)) return err("ID tidak valid");
  const run = await loadRun(id);
  if (!run || run.status !== "done") return err("Hasil belum selesai atau tidak ditemukan", 404);
  const body = await readJson(req, schema); if ("error" in body) return body.error;
  const known = new Set(run.pages.filter((p) => p.status === 200).map((p) => p.url));
  const urls = [...new Set(body.data.urls)].filter((u) => known.has(u));
  if (!urls.length) return err("URL harus dipilih dari halaman hasil pemeriksaan");
  const results = [];
  for (const u of urls) for (const s of ["mobile", "desktop"] as const) results.push(await pageSpeed(u, s));
  const fresh = (await loadRun(id))!;
  fresh.speed = [...(fresh.speed ?? []).filter((r) => !urls.includes(r.url)), ...results];
  await saveRun(fresh);
  return NextResponse.json({ ok: true, results });
}
