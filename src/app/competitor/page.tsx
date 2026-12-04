"use client";
import { useState } from "react";

type Side = { url: string; status: number; title: string | null; metaDescription: string | null; h1: string[]; lang: string | null; canonical: string | null; wordCount: number; jsonLdTypes: string[]; ogTitle: string | null; ogImage: string | null; performance: number | null; speedError: string | null };

const ROWS: [string, (s: Side) => string][] = [
  ["Status", (s) => String(s.status)],
  ["Judul", (s) => s.title ? `${s.title} (${s.title.length} karakter)` : "— kosong"],
  ["Meta description", (s) => s.metaDescription ? `${s.metaDescription} (${s.metaDescription.length})` : "— kosong"],
  ["H1", (s) => s.h1.join(" | ") || "— tidak ada"],
  ["Bahasa (lang)", (s) => s.lang ?? "— tidak ada"],
  ["Canonical", (s) => s.canonical ?? "— tidak ada"],
  ["Jumlah kata", (s) => String(s.wordCount)],
  ["JSON-LD", (s) => s.jsonLdTypes.join(", ") || "— tidak ada"],
  ["og:title", (s) => s.ogTitle ?? "— tidak ada"],
  ["og:image", (s) => s.ogImage ? "ada" : "— tidak ada"],
  ["PageSpeed mobile", (s) => s.performance != null ? String(s.performance) : s.speedError ?? "—"],
];

export default function CompetitorPage() {
  const [maxyUrl, setMaxy] = useState("https://www.maxy.academy/enterprise");
  const [compUrl, setComp] = useState("");
  const [withSpeed, setSpeed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [data, setData] = useState<{ maxy: Side; competitor: Side } | null>(null);
  async function go(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg(""); setData(null);
    const res = await fetch("/api/competitor", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ maxyUrl, competitorUrl: compUrl, withSpeed }) });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    if (res.ok) setData(d); else setMsg(d.issues?.join(", ") || d.message || "Gagal");
  }
  return (
    <>
      <h1>Bandingkan dengan kompetitor</h1>
      <p className="sub">Satu halaman MAXY vs satu halaman kompetitor. Hanya mengambil dua halaman itu (tanpa crawl).</p>
      <form className="card grid" style={{ gap: 12 }} onSubmit={go}>
        <div className="grid g2">
          <label className="f">URL MAXY<input type="url" value={maxyUrl} onChange={(e) => setMaxy(e.target.value)} required /></label>
          <label className="f">URL kompetitor<input type="url" value={compUrl} onChange={(e) => setComp(e.target.value)} placeholder="https://…" required /></label>
        </div>
        <div className="row">
          <label><input type="checkbox" checked={withSpeed} onChange={(e) => setSpeed(e.target.checked)} /> Sertakan skor PageSpeed mobile (lebih lama)</label>
          <button className="btn" disabled={busy}>{busy ? "Mengambil…" : "Bandingkan"}</button>
        </div>
        {msg && <p className="err">{msg}</p>}
      </form>
      {data && (
        <div className="tbl" style={{ marginTop: 18 }}><table>
          <thead><tr><th style={{ width: 160 }}>Aspek</th><th>MAXY<br /><span className="ev">{data.maxy.url}</span></th><th>Kompetitor<br /><span className="ev">{data.competitor.url}</span></th></tr></thead>
          <tbody>{ROWS.map(([label, f]) => <tr key={label}><td><b>{label}</b></td><td>{f(data.maxy)}</td><td>{f(data.competitor)}</td></tr>)}</tbody>
        </table></div>
      )}
    </>
  );
}
