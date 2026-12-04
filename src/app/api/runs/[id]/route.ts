import { NextResponse } from "next/server";
import { liveRun } from "@/lib/jobs";
import { err } from "@/lib/http";
import { loadRun, RUN_ID_RE } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!RUN_ID_RE.test(id)) return err("ID tidak valid", 400);
  const live = liveRun(id);
  if (live && live.status === "running") {
    return NextResponse.json({ ok: true, progress: { status: live.status, pagesCrawled: live.pagesCrawled, pagesPlanned: live.pagesPlanned ?? live.maxPages, maxPages: live.maxPages, last: live.pages.at(-1)?.url ?? null } });
  }
  const run = await loadRun(id);
  if (!run) return err("Hasil tidak ditemukan", 404);
  return NextResponse.json({ ok: true, progress: { status: run.status, pagesCrawled: run.pagesCrawled, pagesPlanned: run.pagesPlanned ?? run.maxPages, maxPages: run.maxPages, error: run.error ?? null } });
}
