import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = { title: "MAXY Search Check", description: "Audit SEO teknis maxy.academy dan generator paket perbaikan", robots: { index: false } };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>
        <header className="top">
          <div className="in">
            <Link href="/" className="logo"><span>MSC</span> MAXY Search Check</Link>
            <Link href="/">Pemeriksaan</Link>
            <Link href="/compare">Bandingkan hasil</Link>
            <Link href="/competitor">Bandingkan kompetitor</Link>
          </div>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
