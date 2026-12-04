import { cut, type PageRule } from "./types";

const rule: PageRule = {
  id: "LANG_NOT_ID",
  severity: "P0",
  scope: "page",
  title: "Bahasa halaman bukan Indonesia",
  check(p, ctx) {
    void ctx;
    const lang = (p.lang ?? "").toLowerCase();
    // Isi Indonesia tapi ditandai lain: sudah dilaporkan LANG_CONTENT_MISMATCH, jangan dihitung dua kali.
    if (p.contentLang === ctx.targetLang && !lang.startsWith(ctx.targetLang)) return null;
    if (lang === ctx.targetLang || lang.startsWith(ctx.targetLang + "-")) return null;
    return { message: lang ? `Halaman ditandai bahasa ${lang === "en" ? "Inggris" : lang} (lang=${lang})` : "Halaman tidak menandai bahasanya (atribut lang kosong)", evidence: `<html lang="${p.lang ?? ""}">` };
  },
};
export default rule;
