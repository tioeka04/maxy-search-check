/** Link keluar hanya untuk http/https (cegah javascript: dari data hasil crawl). */
export default function ExtLink({ href, children }: { href: string; children?: React.ReactNode }) {
  let safe = false;
  try { safe = ["http:", "https:"].includes(new URL(href).protocol); } catch { safe = false; }
  if (!safe) return <span className="url">{children ?? href}</span>;
  return <a href={href} target="_blank" rel="noopener noreferrer nofollow" className="url">{children ?? href}</a>;
}
