import { NextResponse } from "next/server";
import { z } from "zod";
import { MAX_PAGES_LIMIT } from "@/lib/config";
import { err, guard, readJson } from "@/lib/http";
import { startRun } from "@/lib/jobs";
import { listRuns } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({ domain: z.string().trim().min(3).max(200), maxPages: z.number().int().min(1).max(MAX_PAGES_LIMIT) }).strict();

export async function GET() {
  return NextResponse.json({ ok: true, runs: await listRuns() });
}

export async function POST(req: Request) {
  const g = guard(req); if (g) return g;
  const body = await readJson(req, schema); if ("error" in body) return body.error;
  try {
    const run = await startRun(body.data.domain, body.data.maxPages);
    return NextResponse.json({ ok: true, id: run.id }, { status: 201 });
  } catch (e) {
    return err(e instanceof Error ? e.message : "Gagal memulai pemeriksaan", 409);
  }
}
