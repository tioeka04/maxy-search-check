import { cut, type SiteRule } from "./types";
import { LOGIN_LIKE, siteKey } from "../urls";

const rule: SiteRule = {
  id: "SITEMAP_JUNK",
  severity: "P1",
  scope: "site",
  title: "Sitemap memuat URL yang tidak layak",
  check(ctx) {
    const status = new Map(ctx.run.pages.map((p) => [p.requestedUrl, p.status]));
    const out: Omit<import("../types").Finding, "ruleId" | "severity">[] = [];
    for (const raw of ctx.run.sitemap?.urls ?? []) {
      let reason = "";
      try {
        const u = new URL(raw);
        if (u.search) reason = "memuat query string";
        else if (/\s|%20/.test(raw)) reason = "memuat spasi";
        else if (LOGIN_LIKE.test(u.pathname)) reason = "halaman login/akun";
        else { const s = status.get(siteKey(raw, ctx.run.domain) ?? raw); if (s !== undefined && s !== 200) reason = `status ${s}`; }
      } catch { reason = "URL tidak valid"; }
      if (reason) out.push({ url: raw, message: `Sitemap memuat URL yang tidak layak (${reason})`, evidence: cut(raw) });
    }
    return out;
  },
};
export default rule;
