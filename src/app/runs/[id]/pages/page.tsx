import PagesTable from "@/components/PagesTable";
import RunNav from "@/components/RunNav";
import { getRunOr404 } from "@/lib/page-helpers";

export const dynamic = "force-dynamic";

export default async function PagesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const run = await getRunOr404(id);
  const rows = run.pages.map((p) => ({ url: p.url, status: p.status, inSitemap: p.inSitemap, depth: p.depth, title: p.title, lang: p.lang, wordCount: p.wordCount, jsonLdTypes: p.jsonLdTypes, issues: p.findings.length, ids: p.findings.map((f) => f.ruleId), sevs: [...new Set(p.findings.map((f) => f.severity))] }));
  const rules = [...new Set(rows.flatMap((r) => r.ids))].sort();
  return (
    <>
      <h1>Semua halaman</h1>
      <p className="sub">{run.domain} · {run.pages.length} halaman</p>
      <RunNav id={id} active="/pages" />
      <PagesTable rows={rows} rules={rules} />
    </>
  );
}
