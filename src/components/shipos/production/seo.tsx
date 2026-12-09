"use client";

import { useState } from "react";
import { downloadRecording } from "../../../lib/shipos/canvas-recording.mjs";

function auditHtml(source: string) {
  if (!source.trim()) throw new Error("Paste HTML to inspect.");
  const doc = document.createElement("template");
  doc.innerHTML = source;
  const page = doc.content;
  const metadata = (name: string) => Array.from(page.querySelectorAll("meta")).find(meta =>
    (meta.getAttribute("name") || meta.getAttribute("property"))?.toLowerCase() === name)?.getAttribute("content")?.trim();
  const title = page.querySelector("title")?.textContent?.trim();
  const description = metadata("description");
  const canonical = page.querySelector('link[rel~="canonical" i]')?.getAttribute("href")?.trim();
  const h1 = page.querySelectorAll("h1").length;
  const images = Array.from(page.querySelectorAll("img"));
  const missingAlt = images.filter(image => !image.hasAttribute("alt")).length;
  const jsonLd = Array.from(page.querySelectorAll('script[type="application/ld+json" i]'));
  const badJson = jsonLd.filter(node => { try { JSON.parse(node.textContent ?? ""); return false; } catch { return true; } });
  const robots = metadata("robots");
  const social = ["og:title", "og:description", "og:image"].filter(name => !metadata(name));
  const absoluteCanonical = canonical ? /^https?:\/\/[^/\s]+/i.test(canonical) : false;
  return [
    ["Title", Boolean(title), title || "Add a descriptive page title."],
    ["Meta description", Boolean(description), description || "Describe this page in one or two sentences."],
    ["Canonical URL", absoluteCanonical, canonical || "Add an absolute canonical URL."],
    ["Primary heading", h1 === 1, `${h1} H1 elements found.`],
    ["Image alt attributes", missingAlt === 0, `${missingAlt} of ${images.length} images lack an alt attribute.`],
    ["Robots directive", !/\b(?:noindex|none)\b/i.test(robots || ""), robots || "No meta robots directive found."],
    ["Social previews", social.length === 0, social.length ? `Missing ${social.join(", ")}.` : "Title, description and image are present."],
    ["Structured data", Boolean(jsonLd.length) && badJson.length === 0, `${jsonLd.length} JSON-LD blocks, ${badJson.length} with syntax errors.`],
  ] as const;
}

export function SeoDesk() {
  const [source, setSource] = useState("");
  const [results, setResults] = useState<ReturnType<typeof auditHtml> | null>(null);
  const [error, setError] = useState("");
  return <div className="production-stack">
    <h3>SEO preflight</h3>
    <p>Inspect the HTML you plan to publish. This checks markup you supply for titles, canonicals, indexing directives, social metadata, and structured data.</p>
    <form className="production-stack" onSubmit={event => {
      event.preventDefault();
      setError("");
      try { setResults(auditHtml(source)); } catch (error) {
        setResults(null);
        setError(error instanceof Error ? error.message : "The HTML could not be inspected.");
      }
    }}>
      <label>Page HTML<textarea rows={8} maxLength={500000} value={source} onChange={event => {
        setSource(event.target.value);
        setResults(null);
      }} required /></label>
      <div className="production-actions"><button type="submit">Check HTML</button></div>
    </form>
    {error && <p role="alert">{error}</p>}
    {results && <>
      <p role="status">{results.filter(([, pass]) => pass).length} of {results.length} markup checks passed.</p>
      <ul className="production-checks">{results.map(([label, pass, detail]) =>
        <li key={label}><strong>{label}</strong><span>{pass ? "Pass" : "Review"} · {detail}</span></li>
      )}</ul>
      <div className="production-actions"><button type="button" onClick={() =>
        downloadRecording(new Blob([JSON.stringify(results.map(([check, pass, evidence]) => ({ check, pass, evidence })), null, 2)],
          { type: "application/json" }), "seo-preflight.json")}>Download SEO report</button></div>
    </>}
  </div>;
}
