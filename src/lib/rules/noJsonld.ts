import { cut, type PageRule } from "./types";

const rule: PageRule = {
  id: "NO_JSONLD",
  severity: "P1",
  scope: "page",
  title: "Tidak ada structured data (JSON-LD)",
  check(p, ctx) {
    void ctx;
    if (p.jsonLdTypes.filter((t) => t !== "INVALID_JSON").length) return null;
    return { message: p.jsonLdTypes.includes("INVALID_JSON") ? "Structured data (JSON-LD) rusak, tidak bisa dibaca" : "Tidak ada structured data (JSON-LD) untuk membantu Google memahami isi halaman", evidence: p.jsonLdTypes.length ? "JSON-LD tidak valid" : "Tidak ada <script type=\"application/ld+json\">" };
  },
};
export default rule;
