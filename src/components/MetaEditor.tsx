"use client";
import { useMemo, useState } from "react";
import { importMetaCsv } from "@/lib/metaImport";

type Row = { url: string; title: string; description: string };
type Props = { id: string; rows: Row[]; initial: Record<string, { title: string; description: string }> };

function count(n: number, min: number, max: number) {
  const cls = n === 0 ? "" : n < min || n > max ? "warn" : "good";
  return <span className={cls} style={{ fontSize: 12 }}>{n} karakter (ideal {min}–{max})</span>;
}

function Preview({ url, title, description }: { url: string; title: string; description: string }) {
  const u = new URL(url);
  const t = title.length > 60 ? title.slice(0, 57) + "…" : title;
  const d = description.length > 160 ? description.slice(0, 157) + "…" : description;
  return (
    <div className="serp card">
      <div className="u">{u.hostname} › {u.pathname.split("/").filter(Boolean).join(" › ")}</div>
      <div className="t">{t || "(judul kosong — Google akan membuat judul sendiri)"}</div>
      <div className="d">{d || "(deskripsi kosong — Google akan mengambil potongan teks halaman)"}</div>
    </div>
  );
}

export default function MetaEditor({ id, rows, initial }: Props) {
  const [props, setProps] = useState<Record<string, { title: string; description: string }>>(() => {
    const o: Record<string, { title: string; description: string }> = {};
    for (const r of rows) o[r.url] = initial[r.url] ?? { title: "", description: "" };
    return o;
  });
  const [sel, setSel] = useState(rows[0]?.url ?? "");
  const [msg, setMsg] = useState<{ kind: "ok" | "err" | "note"; text: string; list?: string[] } | null>(null);
  const [saving, setSaving] = useState(false);
  const [q, setQ] = useState("");

  const dupTitles = useMemo(() => {
    const c = new Map<string, number>();
    for (const v of Object.values(props)) { const t = v.title.trim().toLowerCase(); if (t) c.set(t, (c.get(t) ?? 0) + 1); }
    return new Set([...c].filter(([, n]) => n > 1).map(([t]) => t));
  }, [props]);
  const dupDesc = useMemo(() => {
    const c = new Map<string, number>();
    for (const v of Object.values(props)) { const t = v.description.trim().toLowerCase(); if (t) c.set(t, (c.get(t) ?? 0) + 1); }
    return new Set([...c].filter(([, n]) => n > 1).map(([t]) => t));
  }, [props]);

  const set = (url: string, k: "title" | "description", v: string) => setProps((p) => ({ ...p, [url]: { ...p[url], [k]: v } }));

  async function importCsv(file: File) {
    const r = importMetaCsv(await file.text(), rows.map((x) => x.url));
    if (r.error) { setMsg({ kind: "err", text: r.error }); return; }
    setProps((prev) => {
      const next = { ...prev };
      for (const [u, v] of Object.entries(r.rows)) next[u] = { title: v.title ?? next[u].title, description: v.description ?? next[u].description };
      return next;
    });
    const n = Object.keys(r.rows).length;
    setMsg(r.unknown.length
      ? { kind: "note", text: `${n} baris diimpor. ${r.unknown.length} URL tidak dikenal (tidak ada di hasil pemeriksaan) dan dilewati:`, list: r.unknown }
      : { kind: "ok", text: `${n} baris diimpor. Klik Simpan agar tersimpan.` });
  }

  async function save() {
    setSaving(true); setMsg(null);
    const payload: Record<string, { title: string; description: string }> = {};
    for (const [u, v] of Object.entries(props)) if (v.title.trim() || v.description.trim()) payload[u] = { title: v.title.slice(0, 200), description: v.description.slice(0, 400) };
    const res = await fetch(`/api/runs/${id}/proposals`, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ proposals: payload }) });
    const d = await res.json().catch(() => ({}));
    setSaving(false);
    if (res.ok) setMsg({ kind: "ok", text: `Tersimpan: ${d.saved} usulan.${dupTitles.size ? ` Perhatian: ${dupTitles.size} judul usulan dipakai di lebih dari satu halaman.` : ""}` });
    else setMsg({ kind: "err", text: d.message ?? "Gagal menyimpan" });
  }

  const cur = rows.find((r) => r.url === sel);
  const p = props[sel];
  const filtered = rows.filter((r) => !q || r.url.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="grid" style={{ gap: 16 }}>
      <div className="row">
        <label className="btn ghost">Impor CSV (url,title,description)
          <input type="file" accept=".csv,text/csv" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void importCsv(f); e.target.value = ""; }} />
        </label>
        <button className="btn" onClick={save} disabled={saving}>{saving ? "Menyimpan…" : "Simpan usulan"}</button>
        <input type="text" placeholder="Cari URL…" value={q} onChange={(e) => setQ(e.target.value)} />
        {(dupTitles.size > 0 || dupDesc.size > 0) && <span className="warn">⚠ Ada usulan duplikat: {dupTitles.size} judul, {dupDesc.size} deskripsi</span>}
      </div>
      {msg && <div className={msg.kind === "ok" ? "okbox" : msg.kind === "err" ? "err" : "note"} role="status">{msg.text}{msg.list && <ul>{msg.list.slice(0, 50).map((u, i) => <li key={i} className="ev">{u}</li>)}</ul>}</div>}
      <div className="grid g2" style={{ alignItems: "start" }}>
        <div className="tbl" style={{ maxHeight: "72vh" }}><table>
          <thead><tr><th>URL</th><th>Judul sekarang</th><th>Usulan</th></tr></thead>
          <tbody>{filtered.map((r) => {
            const v = props[r.url];
            const dup = v.title && dupTitles.has(v.title.trim().toLowerCase());
            return (
              <tr key={r.url} onClick={() => setSel(r.url)} style={{ cursor: "pointer", background: r.url === sel ? "#fff6e0" : undefined }}>
                <td className="url" style={{ maxWidth: 220 }}>{new URL(r.url).pathname}</td>
                <td>{r.title || <span className="warn">kosong</span>}</td>
                <td>{v.title ? <span className={dup ? "warn" : ""}>{v.title}{dup ? " (duplikat)" : ""}</span> : "—"}</td>
              </tr>);
          })}</tbody>
        </table></div>
        {cur && p && (
          <div className="card grid" style={{ gap: 12, position: "sticky", top: 12 }}>
            <h3 className="url">{cur.url}</h3>
            <div className="sub" style={{ margin: 0, fontSize: 13 }}>Sekarang: <b>{cur.title || "(kosong)"}</b><br />{cur.description || "(tanpa meta description)"}</div>
            <label className="f">Judul usulan
              <input type="text" value={p.title} maxLength={200} onChange={(e) => set(cur.url, "title", e.target.value)} />
              {count(p.title.length, 30, 60)}
              {p.title && dupTitles.has(p.title.trim().toLowerCase()) && <span className="warn" style={{ fontSize: 12 }}>Judul ini juga dipakai halaman lain</span>}
            </label>
            <label className="f">Meta description usulan
              <textarea rows={3} value={p.description} maxLength={400} onChange={(e) => set(cur.url, "description", e.target.value)} />
              {count(p.description.length, 70, 160)}
              {p.description && dupDesc.has(p.description.trim().toLowerCase()) && <span className="warn" style={{ fontSize: 12 }}>Deskripsi ini juga dipakai halaman lain</span>}
            </label>
            <div><b style={{ fontSize: 13 }}>Pratinjau di Google</b><Preview url={cur.url} title={p.title || cur.title} description={p.description || cur.description} /></div>
          </div>
        )}
      </div>
    </div>
  );
}
