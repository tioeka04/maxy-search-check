import { cut, type SiteRule } from "./types";

const rule: SiteRule = {
  id: "REDIRECT_CHAIN",
  severity: "P2",
  scope: "site",
  title: "Rantai redirect",
  check(ctx) {
    return ctx.run.pages.filter((p) => p.redirectChain.length > 1).map((p) => ({
      url: p.requestedUrl,
      message: `Melewati ${p.redirectChain.length} kali redirect sebelum sampai`,
      evidence: cut([...p.redirectChain, p.redirectTo ?? p.url].join(" → ")),
    }));
  },
};
export default rule;
