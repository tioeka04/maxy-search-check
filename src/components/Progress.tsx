"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type P = { status: string; pagesCrawled: number; pagesPlanned: number; maxPages: number; last?: string | null; error?: string | null };

/** Polling progres tiap 2 detik; muat ulang halaman saat selesai. */
export default function Progress({ id, initial }: { id: string; initial: P }) {
  const router = useRouter();
  const [p, setP] = useState<P>(initial);
  useEffect(() => {
    const t = setInterval(async () => {
      try {
        const res = await fetch(`/api/runs/${id}`, { cache: "no-store" });
        const d = await res.json();
        if (d.progress) { setP(d.progress); if (d.progress.status !== "running") { clearInterval(t); router.refresh(); } }
      } catch { /* coba lagi di putaran berikut */ }
    }, 2000);
    return () => clearInterval(t);
  }, [id, router]);
  const total = Math.max(1, Math.min(p.pagesPlanned || p.maxPages, p.maxPages));
  const pct = Math.min(100, Math.round((p.pagesCrawled / total) * 100));
  return (
    <div className="card grid" style={{ gap: 10 }}>
      <b>Sedang memeriksa… {p.pagesCrawled} dari ±{total} halaman</b>
      <div className="bar"><i style={{ width: `${pct}%` }} /></div>
      {p.last && <span className="ev">Terakhir: {p.last}</span>}
      <span className="sub" style={{ margin: 0 }}>Halaman ini memperbarui diri tiap 2 detik.</span>
    </div>
  );
}
