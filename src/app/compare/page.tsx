import ExtLink from "@/components/ExtLink";
import Sev from "@/components/Sev";
import { compareRuns } from "@/lib/compare";
import { ruleMeta } from "@/lib/rules";
import { listRuns, loadRun, RUN_ID_RE } from "@/lib/store";
import type { Finding } from "@/lib/types";

export const dynamic = "force-dynamic";

function List({ items, kind }: { items: Finding[]; kind: "resolved" | "added" }) {
  if (!items.length) return <p className="sub">Tidak ada.</p>;
  return (
    <div className="tbl" style={{ maxHeight: 480 }}><table>
      <thead><tr><th>Prioritas</th><th>Masalah</th><th>URL</th></tr></thead>
      <tbody>{items.map((f, i) => (
        <tr key={i} className={kind}><td><Sev s={f.severity} /></td><td className={kind}>{ruleMeta(f.ruleId)?.title ?? f.ruleId}</td><td>{f.url ? <ExtLink href={f.url} /> : "Seluruh situs"}</td></tr>
      ))}</tbody>
    </table></div>
  );
}

export default async function ComparePage({ searchParams }: { searchParams: Promise<{ a?: string; b?: string }> }) {
  const sp = await searchParams;
  const runs = (await listRuns()).filter((r) => r.status === "done");
  const a = sp.a && RUN_ID_RE.test(sp.a) ? await loadRun(sp.a) : null;
  const b = sp.b && RUN_ID_RE.test(sp.b) ? await loadRun(sp.b) : null;
  const diff = a && b ? compareRuns(a, b) : null;
  const delta = (k: "P0" | "P1" | "P2") => diff ? diff.counts.after[k] - diff.counts.before[k] : 0;
  return (
    <>
      <h1>Bandingkan dua hasil</h1>
      <p className="sub">Pilih hasil lama (sebelum perbaikan) dan hasil baru (sesudah).</p>
      <form className="card row" method="get">
        <label className="f">Sebelum<select name="a" defaultValue={sp.a ?? runs[1]?.id}>{runs.map((r) => <option key={r.id} value={r.id}>{r.id} · skor {r.score}</option>)}</select></label>
        <label className="f">Sesudah<select name="b" defaultValue={sp.b ?? runs[0]?.id}>{runs.map((r) => <option key={r.id} value={r.id}>{r.id} · skor {r.score}</option>)}</select></label>
        <button className="btn" style={{ alignSelf: "end" }}>Bandingkan</button>
      </form>
      {runs.length < 2 && <p className="note" style={{ marginTop: 12 }}>Perlu minimal dua pemeriksaan yang selesai.</p>}
      {(sp.a || sp.b) && !diff && <p className="err" style={{ marginTop: 12 }}>Hasil tidak ditemukan.</p>}
      {diff && a && b && (<>
        <div className="grid g5" style={{ marginTop: 18 }}>
          <div className="card stat"><div className="k">Skor</div><div className="v">{a.score} → {b.score}</div><div className={diff.scoreDelta >= 0 ? "good" : "warn"}>{diff.scoreDelta >= 0 ? "+" : ""}{diff.scoreDelta}</div></div>
          {(["P0", "P1", "P2"] as const).map((k) => (
            <div key={k} className="card stat"><div className="k"><Sev s={k} /></div><div className="v">{diff.counts.before[k]} → {diff.counts.after[k]}</div><div className={delta(k) <= 0 ? "good" : "warn"}>{delta(k) > 0 ? "+" : ""}{delta(k)}</div></div>
          ))}
          <div className="card stat"><div className="k">Halaman</div><div className="v">{diff.pages.before} → {diff.pages.after}</div></div>
        </div>
        <div className="grid g2" style={{ marginTop: 18 }}>
          <div><h2 className="resolved">✓ Sudah beres ({diff.resolved.length})</h2><List items={diff.resolved} kind="resolved" /></div>
          <div><h2 className="added">✗ Masalah baru ({diff.added.length})</h2><List items={diff.added} kind="added" /></div>
        </div>
      </>)}
    </>
  );
}
