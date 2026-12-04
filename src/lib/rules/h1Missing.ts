import { cut, type PageRule } from "./types";

const rule: PageRule = {
  id: "H1_MISSING",
  severity: "P1",
  scope: "page",
  title: "Heading utama (H1) tidak ada",
  check(p, ctx) {
    void ctx;
    if (p.h1.length) return null;
    return { message: "Halaman tidak punya heading utama (H1)", evidence: "Tidak ada tag <h1> di HTML awal. Jika H1 dibuat lewat JavaScript, cek manual di browser." };
  },
};
export default rule;
