import { cut, type PageRule } from "./types";

const rule: PageRule = {
  id: "META_DESC_MISSING",
  severity: "P1",
  scope: "page",
  title: "Deskripsi (meta description) tidak ada",
  check(p, ctx) {
    void ctx;
    if (p.metaDescription) return null;
    return { message: "Halaman tidak punya deskripsi untuk hasil pencarian", evidence: "<meta name=\"description\"> kosong atau tidak ada" };
  },
};
export default rule;
