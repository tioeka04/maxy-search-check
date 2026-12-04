import { NextResponse } from "next/server";
import { z } from "zod";
import { buildFixkit, fixkitInputSchema, zipFixkit } from "@/lib/fixkit";
import { err, guard, readJson } from "@/lib/http";
import { loadRun, RUN_ID_RE } from "@/lib/store";

export const runtime = "nodejs";

const schema = z.object({ mode: z.enum(["preview", "zip"]), input: fixkitInputSchema }).strict();

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = guard(req); if (g) return g;
  const { id } = await params;
  if (!RUN_ID_RE.test(id)) return err("ID tidak valid");
  const run = await loadRun(id);
  if (!run || run.status !== "done") return err("Hasil belum selesai atau tidak ditemukan", 404);
  const body = await readJson(req, schema); if ("error" in body) return body.error;
  const result = buildFixkit(run, body.data.input);
  if (!result.ok) return err("Validasi paket gagal, ZIP tidak dibuat", 422, { errors: result.errors });
  if (body.data.mode === "preview") return NextResponse.json({ ok: true, files: result.files, warnings: result.warnings });
  const zip = await zipFixkit(result.files);
  return new Response(new Uint8Array(zip), { headers: { "Content-Type": "application/zip", "Content-Disposition": `attachment; filename="paket-perbaikan-${id}.zip"` } });
}
