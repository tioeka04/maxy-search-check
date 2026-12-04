import { cut, type PageRule } from "./types";

const rule: PageRule = {
  id: "THIN_CONTENT",
  severity: "P2",
  scope: "page",
  title: "Isi halaman terlalu sedikit",
  check(p, ctx) {
    void ctx;
    if (p.wordCount >= 200) return null;
    return { message: `Isi halaman hanya sekitar ${p.wordCount} kata`, evidence: `${p.wordCount} kata di HTML awal (teks yang dimuat lewat JavaScript tidak terhitung)` };
  },
};
export default rule;
