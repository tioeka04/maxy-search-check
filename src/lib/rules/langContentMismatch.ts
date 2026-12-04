import { cut, type PageRule } from "./types";

const NAME: Record<string, string> = { id: "Indonesia", en: "Inggris" };

const rule: PageRule = {
  id: "LANG_CONTENT_MISMATCH",
  severity: "P0",
  scope: "page",
  title: "Isi halaman dan penanda bahasa tidak cocok",
  includeVariants: true,
  check(p) {
    if (!p.contentLang) return null;
    const attr = (p.lang ?? "").toLowerCase().split("-")[0];
    if (attr === p.contentLang) return null;
    return {
      message: `Isi halaman berbahasa ${NAME[p.contentLang] ?? p.contentLang}, tapi ditandai ${attr ? `lang="${attr}"` : "tanpa lang"}. Google bisa salah menampilkan halaman ini ke pengguna bahasa lain.`,
      evidence: cut(`<html lang="${p.lang ?? ""}"> | judul: ${p.title ?? "-"} | H1: ${p.h1[0] ?? "-"}`),
    };
  },
};
export default rule;
