import Link from "next/link";
import StartForm from "@/components/StartForm";
import { listRuns } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function Home() {
  const runs = await listRuns();
  return (
    <>
      <h1>Periksa SEO teknis website</h1>
      <p className="sub">Alat internal Squad A: memeriksa maxy.academy dari luar lalu membuat paket perbaikan yang tinggal dipasang tim web MAXY.</p>
      <StartForm />
      <h2>Hasil pemeriksaan sebelumnya</h2>
      {runs.length === 0 ? <p className="sub">Belum ada hasil.</p> : (
        <div className="tbl">
          <table>
            <thead><tr><th>Waktu</th><th>Domain</th><th>Status</th><th>Halaman</th><th>Skor</th><th>P0</th><th>P1</th><th>P2</th><th></th></tr></thead>
            <tbody>
              {runs.map((r) => (
                <tr key={r.id}>
                  <td>{r.id.replace("T", " ")}</td><td>{r.domain}</td>
                  <td>{r.status === "done" ? "Selesai" : r.status === "running" ? "Berjalan" : "Gagal"}</td>
                  <td>{r.pagesCrawled}</td><td><b>{r.score}</b></td><td>{r.counts.P0}</td><td>{r.counts.P1}</td><td>{r.counts.P2}</td>
                  <td><Link href={`/runs/${r.id}`}>Buka</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {runs.filter((r) => r.status === "done").length >= 2 && <p style={{ marginTop: 12 }}><Link href="/compare">Bandingkan dua hasil →</Link></p>}
    </>
  );
}
