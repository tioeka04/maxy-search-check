import { parseCsv } from "./csv";

export type ImportResult = { rows: Record<string, { title?: string; description?: string }>; unknown: string[]; error?: string };

/** Baca CSV url,title,description lalu cocokkan ke URL hasil pemeriksaan. URL asing dilaporkan, tidak diam-diam dibuang. */
export function importMetaCsv(text: string, knownUrls: string[]): ImportResult {
  const table = parseCsv(text.replace(/^﻿/, ""));
  const head = (table[0] ?? []).map((h) => h.trim().toLowerCase());
  const iu = head.indexOf("url"), it = head.indexOf("title"), idx = head.indexOf("description");
  if (iu < 0 || (it < 0 && idx < 0)) return { rows: {}, unknown: [], error: "CSV harus punya kolom url, title, description di baris pertama." };
  const norm = (u: string) => u.trim().replace(/\/$/, "");
  const byNorm = new Map(knownUrls.map((u) => [norm(u), u]));
  const rows: ImportResult["rows"] = {};
  const unknown: string[] = [];
  for (const line of table.slice(1)) {
    const raw = (line[iu] ?? "").trim();
    if (!raw) continue;
    const url = byNorm.get(norm(raw));
    if (!url) { unknown.push(raw); continue; }
    rows[url] = {
      ...(it >= 0 ? { title: (line[it] ?? "").trim().slice(0, 200) } : {}),
      ...(idx >= 0 ? { description: (line[idx] ?? "").trim().slice(0, 400) } : {}),
    };
  }
  return { rows, unknown };
}
