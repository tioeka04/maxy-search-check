import Link from "next/link";
import { notFound } from "next/navigation";
import ExtLink from "@/components/ExtLink";
import RunNav from "@/components/RunNav";
import Sev from "@/components/Sev";
import { getRunOr404 } from "@/lib/page-helpers";
import { allFindings, ruleMeta } from "@/lib/rules";
import { groupByTemplate } from "@/lib/templates";

export const dynamic = "force-dynamic";

export default async function IssuePage({ params }: { params: Promise<{ id: string; ruleId: string }> }) {
  const { id, ruleId } = await params;
  const run = await getRunOr404(id);
  const meta = ruleMeta(ruleId);
  if (!meta) notFound();
  const list = allFindings(run).filter((f) => f.ruleId === ruleId);
  const byUrl = new Map(run.pages.map((p) => [p.url, p]));
  const groups = groupByTemplate(list.map((f) => f.url ?? run.domain), run.pages.map((p) => p.url));
  return (
    <>
      <p><Link href={`/runs/${id}`}>← Kembali ke ringkasan</Link></p>
      <h1>{meta.title}</h1>
      <p className="sub"><Sev s={meta.severity} /> <span className="ev">{meta.id}</span> · {list.length} temuan</p>
      <RunNav id={id} active="" />
      {groups.length > 1 && (<>
        <h2 style={{ marginTop: 0 }}>Per template</h2>
        <div className="tbl" style={{ marginBottom: 20 }}><table>
          <thead><tr><th>Pola URL</th><th>Jumlah</th><th>Contoh</th></tr></thead>
          <tbody>{groups.map((g) => <tr key={g.template}><td className="ev">{g.template}</td><td><b>{g.count}</b></td><td className="ev">{g.samples.map((s) => { try { const u = new URL(s); return u.pathname + u.search; } catch { return s; } }).join(" , ")}</td></tr>)}</tbody>
        </table></div>
        <h2>Semua temuan</h2>
      </>)}
      <div className="tbl"><table>
        <thead><tr><th style={{ width: "30%" }}>URL</th><th>Pesan</th><th style={{ width: "38%" }}>Bukti</th></tr></thead>
        <tbody>{list.map((f, i) => {
          const pg = f.url ? byUrl.get(f.url) : undefined;
          return (
            <tr key={i}>
              <td>{f.url ? <ExtLink href={f.url} /> : "Seluruh situs"}{pg?.fetchedAt && <div className="sub" style={{ margin: 0, fontSize: 12 }}>diambil {new Date(pg.fetchedAt).toLocaleString("id-ID")}</div>}</td>
              <td>{f.message}</td>
              <td className="ev">{f.evidence}
                {pg?.headSnippet && <details><summary style={{ cursor: "pointer", fontFamily: "inherit" }}>Lihat HTML asli</summary><pre className="file" style={{ maxHeight: 260 }}>{pg.headSnippet}</pre></details>}
              </td>
            </tr>);
        })}</tbody>
      </table></div>
    </>
  );
}
