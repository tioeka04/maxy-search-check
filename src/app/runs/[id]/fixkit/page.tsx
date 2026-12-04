import FixkitForm from "@/components/FixkitForm";
import RunNav from "@/components/RunNav";
import { getRunOr404 } from "@/lib/page-helpers";

export const dynamic = "force-dynamic";

export default async function FixkitPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const run = await getRunOr404(id);
  return (
    <>
      <h1>Paket perbaikan</h1>
      <p className="sub">Isi: sitemap.xml, meta.csv, schema-jsonld.html, .htaccess, PANDUAN.md, temuan.csv. Semua divalidasi sebelum diunduh.</p>
      <RunNav id={id} active="/fixkit" />
      {run.status !== "done" ? <p className="note">Tunggu pemeriksaan selesai.</p> : <FixkitForm id={id} domain={run.domain} />}
    </>
  );
}
