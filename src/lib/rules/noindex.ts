import { cut, type PageRule } from "./types";

const rule: PageRule = {
  id: "NOINDEX",
  severity: "P0",
  scope: "page",
  title: "Halaman dilarang diindeks",
  check(p, ctx) {
    void ctx;
    if (!p.robotsMeta || !/noindex/i.test(p.robotsMeta)) return null;
    return { message: "Halaman meminta Google untuk tidak mengindeksnya (noindex)", evidence: cut(`<meta name="robots" content="${p.robotsMeta}">`) };
  },
};
export default rule;
