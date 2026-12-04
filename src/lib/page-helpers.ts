import { notFound } from "next/navigation";
import { loadRun, RUN_ID_RE } from "./store";

export async function getRunOr404(id: string) {
  if (!RUN_ID_RE.test(id)) notFound();
  const run = await loadRun(id);
  if (!run) notFound();
  return run;
}
