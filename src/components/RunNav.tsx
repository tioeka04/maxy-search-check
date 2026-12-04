import Link from "next/link";

const TABS = [
  ["", "Ringkasan"], ["/plan", "Rencana perbaikan"], ["/pages", "Semua halaman"], ["/meta", "Editor judul & meta"], ["/fixkit", "Paket perbaikan"], ["/speed", "Kecepatan"], ["/verify", "Verifikasi JS"],
] as const;

export default function RunNav({ id, active }: { id: string; active: string }) {
  return (
    <nav className="tabs">
      {TABS.map(([p, label]) => <Link key={p} href={`/runs/${id}${p}`} className={active === p ? "on" : ""}>{label}</Link>)}
    </nav>
  );
}
