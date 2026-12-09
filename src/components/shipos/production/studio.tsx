"use client";

import { useState, type CSSProperties } from "react";
import JSZip from "jszip";
import { downloadRecording } from "../../../lib/shipos/canvas-recording.mjs";
import { dimensions, makeFilmFiles, makePublishingFiles, paletteColors, readDemoMarkdown, readTimeline, sampleScenes } from "../../../lib/shipos/production/plan.mjs";
import { MediaDesk } from "./media";
import { SeoDesk } from "./seo";

const desks = ["Storyboard", "Capture & edit", "Visual design", "SEO preflight", "Release drafts"] as const;

async function downloadFiles(name: string, files: Record<string, string>) {
  const zip = new JSZip();
  for (const [path, content] of Object.entries(files)) zip.file(path, content);
  downloadRecording(await zip.generateAsync({ type: "blob" }), name);
}

export function ProductionStudio() {
  const [desk, setDesk] = useState<(typeof desks)[number]>("Storyboard");
  const [title, setTitle] = useState("Product demo");
  const [timeline, setTimeline] = useState(sampleScenes);
  const [format, setFormat] = useState("landscape");
  const [accent, setAccent] = useState("#72f2bd");
  const [background, setBackground] = useState("#11182e");
  const [body, setBody] = useState("");
  const [source, setSource] = useState("");
  const [schedule, setSchedule] = useState("");
  const [overrides, setOverrides] = useState({ x: "", linkedin: "", bluesky: "" });
  const [reviewed, setReviewed] = useState({ facts: false, rights: false, media: false });
  const [sceneIndex, setSceneIndex] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  let storyboard: ReturnType<typeof readTimeline> | null = null;
  try { storyboard = readTimeline(timeline); } catch { /* Explain invalid rows on export. */ }
  const scene = storyboard?.scenes[sceneIndex] ?? storyboard?.scenes[0];
  const [width, height] = dimensions(format);
  const previewStyle = { "--production-accent": accent, "--production-background": background } as CSSProperties;

  function clearReview() {
    setReviewed({ facts: false, rights: false, media: false });
  }

  async function save(name: string, getFiles: () => Record<string, string>) {
    if (busy) return;
    setBusy(true);
    setMessage("");
    setError("");
    try {
      await downloadFiles(name, getFiles());
      setMessage("Download ready.");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Export failed.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="production-studio">
    <header className="production-stack">
      <h2>Production Studio</h2>
      <p>Turn a launch plan into scenes, screen recordings, visual assets, and release drafts.</p>
      <div className="production-fields">
        <label>Production title<input value={title} maxLength={100} onChange={event => { setTitle(event.target.value); clearReview(); }} /></label>
        <label>Frame format<select aria-label="Frame format" value={format} onChange={event => { setFormat(event.target.value); clearReview(); }}>
          <option value="landscape">Landscape · 16:9</option><option value="portrait">Portrait · 9:16</option><option value="square">Square · 1:1</option>
        </select></label>
      </div>
    </header>
    <nav className="production-actions production-nav" aria-label="Production Studio workflow">
      {desks.map(item => <button key={item} type="button" aria-pressed={item === desk} onClick={() => { setDesk(item); setError(""); setMessage(""); }}>{item}</button>)}
    </nav>

    {desk === "Storyboard" && <section className="production-stack">
      <h3>Edit scenes</h3>
      <label>Import a ShipOS demo plan<input type="file" accept=".md,text/markdown,text/plain" onChange={async event => {
        const input = event.currentTarget;
        const file = input.files?.[0];
        if (!file) return;
        setMessage("");
        setError("");
        try {
          if (file.size > 100000) throw new Error("Choose a Markdown file under 100 KB.");
          setTimeline(readDemoMarkdown(await file.text()));
          setSceneIndex(0);
          clearReview();
          setMessage("Demo scenes imported.");
        } catch (error) {
          setError(error instanceof Error ? error.message : "Could not import the demo plan.");
        } finally { input.value = ""; }
      }} /></label>
      <label>Scenes, one per line<textarea rows={7} maxLength={10000} value={timeline} onChange={event => {
        setTimeline(event.target.value);
        setSceneIndex(0);
        clearReview();
      }} /><small>Format each row as seconds | scene title | caption or capture direction</small></label>
      {scene && storyboard && <>
        <div className="production-preview" style={previewStyle}>
          <span>{title}</span><strong>{scene.title}</strong><p>{scene.caption}</p>
        </div>
        <div className="production-actions">
          {storyboard.scenes.map((item, index) => <button type="button" key={index} aria-pressed={sceneIndex === index} onClick={() => setSceneIndex(index)}>{item.start}s</button>)}
        </div>
        <p>{storyboard.scenes.length} scenes · {storyboard.duration} seconds · {width} × {height}</p>
      </>}
      <div className="production-actions"><button type="button" disabled={busy} onClick={() =>
        save("shipos-film.zip", () => makeFilmFiles({ title, timeline, format, accent, background }))}>Export film kit</button></div>
    </section>}

    <div hidden={desk !== "Capture & edit"}><MediaDesk accent={accent} background={background} format={format} onMediaChange={clearReview} /></div>

    {desk === "Visual design" && <section className="production-stack">
      <h3>Style the frame</h3>
      <div className="production-fields">
        <label>Accent<input type="color" value={accent} onChange={event => { setAccent(event.target.value); clearReview(); }} /></label>
        <label>Background<input type="color" value={background} onChange={event => { setBackground(event.target.value); clearReview(); }} /></label>
      </div>
      <div className="production-preview" style={previewStyle}>
        <span>Title card</span><strong>{title}</strong><p>{width} × {height}</p>
      </div>
      <div className="production-actions"><button type="button" disabled={busy} onClick={() => save("shipos-design.zip", () => {
        const colors = paletteColors(accent, background);
        const text = title.replace(/[&<>]/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[char] || char);
        return {
          "theme.css": `:root { --film-accent: ${colors.accent}; --film-background: ${colors.background}; --film-text: #ffffff; }\n`,
          "title-card.svg": `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" fill="${background}"/><path d="M0 ${height - 12}h${width}" stroke="${accent}" stroke-width="24"/><text x="50%" y="50%" text-anchor="middle" dominant-baseline="central" font-family="sans-serif" font-size="${Math.max(12, Math.min(68, Math.floor(width * 1.25 / Math.max(1, Array.from(title).length))))}" fill="#fff">${text}</text></svg>`,
          "design-settings.json": JSON.stringify({ title, width, height, ...colors }, null, 2),
        };
      })}>Export design assets</button></div>
    </section>}

    {desk === "SEO preflight" && <SeoDesk />}

    {desk === "Release drafts" && <section className="production-stack">
      <h3>Prepare a release</h3>
      <div className="production-fields">
        <label>Source URL<input type="url" value={source} onChange={event => { setSource(event.target.value); clearReview(); }} /></label>
        <label>Review time (local)<input type="datetime-local" value={schedule} onChange={event => setSchedule(event.target.value)} /></label>
      </div>
      <label>Post copy<textarea rows={5} value={body} maxLength={5000} onChange={event => { setBody(event.target.value); clearReview(); }} /></label>
      <details>
        <summary>Edit copy per platform</summary>
        {(["x", "linkedin", "bluesky"] as const).map((channel, index) =>
          <label key={channel}>{["X", "LinkedIn", "Bluesky"][index]}<textarea maxLength={3000} rows={3} value={overrides[channel]}
            placeholder="Uses the main post copy if left blank" onChange={event => setOverrides(current => ({ ...current, [channel]: event.target.value }))} /></label>)}
      </details>
      <fieldset className="production-checks">
        <legend>YouTube export review</legend>
        {(["facts", "rights", "media"] as const).map((key, index) =>
          <label key={key}><input type="checkbox" checked={reviewed[key]} onChange={event => {
            const checked = event.target.checked;
            setReviewed(current => ({ ...current, [key]: checked }));
          }} />{["Facts and source links checked", "Media rights confirmed", "Final video reviewed"][index]}</label>)}
      </fieldset>
      <p>YouTube metadata and agent request exports require a source URL and the three review checks. Social drafts and calendar reminders can be exported before review.</p>
      <div className="production-actions"><button type="button" disabled={busy} onClick={() => save("shipos-release.zip", () =>
        makePublishingFiles({ title, body, source, schedule, overrides, timeline, reviewed }))}>Export release drafts</button></div>
    </section>}

    {error && <p role="alert">{error}</p>}
    {message && <p role="status">{message}</p>}
  </div>;
}
