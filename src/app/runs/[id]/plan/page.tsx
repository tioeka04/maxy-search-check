import Link from "next/link";
import RunNav from "@/components/RunNav";
import Sev from "@/components/Sev";
import { getRunOr404 } from "@/lib/page-helpers";
import { buildPlan } from "@/lib/plan";
import { ruleMeta } from "@/lib/rules";

export const dynamic = "force-dynamic";
const EFFORT = { 1: "Ringan", 2: "Sedang", 3: "Berat" } as const;

export default async function PlanPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const run = await getRunOr404(id);
  const plan = buildPlan(run);
  const total = plan.reduce((a, b) => a + b.findings, 0);
  return (
    <>
      <h1>Rencana perbaikan</h1>
      <p className="sub">{total} temuan diringkas menjadi <b>{plan.length} langkah</b>, diurutkan dari dampak terbesar dan usaha terkecil. Bagian ini yang diserahkan ke tim web.</p>
      <RunNav id={id} active="/plan" />
      <p className="note" style={{ marginTop: 0 }}>Prioritas = (bobot P0 5 / P1 2 / P2 0,5 × jumlah temuan) ÷ usaha. “Layout utama” berarti masalah muncul di ≥80% halaman, jadi kemungkinan cukup diperbaiki sekali di file layout.</p>
      <div className="grid" style={{ gap: 12 }}>
        {plan.map((it, i) => (
          <div key={it.key} className="card">
            <div className="row" style={{ justifyContent: "space-between", alignItems: "start" }}>
              <div style={{ flex: 1, minWidth: 300 }}>
                <div className="row" style={{ gap: 8 }}><b style={{ fontSize: 20 }}>{i + 1}.</b><Sev s={it.severity} /><span className="sev P2">{it.where}</span><span className="sev P2">Usaha: {EFFORT[it.effort]}</span></div>
                <h3 style={{ margin: "8px 0 4px" }}>{it.action}</h3>
                <div className="sub" style={{ margin: 0, fontSize: 14 }}>Membereskan <b>{it.findings}</b> temuan di <b>{it.pages}</b> halaman · aturan: {it.ruleIds.map((r, j) => <span key={r}>{j ? ", " : ""}<Link href={`/runs/${id}/issues/${r}`}>{ruleMeta(r)?.title ?? r}</Link></span>)}</div>
              </div>
              <div className="stat" style={{ textAlign: "right" }}><div className="k">Prioritas</div><div className="v" style={{ fontSize: 24 }}>{it.priority}</div></div>
            </div>
            {it.templates.length > 0 && (
              <table style={{ marginTop: 10 }}><thead><tr><th>Template / pola URL</th><th>Halaman</th><th>Contoh</th></tr></thead>
                <tbody>{it.templates.map((t) => <tr key={t.template}><td className="ev">{t.template}</td><td>{t.count}</td><td className="ev">{t.samples.map((s) => new URL(s).pathname + new URL(s).search).join(" , ")}</td></tr>)}</tbody></table>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
