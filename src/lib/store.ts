import { promises as fs } from "node:fs";
import path from "node:path";
import type { Run } from "./types";

export const RUN_ID_RE = /^\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}(-\d{1,3})?$/;

export function dataDir() {
  return process.env.DATA_DIR ?? path.join(/* turbopackIgnore: true */ process.cwd(), "data", "runs");
}

/** Id hanya dari pola tanggal: mencegah path traversal. */
function fileFor(id: string) {
  if (!RUN_ID_RE.test(id)) throw new Error("ID hasil tidak valid");
  return path.join(dataDir(), `${id}.json`);
}

export function newRunId(now = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}T${p(now.getHours())}-${p(now.getMinutes())}-${p(now.getSeconds())}`;
}

export async function saveRun(run: Run) {
  await fs.mkdir(dataDir(), { recursive: true });
  const file = fileFor(run.id);
  const tmp = `${file}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(run), "utf8");
  await fs.rename(tmp, file); // tulis atomik: data lama tidak rusak bila proses berhenti
}

export async function loadRun(id: string): Promise<Run | null> {
  try { return JSON.parse(await fs.readFile(fileFor(id), "utf8")) as Run; } catch { return null; }
}

export async function listRuns(): Promise<Pick<Run, "id" | "domain" | "startedAt" | "status" | "score" | "pagesCrawled" | "counts">[]> {
  await fs.mkdir(dataDir(), { recursive: true });
  const files = (await fs.readdir(dataDir())).filter((f) => f.endsWith(".json") && RUN_ID_RE.test(f.slice(0, -5)));
  const out = [];
  for (const f of files) {
    const r = await loadRun(f.slice(0, -5));
    if (r) out.push({ id: r.id, domain: r.domain, startedAt: r.startedAt, status: r.status, score: r.score, pagesCrawled: r.pagesCrawled, counts: r.counts });
  }
  return out.sort((a, b) => b.id.localeCompare(a.id));
}
