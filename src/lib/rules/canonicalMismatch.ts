import { cut, type PageRule } from "./types";

const rule: PageRule = {
  id: "CANONICAL_MISMATCH",
  severity: "P2",
  scope: "page",
  title: "Canonical menunjuk ke alamat lain",
  check(p, ctx) {
    void ctx;
    if (!p.canonical) return null;
    try {
      const a = new URL(p.canonical), b = new URL(p.url);
      const same = a.hostname === b.hostname && a.pathname.replace(/\/$/, "") === b.pathname.replace(/\/$/, "");
      if (same) return null;
      return { message: a.hostname !== b.hostname ? "Canonical menunjuk ke host lain" : "Canonical menunjuk ke halaman lain", evidence: cut(`canonical: ${p.canonical} | halaman: ${p.url}`) };
    } catch { return { message: "Canonical tidak valid", evidence: cut(p.canonical) }; }
  },
};
export default rule;
