import { NextResponse } from "next/server";
import { z } from "zod";
import { err, guard, readJson } from "@/lib/http";
import { loadRun, RUN_ID_RE, saveRun } from "@/lib/store";

export const runtime = "nodejs";

const schema = z.object({
  proposals: z.record(z.string().max(2000), z.object({ title: z.string().max(200), description: z.string().max(400) }).strict()),
}).strict();

/** Simpan usulan judul/meta. Hanya URL yang ada di hasil (status 200) yang diterima. */
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = guard(req); if (g) return g;
  const { id } = await params;
  if (!RUN_ID_RE.test(id)) return err("ID tidak valid");
  const run = await loadRun(id);
  if (!run) return err("Hasil tidak ditemukan", 404);
  if (run.status === "running") return err("Pemeriksaan masih berjalan", 409);
  const body = await readJson(req, schema, 1_000_000); if ("error" in body) return body.error;
  const known = new Set(run.pages.filter((p) => p.status === 200).map((p) => p.url));
  const unknown = Object.keys(body.data.proposals).filter((u) => !known.has(u));
  const clean: Record<string, { title: string; description: string }> = {};
  for (const [u, v] of Object.entries(body.data.proposals)) {
    if (!known.has(u)) continue;
    const title = v.title.trim(), description = v.description.trim();
    if (title || description) clean[u] = { title, description };
  }
  run.proposals = clean;
  await saveRun(run);
  return NextResponse.json({ ok: true, saved: Object.keys(clean).length, unknown });
}
