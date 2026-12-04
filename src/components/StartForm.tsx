"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function StartForm() {
  const router = useRouter();
  const [domain, setDomain] = useState("https://www.maxy.academy");
  const [maxPages, setMaxPages] = useState(200);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  async function start(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg("");
    const res = await fetch("/api/runs", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ domain, maxPages }) });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.id) router.push(`/runs/${data.id}`);
    else { setMsg(data.message ?? "Gagal memulai"); setBusy(false); }
  }
  return (
    <form onSubmit={start} className="card grid" style={{ gap: 14 }}>
      <div className="row">
        <label className="f" style={{ flex: 1, minWidth: 280 }}>Domain
          <input type="text" value={domain} onChange={(e) => setDomain(e.target.value)} required maxLength={200} />
        </label>
        <label className="f">Batas halaman (maks 500)
          <input type="number" value={maxPages} min={1} max={500} onChange={(e) => setMaxPages(Number(e.target.value))} />
        </label>
        <button className="btn" disabled={busy} style={{ alignSelf: "end" }}>{busy ? "Memulai…" : "Mulai pemeriksaan"}</button>
      </div>
      <p className="sub" style={{ margin: 0 }}>Patuh robots.txt, maksimal 2 permintaan per detik, hanya halaman publik. Estimasi: 200 halaman ≈ 2 menit.</p>
      {msg && <p className="err" role="alert">{msg}</p>}
    </form>
  );
}
