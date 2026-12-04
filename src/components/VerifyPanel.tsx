"use client";
import { useState } from "react";
import { verifyDiff } from "@/lib/verifyDiff";
import type { VerifyResult } from "@/lib/types";

const show = (v: string | null | undefined) => v ?? <span className="warn">kosong</span>;

export default function VerifyPanel({ id, urls, initial }: { id: string; urls: string[]; initial: VerifyResult[] }) {
  const [picked, setPicked] = useState<string[]>(urls.slice(0, 10));
  const [results, setResults] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const toggle = (u: string) => setPicked((p) => p.includes(u) ? p.filter((x) => x !== u) : p.length >= 20 ? p : [...p, u]);
  async function run() {
    setBusy(true); setMsg("");
    const res = await fetch(`/api/runs/${id}/verify`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ urls: picked }) });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) { setMsg(d.message ?? "Gagal"); return; }
    setResults((r) => [...r.filter((x) => !picked.includes(x.url)), ...d.results]);
  }
  const done = results.filter((r) => r.rendered);
  const same = done.filter((r) => verifyDiff(r).length === 0).length;
  return (
    <div className="grid" style={{ gap: 16 }}>
      <div className="card">
        <b>Pilih halaman sampel ({picked.length}/20)</b>
        <div className="grid" style={{ gap: 4, maxHeight: 220, overflow: "auto", marginTop: 8 }}>
          {urls.map((u) => <label key={u} className="url"><input type="checkbox" checked={picked.includes(u)} onChange={() => toggle(u)} disabled={!picked.includes(u) && picked.length >= 20} /> {u}</label>)}
        </div>
        <div className="row" style={{ marginTop: 10 }}>
          <button className="btn" disabled={busy || !picked.length} onClick={run}>{busy ? `Membuka ${picked.length} halaman di browser…` : "Verifikasi dengan JavaScript"}</button>
          <span className="sub" style={{ margin: 0 }}>Butuh Google Chrome atau Microsoft Edge terpasang. ±3–5 detik per halaman.</span>
        </div>
        {msg && <p className="err">{msg}</p>}
      </div>
      {done.length > 0 && (
        <div className={same === done.length ? "okbox" : "note"}>
          <b>{same} dari {done.length} halaman</b> hasilnya sama antara HTML awal dan setelah JavaScript berjalan.
          {same === done.length ? " Temuan dari pemeriksaan bisa dipakai apa adanya untuk halaman ini." : " Untuk halaman yang berbeda, cek kolom yang ditandai sebelum memasukkan temuannya ke laporan."}
        </div>
      )}
      {results.length > 0 && (
        <div className="tbl"><table>
          <thead><tr><th>URL</th><th>Bagian</th><th>HTML awal</th><th>Setelah JavaScript</th></tr></thead>
          <tbody>{results.flatMap((r) => {
            if (!r.rendered) return [<tr key={r.url}><td className="url">{r.url}</td><td colSpan={3} className="warn">{r.error}</td></tr>];
            const diff = verifyDiff(r);
            const rows: [string, string, React.ReactNode, React.ReactNode][] = [
              ["judul", "Judul", show(r.raw.title), show(r.rendered.title)],
              ["H1", "H1", r.raw.h1.join(" | ") || show(null), r.rendered.h1.join(" | ") || show(null)],
              ["lang", "lang", show(r.raw.lang), show(r.rendered.lang)],
              ["canonical", "Canonical", show(r.raw.canonical), show(r.rendered.canonical)],
              ["jumlah kata", "Jumlah kata", r.raw.wordCount, r.rendered.wordCount],
            ];
            return rows.map(([k, label, a, b], i) => (
              <tr key={r.url + k} style={{ background: diff.includes(k) ? "#fff3e0" : undefined }}>
                {i === 0 && <td rowSpan={5} className="url" style={{ maxWidth: 260 }}>{r.url}<div style={{ marginTop: 6 }}>{diff.length ? <span className="warn">Beda: {diff.join(", ")}</span> : <span className="good">✓ Sama</span>}</div></td>}
                <td>{label}</td><td>{a}</td><td>{b}</td>
              </tr>));
          })}</tbody>
        </table></div>
      )}
    </div>
  );
}
