import { allFindings } from "./rules";
import type { Finding, Run } from "./types";

const key = (f: Finding) => `${f.ruleId}|${f.url ?? "site"}`;

/** Bandingkan dua hasil: a = sebelum, b = sesudah. */
export function compareRuns(a: Run, b: Run) {
  const fa = new Map(allFindings(a).map((f) => [key(f), f]));
  const fb = new Map(allFindings(b).map((f) => [key(f), f]));
  const resolved = [...fa.entries()].filter(([k]) => !fb.has(k)).map(([, f]) => f);
  const added = [...fb.entries()].filter(([k]) => !fa.has(k)).map(([, f]) => f);
  return {
    scoreDelta: Math.round((b.score - a.score) * 10) / 10,
    counts: { before: a.counts, after: b.counts },
    pages: { before: a.pagesCrawled, after: b.pagesCrawled },
    resolved, added,
  };
}
