import { cut, type PageRule } from "./types";

const rule: PageRule = {
  id: "META_DESC_LENGTH",
  severity: "P2",
  scope: "page",
  title: "Panjang deskripsi tidak ideal",
  check(p, ctx) {
    void ctx;
    if (!p.metaDescription) return null;
    const n = p.metaDescription.length;
    if (n >= 70 && n <= 160) return null;
    return { message: n > 160 ? `Deskripsi ${n} karakter, akan terpotong` : `Deskripsi hanya ${n} karakter, terlalu pendek`, evidence: cut(p.metaDescription) };
  },
};
export default rule;
