/**
 * Kelompokkan URL ke pola template, mis. /browse-courses/course/a/b → /browse-courses/course/*\/*.
 * Aturan: untuk tiap kedalaman path, cari awalan terpendek (min 1 segmen) yang dipakai ≥3 path berbeda
 * dengan kedalaman sama; sisa segmen diganti *. Path yang tidak punya "saudara" tetap berdiri sendiri.
 */
export function buildTemplateMap(urls: string[], minGroup = 3): Map<string, string> {
  const paths = [...new Set(urls.map((u) => { try { return new URL(u).pathname.replace(/\/$/, "") || "/"; } catch { return u; } }))];
  const segsOf = (p: string) => p.split("/").filter(Boolean);
  const count = new Map<string, number>();
  for (const p of paths) {
    const s = segsOf(p);
    for (let k = 1; k < s.length; k++) {
      const key = `${s.length}|${s.slice(0, k).join("/")}`;
      count.set(key, (count.get(key) ?? 0) + 1);
    }
  }
  const out = new Map<string, string>();
  for (const u of urls) {
    let path: string;
    try { path = new URL(u).pathname.replace(/\/$/, "") || "/"; } catch { out.set(u, u); continue; }
    const s = segsOf(path);
    let pattern = path;
    for (let k = 1; k < s.length; k++) {
      if ((count.get(`${s.length}|${s.slice(0, k).join("/")}`) ?? 0) >= minGroup) {
        pattern = "/" + [...s.slice(0, k), ...s.slice(k).map(() => "*")].join("/");
        break;
      }
    }
    out.set(u, pattern);
  }
  return out;
}

export type TemplateGroup = { template: string; count: number; samples: string[] };

/** Ringkas daftar URL temuan menjadi kelompok template, terbanyak dulu. */
export function groupByTemplate(findingUrls: string[], allUrls: string[]): TemplateGroup[] {
  const map = buildTemplateMap([...new Set([...allUrls, ...findingUrls])]);
  const g = new Map<string, TemplateGroup>();
  for (const u of findingUrls) {
    const t = map.get(u) ?? u;
    const x = g.get(t) ?? { template: t, count: 0, samples: [] };
    x.count++;
    if (x.samples.length < 3) x.samples.push(u);
    g.set(t, x);
  }
  return [...g.values()].sort((a, b) => b.count - a.count);
}
