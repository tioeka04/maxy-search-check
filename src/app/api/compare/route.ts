import { NextResponse } from "next/server";
import { compareRuns } from "@/lib/compare";
import { err } from "@/lib/http";
import { loadRun, RUN_ID_RE } from "@/lib/store";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const a = sp.get("a") ?? "", b = sp.get("b") ?? "";
  if (!RUN_ID_RE.test(a) || !RUN_ID_RE.test(b)) return err("Pilih dua hasil yang valid");
  const [ra, rb] = await Promise.all([loadRun(a), loadRun(b)]);
  if (!ra || !rb) return err("Hasil tidak ditemukan", 404);
  return NextResponse.json({ ok: true, a: { id: ra.id, score: ra.score }, b: { id: rb.id, score: rb.score }, diff: compareRuns(ra, rb) });
}
