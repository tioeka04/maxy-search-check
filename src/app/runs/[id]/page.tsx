import Link from "next/link";
import ExtLink from "@/components/ExtLink";
import Progress from "@/components/Progress";
import RunNav from "@/components/RunNav";
import Sev from "@/components/Sev";
import { liveRun } from "@/lib/jobs";
import { getRunOr404 } from "@/lib/page-helpers";
import { groupByRule } from "@/lib/reports";
import { RULE_SCORE_FORMULA, ruleMeta, SCORE_FORMULA } from "@/lib/rules";

export const dynamic = "force-dynamic";

export default async function RunPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const run = await getRunOr404(id);
  if (run.status === "running") {
    const live = liveRun(id);
    return (
      <>
        <h1>Pemeriksaan {run.domain}</h1>
        <p className="sub">Mulai {new Date(run.startedAt).toLocaleString("id-ID")}</p>
        <Progress id={id} initial={{ status: "running", pagesCrawled: live?.pagesCrawled ?? run.pagesCrawled, pagesPlanned: live?.pagesPlanned ?? run.maxPages, maxPages: run.maxPages }} />
      </>
    );
  }
  const groups = groupByRule(run);
  const ok200 = run.pages.filter((p) => p.status === 200).length;
  const base = run.evaluatedPages ?? ok200;
  return (
    <>
      <h1>Hasil pemeriksaan {run.domain}</h1>
      <p className="sub">{run.id.replace("T", " ")} · {run.pagesCrawled} halaman ({ok200} status 200) · sitemap {run.sitemap?.found ? `${run.sitemap.urls.length} URL` : "tidak ditemukan"} · robots.txt {run.robotsFound ? "ada" : "tidak ada"}</p>
      <RunNav id={id} active="" />
      {run.status === "failed" && <p className="err">Pemeriksaan berhenti: {run.error}. Data yang sempat diambil tetap ditampilkan.</p>}
      <div className="grid g5">
        <div className="card stat"><div className="k"><span className="tip" title={SCORE_FORMULA}>Skor kesehatan (PRD) ⓘ</span></div><div className="v">{run.score}</div>
          {run.ruleScore != null && <div className="sub" style={{ margin: 0, fontSize: 13 }}><span className="tip" title={RULE_SCORE_FORMULA}>Skor jenis masalah: <b>{run.ruleScore}</b> ⓘ</span></div>}</div>
        <div className="card stat"><div className="k">Halaman diperiksa</div><div className="v">{run.pagesCrawled}</div>
          {run.evaluatedPages != null && <div className="sub" style={{ margin: 0, fontSize: 13 }}>{run.evaluatedPages} halaman unik dinilai{run.queryVariantsSkipped ? ` · ${run.queryVariantsSkipped} varian ?query dilewati` : ""}</div>}</div>
        <div className="card stat"><div className="k"><Sev s="P0" /></div><div className="v" style={{ color: "var(--p0)" }}>{run.counts.P0}</div></div>
        <div className="card stat"><div className="k"><Sev s="P1" /></div><div className="v" style={{ color: "var(--p1)" }}>{run.counts.P1}</div></div>
        <div className="card stat"><div className="k"><Sev s="P2" /></div><div className="v">{run.counts.P2}</div></div>
      </div>
      <p className="sub" style={{ marginTop: 8, fontSize: 13 }}>{SCORE_FORMULA}.{run.ruleScore != null && <> {RULE_SCORE_FORMULA}.</>}</p>
      <div className="row" style={{ marginTop: 8 }}>
        <Link className="btn" href={`/runs/${id}/plan`}>Lihat rencana perbaikan</Link>
        <a className="btn ghost" href={`/api/runs/${id}/csv?type=findings`}>Unduh temuan (CSV)</a>
        <a className="btn ghost" href={`/api/runs/${id}/csv?type=pages`}>Unduh daftar halaman (CSV)</a>
        <Link className="btn ghost" href={`/runs/${id}/fixkit`}>Buat paket perbaikan</Link>
      </div>
      <h2>Masalah per aturan</h2>
      <p className="note" style={{ marginTop: 0 }}>Cara baca: masalah yang muncul di hampir semua halaman (≥80%) biasanya berasal dari <b>satu pengaturan di template</b>, jadi cukup satu kali perbaikan. Semua data dibaca dari HTML awal halaman (sebelum JavaScript berjalan).</p>
      {groups.length === 0 ? <p className="okbox">Tidak ada masalah ditemukan.</p> : (
        <div className="tbl"><table>
          <thead><tr><th>Prioritas</th><th>Masalah</th><th>Kode</th><th>Jumlah</th><th>Cakupan</th><th></th></tr></thead>
          <tbody>{groups.map((g) => (
            <tr key={g.ruleId}>
              <td><Sev s={g.severity} /></td><td>{ruleMeta(g.ruleId)?.title ?? g.sample}</td><td className="ev">{g.ruleId}</td><td><b>{g.count}</b></td>
              <td>{g.pageRule ? <span className={g.count / Math.max(1, base) >= 0.8 ? "warn" : ""}>{Math.round((g.count / Math.max(1, base)) * 100)}% halaman{g.count / Math.max(1, base) >= 0.8 ? " · kemungkinan dari template" : ""}</span> : <span className="sub">seluruh situs</span>}</td>
              <td><Link href={`/runs/${id}/issues/${g.ruleId}`}>Lihat detail</Link></td>
            </tr>))}
          </tbody>
        </table></div>
      )}
      {run.hostChecks && run.hostChecks.length > 0 && (<>
        <h2>Cek host</h2>
        <div className="tbl"><table><thead><tr><th>URL</th><th>Status</th><th>Dialihkan ke</th></tr></thead>
          <tbody>{run.hostChecks.map((h) => <tr key={h.url}><td><ExtLink href={h.url} /></td><td>{h.status || "gagal"}</td><td className="ev">{h.location ?? "—"}</td></tr>)}</tbody></table></div>
      </>)}
    </>
  );
}
