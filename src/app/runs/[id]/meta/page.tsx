import MetaEditor from "@/components/MetaEditor";
import RunNav from "@/components/RunNav";
import { getRunOr404 } from "@/lib/page-helpers";

export const dynamic = "force-dynamic";

export default async function MetaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const run = await getRunOr404(id);
  const rows = run.pages.filter((p) => p.status === 200).map((p) => ({ url: p.url, title: p.title ?? "", description: p.metaDescription ?? "" }));
  return (
    <>
      <h1>Editor judul & meta description</h1>
      <p className="sub">Tim DM menulis usulan di sini atau impor CSV. Usulan masuk ke meta.csv di paket perbaikan.</p>
      <RunNav id={id} active="/meta" />
      {run.status !== "done" ? <p className="note">Tunggu pemeriksaan selesai.</p> : <MetaEditor id={id} rows={rows} initial={run.proposals ?? {}} />}
    </>
  );
}
