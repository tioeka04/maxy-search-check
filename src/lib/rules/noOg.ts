import { cut, type PageRule } from "./types";

const rule: PageRule = {
  id: "NO_OG",
  severity: "P2",
  scope: "page",
  title: "Tag Open Graph tidak lengkap",
  check(p, ctx) {
    void ctx;
    if (p.ogTitle && p.ogImage) return null;
    const miss = [!p.ogTitle && "og:title", !p.ogImage && "og:image"].filter(Boolean).join(", ");
    return { message: "Tampilan saat dibagikan ke media sosial/WhatsApp belum lengkap", evidence: `Tidak ada: ${miss}` };
  },
};
export default rule;
