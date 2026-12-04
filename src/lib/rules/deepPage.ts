import { cut, type PageRule } from "./types";

const rule: PageRule = {
  id: "DEEP_PAGE",
  severity: "P2",
  scope: "page",
  title: "Halaman terlalu dalam",
  check(p, ctx) {
    void ctx;
    if (p.depth <= 3) return null;
    return { message: `Butuh ${p.depth} klik dari homepage`, evidence: `depth = ${p.depth}` };
  },
};
export default rule;
