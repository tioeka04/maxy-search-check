import { cut, type PageRule } from "./types";

const rule: PageRule = {
  id: "CANONICAL_MISSING",
  severity: "P1",
  scope: "page",
  title: "Canonical tidak ada",
  check(p, ctx) {
    void ctx;
    if (p.canonical) return null;
    return { message: "Tidak ada penanda alamat asli (canonical), berisiko dianggap halaman kembar", evidence: "<link rel=\"canonical\"> tidak ditemukan" };
  },
};
export default rule;
