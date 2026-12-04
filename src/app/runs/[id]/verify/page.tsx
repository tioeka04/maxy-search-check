import RunNav from "@/components/RunNav";
import VerifyPanel from "@/components/VerifyPanel";
import { getRunOr404 } from "@/lib/page-helpers";

export const dynamic = "force-dynamic";

export default async function VerifyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const run = await getRunOr404(id);
  // Sampel: halaman unik (tanpa ?query), dangkal dulu, lalu satu per pola URL supaya mewakili template berbeda.
  const seen = new Set<string>();
  const urls = run.pages.filter((p) => p.status === 200 && !new URL(p.url).search).sort((a, b) => a.depth - b.depth)
    .filter((p) => { const k = new URL(p.url).pathname.split("/").slice(0, 2).join("/"); if (seen.has(k)) return false; seen.add(k); return true; })
    .map((p) => p.url);
  const rest = run.pages.filter((p) => p.status === 200 && !urls.includes(p.url)).map((p) => p.url);
  return (
    <>
      <h1>Verifikasi dengan JavaScript</h1>
      <p className="sub">Pemeriksaan utama membaca HTML awal, sama seperti langkah pertama Google. Halaman ini membuka sampel di browser sungguhan untuk membuktikan temuan tidak salah baca karena konten dibuat lewat JavaScript.</p>
      <RunNav id={id} active="/verify" />
      <p className="note" style={{ marginTop: 0 }}>Aman: hanya membuka halaman (GET), tidak mengisi form, dan memblokir gambar, analitik, serta iklan.</p>
      {run.status !== "done" ? <p className="note">Tunggu pemeriksaan selesai.</p> : <VerifyPanel id={id} urls={[...urls, ...rest]} initial={run.verify ?? []} />}
    </>
  );
}
