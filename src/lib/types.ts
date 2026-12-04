export type Severity = "P0" | "P1" | "P2";

export type Finding = {
  ruleId: string;
  severity: Severity;
  message: string;
  evidence: string; // maks 300 karakter
  url?: string;
};

export type Page = {
  url: string;
  requestedUrl: string;
  /** Diisi bila URL ini hanya redirect ke halaman lain yang sudah diperiksa. */
  redirectTo?: string;
  status: number; // 0 = gagal (timeout/jaringan)
  redirectChain: string[];
  inSitemap: boolean;
  depth: number; // -1 = hanya dari sitemap
  title: string | null;
  metaDescription: string | null;
  canonical: string | null;
  robotsMeta: string | null;
  lang: string | null;
  h1: string[];
  h2Count: number;
  wordCount: number;
  imagesWithoutAlt: number;
  internalLinks: string[];
  jsonLdTypes: string[];
  ogTitle: string | null;
  ogImage: string | null;
  /** Field di bawah ini ada sejak versi 3; hasil lama tidak memilikinya. */
  contentLang?: string | null;
  hreflang?: string[];
  headSnippet?: string;
  fetchedAt?: string;
  findings: Finding[];
  linkedFrom?: string[];
  error?: string;
};

export type SpeedResult = {
  url: string;
  strategy: "mobile" | "desktop";
  performance: number | null;
  seo: number | null;
  accessibility: number | null;
  lcpMs: number | null;
  cls: number | null;
  tbtMs: number | null;
  topSuggestions: { title: string; savings?: string }[];
  error?: string;
  fetchedAt: string;
};

export type Proposal = { title: string; description: string };

export type SitemapInfo = {
  url: string;
  found: boolean;
  urls: string[];
  lastmods: string[];
  hosts: string[];
};

export type Run = {
  id: string;
  domain: string;
  startedAt: string;
  finishedAt?: string;
  status: "running" | "done" | "failed";
  pagesCrawled: number;
  pagesPlanned?: number;
  maxPages: number;
  score: number;
  counts: { P0: number; P1: number; P2: number };
  siteChecks: Finding[];
  pages: Page[];
  sitemap?: SitemapInfo;
  speed?: SpeedResult[];
  proposals?: Record<string, Proposal>;
  hostChecks?: { url: string; status: number; location?: string }[];
  robotsFound?: boolean;
  /** Jumlah varian ?query yang sengaja tidak diperiksa (hemat jatah halaman). */
  queryVariantsSkipped?: number;
  /** Jumlah halaman yang dinilai aturan per halaman (status 200, bukan varian ?query dari halaman yang sudah ada). */
  evaluatedPages?: number;
  /** Skor pelengkap: dihitung per jenis masalah, bukan per halaman. */
  ruleScore?: number;
  /** Hasil verifikasi dengan JavaScript (browser sungguhan) untuk halaman sampel. */
  verify?: VerifyResult[];
  error?: string;
};

export type VerifyResult = {
  url: string;
  fetchedAt: string;
  raw: { title: string | null; h1: string[]; lang: string | null; canonical: string | null; wordCount: number };
  rendered: { title: string | null; h1: string[]; lang: string | null; canonical: string | null; wordCount: number } | null;
  error?: string;
};
