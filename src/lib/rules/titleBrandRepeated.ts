import { cut, type PageRule } from "./types";

const rule: PageRule = {
  id: "TITLE_BRAND_REPEATED",
  severity: "P2",
  scope: "page",
  title: "Nama brand ditulis dua kali di judul",
  check(p) {
    if (!p.title) return null;
    const parts = p.title.split(/\s[|\-–—]\s/).map((x) => x.trim().toLowerCase()).filter(Boolean);
    const dup = parts.find((x, i) => parts.indexOf(x) !== i);
    if (!dup) return null;
    return { message: `Bagian "${dup}" muncul dua kali di judul. Biasanya template menambahkan nama brand padahal judulnya sudah memuat brand.`, evidence: cut(p.title) };
  },
};
export default rule;
