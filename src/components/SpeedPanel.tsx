"use client";
import { useState } from "react";
import type { SpeedResult } from "@/lib/types";

const fmtMs = (v: number | null) => (v == null ? "—" : `${(v / 1000).toFixed(1)} dtk`);
const score = (v: number | null) => v == null ? "—" : <b style={{ color: v >= 90 ? "var(--ok)" : v >= 50 ? "var(--p1)" : "var(--p0)" }}>{v}</b>;

export default function SpeedPanel({ id, urls, initial }: { id: string; urls: string[]; initial: SpeedResult[] }) {
  const [picked, setPicked] = useState<string[]>(urls.slice(0, 1));
  const [results, setResults] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  function toggle(u: string) { setPicked((p) => p.includes(u) ? p.filter((x) => x !== u) : p.length >= 5 ? p : [...p, u]); }
  async function run() {
    setBusy(true); setMsg("");
    const res = await fetch(`/api/runs/${id}/speed`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ urls: picked }) });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) { setMsg(d.message ?? "Gagal"); return; }
    setResults((r) => [...r.filter((x) => !picked.includes(x.url)), ...d.results]);
  }
  return (
    <div className="grid" style={{ gap: 16 }}>
      <div className="card">
        <b>Pilih maksimal 5 halaman ({picked.length}/5)</b>
        <div className="grid" style={{ gap: 4, maxHeight: 220, overflow: "auto", marginTop: 8 }}>
          {urls.map((u) => <label key={u} className="url"><input type="checkbox" checked={picked.includes(u)} onChange={() => toggle(u)} disabled={!picked.includes(u) && picked.length >= 5} /> {u}</label>)}
        </div>
        <div className="row" style={{ marginTop: 10 }}>
          <button className="btn" disabled={busy || !picked.length} onClick={run}>{busy ? `Mengecek ${picked.length * 2} pengujian satu per satu…` : "Cek kecepatan (mobile + desktop)"}</button>
          <span className="sub" style={{ margin: 0 }}>Tiap pengujian ±20–40 detik.</span>
        </div>
        {msg && <p className="err">{msg}</p>}
      </div>
      {results.length > 0 && (
        <div className="tbl"><table>
          <thead><tr><th>URL</th><th>Perangkat</th><th>Performa</th><th>SEO</th><th>Aksesibilitas</th><th>LCP</th><th>CLS</th><th>TBT</th><th>3 saran teratas</th></tr></thead>
          <tbody>{results.map((r, i) => (
            <tr key={i}>
              <td className="url" style={{ maxWidth: 240 }}>{r.url}</td><td>{r.strategy === "mobile" ? "Mobile" : "Desktop"}</td>
              {r.error ? <td colSpan={7} className="warn">{r.error}</td> : (<>
                <td>{score(r.performance)}</td><td>{score(r.seo)}</td><td>{score(r.accessibility)}</td>
                <td>{fmtMs(r.lcpMs)}</td><td>{r.cls == null ? "—" : r.cls.toFixed(3)}</td><td>{r.tbtMs == null ? "—" : `${Math.round(r.tbtMs)} ms`}</td>
                <td><ul style={{ margin: 0, paddingLeft: 16 }}>{r.topSuggestions.map((s, j) => <li key={j}>{s.title}{s.savings ? ` (${s.savings})` : ""}</li>)}</ul></td>
              </>)}
            </tr>))}
          </tbody>
        </table></div>
      )}
    </div>
  );
}
