import { cut, type SiteRule } from "./types";

const rule: SiteRule = {
  id: "HOST_DUPLICATE",
  severity: "P1",
  scope: "site",
  title: "www dan non-www sama-sama terbuka",
  check(ctx) {
    const hc = ctx.run.hostChecks ?? [];
    if (hc.length < 2 || !hc.every((h) => h.status === 200)) return [];
    return [{ url: hc[0].url, message: "Versi www dan tanpa www sama-sama terbuka tanpa redirect, sehingga Google bisa melihat dua situs kembar", evidence: cut(hc.map((h) => `${h.url} → ${h.status}`).join(" | ")) }];
  },
};
export default rule;
