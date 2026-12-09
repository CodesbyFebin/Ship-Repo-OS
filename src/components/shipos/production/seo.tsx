"use client";

import { useState } from "react";
import { downloadRecording } from "../../../lib/shipos/canvas-recording.mjs";

import { auditHtml } from "../../../lib/shipos/production/seo.mjs";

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
