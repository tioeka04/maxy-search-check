import { crawl, originOf } from "./crawler";
import { isAllowedHost } from "./config";
import { newRunId, saveRun } from "./store";
import type { Run } from "./types";

type Jobs = Map<string, Run>;
const g = globalThis as unknown as { __mscJobs?: Jobs };
const jobs: Jobs = (g.__mscJobs ??= new Map());

export function runningJob(): Run | undefined {
  return [...jobs.values()].find((r) => r.status === "running");
}
export function liveRun(id: string) { return jobs.get(id); }

/** Mulai pemeriksaan di latar belakang. Satu pemeriksaan sekaligus, supaya situs tidak dibebani. */
export async function startRun(domain: string, maxPages: number): Promise<Run> {
  const origin = originOf(domain);
  if (!isAllowedHost(new URL(origin).hostname)) throw new Error("Domain ini tidak ada di ALLOWED_DOMAINS");
  if (runningJob()) throw new Error("Masih ada pemeriksaan yang berjalan. Tunggu sampai selesai.");
  const run: Run = { id: newRunId(), domain: origin, startedAt: new Date().toISOString(), status: "running", pagesCrawled: 0, maxPages, score: 100, counts: { P0: 0, P1: 0, P2: 0 }, siteChecks: [], pages: [] };
  jobs.set(run.id, run);
  await saveRun(run);
  void crawl(run, { domain: origin, maxPages, onProgress: (r) => saveRun(r) })
    .catch(async (e) => {
      run.status = "failed";
      run.error = e instanceof Error ? e.message : "Pemeriksaan gagal";
      run.finishedAt = new Date().toISOString();
      await saveRun(run); // data yang sudah didapat tetap tersimpan
    })
    .finally(() => setTimeout(() => jobs.delete(run.id), 60_000));
  return run;
}
