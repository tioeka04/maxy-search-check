import { cut, type PageRule } from "./types";

const rule: PageRule = {
  id: "TITLE_DUPLICATE",
  severity: "P1",
  scope: "page",
  title: "Judul sama dengan halaman lain",
  check(p, ctx) {
    void ctx;
    if (!p.title) return null;
    const n = (ctx.titleCount.get(p.title) ?? 1) - 1;
    if (n < 1) return null;
    return { message: `Judul sama dengan ${n} halaman lain`, evidence: cut(p.title) };
  },
};
export default rule;
