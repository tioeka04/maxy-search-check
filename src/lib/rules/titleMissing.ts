import { cut, type PageRule } from "./types";

const rule: PageRule = {
  id: "TITLE_MISSING",
  severity: "P0",
  scope: "page",
  title: "Judul halaman tidak ada",
  check(p, ctx) {
    void ctx;
    if (p.title) return null;
    return { message: "Halaman tidak punya judul untuk Google", evidence: "<title> kosong atau tidak ada di HTML mentah. Jika judul diisi lewat JavaScript, cek juga di Search Console." };
  },
};
export default rule;
