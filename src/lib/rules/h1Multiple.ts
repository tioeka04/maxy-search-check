import { cut, type PageRule } from "./types";

const rule: PageRule = {
  id: "H1_MULTIPLE",
  severity: "P2",
  scope: "page",
  title: "H1 lebih dari satu",
  check(p, ctx) {
    void ctx;
    if (p.h1.length <= 1) return null;
    return { message: `Ada ${p.h1.length} heading utama (H1), sebaiknya satu`, evidence: cut(p.h1.join(" | ")) };
  },
};
export default rule;
