import type { VerifyResult } from "./types";

/** Bandingkan HTML awal vs setelah JavaScript. Kosong = sama (temuan dari HTML awal bisa dipercaya). */
export function verifyDiff(v: VerifyResult): string[] {
  if (!v.rendered) return [];
  const d: string[] = [];
  const r = v.raw, x = v.rendered;
  if ((r.title ?? "") !== (x.title ?? "")) d.push("judul");
  if (r.h1.join("|") !== x.h1.join("|")) d.push("H1");
  if ((r.lang ?? "") !== (x.lang ?? "")) d.push("lang");
  if (!!r.canonical !== !!x.canonical) d.push("canonical");
  if (x.wordCount > Math.max(50, r.wordCount * 1.5)) d.push("jumlah kata");
  return d;
}
