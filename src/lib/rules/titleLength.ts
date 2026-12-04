import { cut, type PageRule } from "./types";

const rule: PageRule = {
  id: "TITLE_LENGTH",
  severity: "P2",
  scope: "page",
  title: "Panjang judul tidak ideal",
  check(p, ctx) {
    void ctx;
    if (!p.title) return null;
    const n = p.title.length;
    if (n >= 30 && n <= 60) return null;
    return { message: n > 60 ? `Judul ${n} karakter, akan terpotong di Google` : `Judul hanya ${n} karakter, kurang menjelaskan isi halaman`, evidence: cut(p.title) };
  },
};
export default rule;
