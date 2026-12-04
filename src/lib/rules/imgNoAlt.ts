import { cut, type PageRule } from "./types";

const rule: PageRule = {
  id: "IMG_NO_ALT",
  severity: "P2",
  scope: "page",
  title: "Gambar tanpa teks alt",
  check(p, ctx) {
    void ctx;
    if (p.imagesWithoutAlt === 0) return null;
    return { message: `${p.imagesWithoutAlt} gambar tanpa teks alt`, evidence: `${p.imagesWithoutAlt} <img> tanpa atribut alt` };
  },
};
export default rule;
