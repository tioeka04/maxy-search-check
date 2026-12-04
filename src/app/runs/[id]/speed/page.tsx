import RunNav from "@/components/RunNav";
import SpeedPanel from "@/components/SpeedPanel";
import { getRunOr404 } from "@/lib/page-helpers";

export const dynamic = "force-dynamic";

export default async function SpeedPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const run = await getRunOr404(id);
  const urls = run.pages.filter((p) => p.status === 200).sort((a, b) => a.depth - b.depth).map((p) => p.url);
  return (
    <>
      <h1>Kecepatan halaman (PageSpeed Insights)</h1>
      <p className="sub">Memakai Google PageSpeed Insights API. Tanpa API key kuota terbatas; isi PAGESPEED_API_KEY di .env.local bila sering dipakai.</p>
      <RunNav id={id} active="/speed" />
      {run.status !== "done" ? <p className="note">Tunggu pemeriksaan selesai.</p> : <SpeedPanel id={id} urls={urls} initial={run.speed ?? []} />}
    </>
  );
}
