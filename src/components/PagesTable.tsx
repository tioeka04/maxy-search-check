"use client";
import { useMemo, useState } from "react";
import type { Page } from "@/lib/types";
import ExtLink from "./ExtLink";

type Row = Pick<Page, "url" | "status" | "inSitemap" | "depth" | "title" | "lang" | "wordCount" | "jsonLdTypes"> & { issues: number; ids: string[]; sevs: string[] };

export default function PagesTable({ rows, rules }: { rows: Row[]; rules: string[] }) {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [rule, setRule] = useState("all");
  const [sitemap, setSitemap] = useState("all");
  const [sev, setSev] = useState("all");
  const list = useMemo(() => rows.filter((r) =>
    (!q || r.url.toLowerCase().includes(q.toLowerCase()) || (r.title ?? "").toLowerCase().includes(q.toLowerCase())) &&
    (status === "all" || (status === "200" ? r.status === 200 : status === "err" ? r.status !== 200 : true)) &&
    (rule === "all" || r.ids.includes(rule)) &&
    (sitemap === "all" || (sitemap === "yes") === r.inSitemap) &&
    (sev === "all" || r.sevs.includes(sev))), [rows, q, status, rule, sitemap, sev]);
  return (
    <>
      <div className="row" style={{ marginBottom: 12 }}>
        <input type="text" placeholder="Cari URL atau judul…" value={q} onChange={(e) => setQ(e.target.value)} style={{ minWidth: 280 }} />
        <select value={status} onChange={(e) => setStatus(e.target.value)}><option value="all">Semua status</option><option value="200">Status 200</option><option value="err">Bukan 200</option></select>
        <select value={sitemap} onChange={(e) => setSitemap(e.target.value)}><option value="all">Sitemap: semua</option><option value="yes">Ada di sitemap</option><option value="no">Tidak di sitemap</option></select>
        <select value={sev} onChange={(e) => setSev(e.target.value)}><option value="all">Semua prioritas</option><option value="P0">Ada P0</option><option value="P1">Ada P1</option><option value="P2">Ada P2</option></select>
        <select value={rule} onChange={(e) => setRule(e.target.value)}><option value="all">Semua masalah</option>{rules.map((r) => <option key={r} value={r}>{r}</option>)}</select>
        <span className="sub" style={{ margin: 0 }}>{list.length} halaman</span>
      </div>
      <div className="tbl"><table>
        <thead><tr><th>URL</th><th>Status</th><th>Sitemap</th><th>Kedalaman</th><th>Judul</th><th>lang</th><th>Kata</th><th>JSON-LD</th><th>Temuan</th></tr></thead>
        <tbody>{list.map((r) => (
          <tr key={r.url}>
            <td style={{ maxWidth: 320 }}><ExtLink href={r.url} /></td>
            <td className={r.status === 200 ? "" : "warn"}>{r.status || "gagal"}</td>
            <td>{r.inSitemap ? "ya" : "—"}</td><td>{r.depth < 0 ? "hanya sitemap" : r.depth}</td>
            <td>{r.title || <span className="warn">kosong</span>}</td><td>{r.lang ?? "—"}</td><td>{r.wordCount}</td>
            <td>{r.jsonLdTypes.join(", ") || "—"}</td><td><b>{r.issues}</b></td>
          </tr>))}
        </tbody>
      </table></div>
    </>
  );
}
