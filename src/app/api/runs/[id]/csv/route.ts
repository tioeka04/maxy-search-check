import { err } from "@/lib/http";
import { findingsCsv, pagesCsv } from "@/lib/reports";
import { loadRun, RUN_ID_RE } from "@/lib/store";

export const runtime = "nodejs";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!RUN_ID_RE.test(id)) return err("ID tidak valid");
  const run = await loadRun(id);
  if (!run) return err("Hasil tidak ditemukan", 404);
  const type = new URL(req.url).searchParams.get("type") === "pages" ? "pages" : "findings";
  const body = type === "pages" ? pagesCsv(run) : findingsCsv(run);
  return new Response(body, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${type === "pages" ? "halaman" : "temuan"}-${id}.csv"` } });
}
