"use client";
import { useState } from "react";

const lines = (s: string) => s.split("\n").map((l) => l.trim()).filter(Boolean);

export default function FixkitForm({ id, domain }: { id: string; domain: string }) {
  const bare = new URL(domain).hostname.replace(/^www\./, "");
  const [host, setHost] = useState<"www" | "non-www">(new URL(domain).hostname.startsWith("www.") ? "www" : "non-www");
  const [orgName, setOrgName] = useState("Maxy Academy");
  const [orgUrl, setOrgUrl] = useState(`https://www.${bare}`);
  const [logo, setLogo] = useState("");
  const [sameAs, setSameAs] = useState("");
  const [courses, setCourses] = useState("");
  const [faqUrl, setFaqUrl] = useState("");
  const [faqs, setFaqs] = useState("");
  const [redirects, setRedirects] = useState("");
  const [files, setFiles] = useState<Record<string, string> | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState("");

  function input() {
    return {
      host,
      organization: { name: orgName, url: orgUrl, logo, sameAs: lines(sameAs) },
      courses: lines(courses).map((l) => { const [name = "", description = "", url = ""] = l.split("|").map((x) => x.trim()); return { name, description, url }; }),
      faqPageUrl: faqUrl,
      faqs: lines(faqs).map((l) => { const [q = "", ...a] = l.split("|"); return { q: q.trim(), a: a.join("|").trim() }; }),
      redirects: lines(redirects).map((l) => { const [from = "", to = ""] = l.split(/\s*(?:->|→|\s)\s*/).filter(Boolean); return { from, to }; }),
    };
  }

  async function call(mode: "preview" | "zip") {
    setBusy(true); setErrors([]);
    try {
      const res = await fetch(`/api/runs/${id}/fixkit`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ mode, input: input() }) });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setErrors(d.errors ?? d.issues ?? [d.message ?? "Gagal membuat paket"]); setFiles(null); return;
      }
      if (mode === "preview") { const d = await res.json(); setFiles(d.files); setWarnings(d.warnings ?? []); return; }
      const blob = await res.blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = `paket-perbaikan-${id}.zip`; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    } finally { setBusy(false); }
  }

  async function copy(name: string, text: string) {
    try { await navigator.clipboard.writeText(text); setCopied(name); setTimeout(() => setCopied(""), 1500); } catch { setCopied("gagal"); }
  }

  const schemaBlocks = files?.["schema-jsonld.html"]?.split(/\n\n(?=<!--)/) ?? [];

  return (
    <div className="grid" style={{ gap: 18 }}>
      <div className="grid g2">
        <div className="card grid" style={{ gap: 12 }}>
          <h3>1. Host utama</h3>
          <div className="row">
            <label><input type="radio" checked={host === "www"} onChange={() => setHost("www")} /> https://www.{bare}</label>
            <label><input type="radio" checked={host === "non-www"} onChange={() => setHost("non-www")} /> https://{bare}</label>
          </div>
          <span className="sub" style={{ margin: 0, fontSize: 13 }}>Dipakai untuk sitemap, canonical, dan redirect 301 dari host satunya.</span>
          <h3>2. Organisasi (JSON-LD Organization)</h3>
          <label className="f">Nama<input type="text" value={orgName} onChange={(e) => setOrgName(e.target.value)} maxLength={120} /></label>
          <label className="f">URL<input type="url" value={orgUrl} onChange={(e) => setOrgUrl(e.target.value)} /></label>
          <label className="f">URL logo (opsional)<input type="url" value={logo} onChange={(e) => setLogo(e.target.value)} placeholder="https://…/logo.png" /></label>
          <label className="f">Akun media sosial (satu URL per baris)<textarea rows={3} value={sameAs} onChange={(e) => setSameAs(e.target.value)} placeholder="https://www.instagram.com/…" /></label>
        </div>
        <div className="card grid" style={{ gap: 12 }}>
          <h3>3. Kelas (JSON-LD Course)</h3>
          <label className="f">Satu kelas per baris: <code>nama | deskripsi | URL halaman</code><textarea rows={4} value={courses} onChange={(e) => setCourses(e.target.value)} placeholder="Pelatihan AI untuk Perusahaan | Pelatihan AI terapan untuk tim kantor | https://www.maxy.academy/enterprise" /></label>
          <h3>4. FAQ (JSON-LD FAQPage)</h3>
          <label className="f">Halaman FAQ<input type="url" value={faqUrl} onChange={(e) => setFaqUrl(e.target.value)} placeholder={`https://www.${bare}/enterprise`} /></label>
          <label className="f">Satu per baris: <code>pertanyaan | jawaban</code><textarea rows={4} value={faqs} onChange={(e) => setFaqs(e.target.value)} /></label>
          <h3>5. Redirect URL lama → baru (opsional)</h3>
          <label className="f">Satu per baris: <code>/lama -&gt; /baru</code><textarea rows={3} value={redirects} onChange={(e) => setRedirects(e.target.value)} placeholder="/program-lama -> /enterprise" /></label>
          <span className="sub" style={{ margin: 0, fontSize: 13 }}>BreadcrumbList dibuat otomatis dari struktur URL.</span>
        </div>
      </div>
      <div className="row">
        <button className="btn ghost" onClick={() => call("preview")} disabled={busy}>Pratinjau & validasi</button>
        <button className="btn" onClick={() => call("zip")} disabled={busy}>{busy ? "Memproses…" : "Unduh ZIP (6 file)"}</button>
      </div>
      {errors.length > 0 && <div className="err" role="alert"><b>ZIP tidak dibuat. Perbaiki dulu:</b><ul>{errors.map((e, i) => <li key={i}>{e}</li>)}</ul></div>}
      {files && <div className="okbox">Semua file lolos validasi (XML dan JSON valid).</div>}
      {warnings.length > 0 && <div className="note"><ul style={{ margin: 0 }}>{warnings.map((w, i) => <li key={i}>{w}</li>)}</ul></div>}
      {files && (
        <div className="grid" style={{ gap: 14 }}>
          <h2 style={{ margin: 0 }}>JSON-LD siap tempel</h2>
          {schemaBlocks.map((b, i) => {
            const place = /<!-- Pasang di: (.*?) -->/.exec(b)?.[1] ?? "";
            const code = b.replace(/<!--.*?-->\n/, "").trim();
            return (
              <div key={i} className="card">
                <div className="row" style={{ justifyContent: "space-between" }}><b className="url">Pasang di: {place}</b>
                  <button className="btn sm ghost" onClick={() => copy(`s${i}`, code)}>{copied === `s${i}` ? "Tersalin ✓" : "Salin"}</button></div>
                <pre className="file">{code}</pre>
              </div>);
          })}
          <h2 style={{ margin: 0 }}>Isi file lain</h2>
          {Object.entries(files).filter(([n]) => n !== "schema-jsonld.html").map(([name, text]) => (
            <details key={name} className="card"><summary><b>{name}</b> <span className="sub">({text.length.toLocaleString("id-ID")} karakter)</span></summary>
              <div className="row" style={{ margin: "8px 0" }}><button className="btn sm ghost" onClick={() => copy(name, text)}>{copied === name ? "Tersalin ✓" : "Salin"}</button></div>
              <pre className="file">{text.slice(0, 20000)}{text.length > 20000 ? "\n…(terpotong di pratinjau, lengkap di ZIP)" : ""}</pre>
            </details>
          ))}
        </div>
      )}
    </div>
  );
}
