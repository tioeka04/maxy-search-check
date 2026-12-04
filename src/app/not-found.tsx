import Link from "next/link";
export default function NotFound() {
  return <><h1>Tidak ditemukan</h1><p className="sub">Hasil atau halaman yang dicari tidak ada.</p><Link href="/">Kembali</Link></>;
}
