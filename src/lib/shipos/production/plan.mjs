const escape = value => String(value).replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[char]);
const oneLine = value => value.replace(/\s+/g, " ").trim();
const list = items => items.map(item => "- " + item).join("\n");

export const sampleScenes = "5 | Opening | Show the product and who it helps.\n8 | Walkthrough | Record one complete workflow.\n5 | Result | Show the finished output and where viewers can try it.";

export function readTimeline(source) {
  const rows = source.trim().split(/\r?\n/).filter(row => row.trim());
  if (rows.length < 1 || rows.length > 24) throw new Error("Enter between 1 and 24 scenes.");
  let cursor = 0;
  const scenes = rows.map((row, index) => {
    const [time = "", name = "", ...rest] = row.split("|");
    const duration = Number(time.trim());
    const title = oneLine(name);
    const caption = oneLine(rest.join("|"));
    if (!Number.isInteger(duration) || duration < 1 || duration > 120 || !title || title.length > 100 || caption.length > 300) {
      throw new Error(`Scene ${index + 1} needs 1–120 whole seconds, a title of up to 100 characters, and a caption of up to 300 characters.`);
    }
    const start = cursor;
    cursor += duration;
    return { start, duration, title, caption };
  });
  if (cursor > 600) throw new Error("Keep the storyboard under 10 minutes.");
  return { scenes, duration: cursor };
}

export function readDemoMarkdown(markdown) {
  const pieces = [...markdown.matchAll(/^## (\d+)[–-](\d+)s · ([^\n]+)\r?\n([\s\S]*?)(?=^## |(?![\s\S]))/gm)];
  if (!pieces.length) throw new Error("Select a ShipOS Launch Kit demo Markdown file.");
  const safeCell = str => oneLine(str).replaceAll("|", "·");
  const rows = pieces.map(([, start, end, title, note]) =>
    `${Number(end) - Number(start)} | ${safeCell(title).slice(0, 100)} | ${safeCell(note).slice(0, 300)}`).join("\n");
  readTimeline(rows);
  return rows;
}

export function dimensions(format) {
  return format === "portrait" ? [720, 1280] : format === "square" ? [960, 960] : [1280, 720];
}

export function paletteColors(accent, background) {
  if (![accent, background].every(value => /^#[a-f\d]{6}$/i.test(value))) throw new Error("Choose six-digit hex colors.");
  return { accent, background };
}

export function sceneCaptions(scenes) {
  const stamp = seconds => new Date(seconds * 1000).toISOString().slice(11, 23);
  return "WEBVTT\n\n" + scenes.filter(scene => scene.caption).map(scene =>
    `${stamp(scene.start)} --> ${stamp(scene.start + scene.duration)}\n${escape(scene.caption)}`).join("\n\n") + "\n";
}

export function makeFilmFiles({ title, timeline, format, accent, background }) {
  if (!title.trim()) throw new Error("Give the production a title first.");
  const colors = paletteColors(accent, background);
  const { scenes, duration } = readTimeline(timeline);
  const [width, height] = dimensions(format);
  const cueLines = scenes.map(scene => `## ${scene.start}s · ${scene.title}\n\n${scene.caption || "Add the recording direction for this scene."}`);
  const layers = scenes.map((scene, i) => `  <section id="scene-${i}" class="clip" data-start="${scene.start}" data-duration="${scene.duration}" data-track-index="1">
    <p>${escape(title)}</p><h1>${escape(scene.title)}</h1><p>${escape(scene.caption)}</p>
  </section>`).join("\n");
  const animations = scenes.map((scene, i) => `tl.fromTo("#scene-${i}", { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: .25 }, ${scene.start});`).join("\n");
  const hyperframes = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>${escape(title)}</title>
<style>
body { margin: 0; background: ${colors.background}; color: white; font-family: system-ui, sans-serif; }
#stage { position: relative; width: ${width}px; height: ${height}px; overflow: hidden; }
.clip { position: absolute; inset: 0; display: flex; padding: 9%; box-sizing: border-box; flex-direction: column; justify-content: center; background: ${colors.background}; overflow-wrap: anywhere; opacity: 0; }
h1 { margin-block: .3em; font-size: ${format === "portrait" ? 64 : 76}px; }
p { font-size: 28px; }
p:first-child { color: ${colors.accent}; font-weight: bold; }
</style></head><body>
<main id="stage" data-composition-id="main" data-start="0" data-duration="${duration}" data-width="${width}" data-height="${height}">
${layers}
</main>
<script src="https://cdn.jsdelivr.net/npm/gsap@3.14.2/dist/gsap.min.js"></script>
<script>
window.__timelines = window.__timelines || {};
const tl = gsap.timeline({ paused: true });
${animations}
tl.to({}, { duration: ${duration} }, 0);
window.__timelines.main = tl;
</script></body></html>
`;
  const hypitAuthoring = ['<?svml using="@hypit/markup@1"?>', "<svml>", '  <import as="text" from="@hypit/text@1"/>',
    ...scenes.map((scene, i) => `  <text:Value id="scene-${i + 1}">${escape(scene.caption || scene.title)}</text:Value>`),
    "</svml>"].join("\n") + "\n";
  return {
    "captions.vtt": sceneCaptions(scenes),
    "capture-cues.md": `# ${oneLine(title)}\n\nCapture length: ${duration}s · ${width} × ${height}\n\n${cueLines.join("\n\n")}\n`,
    "timeline.json": JSON.stringify({ title, width, height, duration, ...colors, scenes }, null, 2),
    "hyperframes/index.html": hyperframes,
    "hypit/scenes.svml": hypitAuthoring,
  };
}

const platforms = { x: 280, linkedin: 3000, bluesky: 300 };

export function makePublishingFiles({ title, body, source, schedule, overrides, timeline, reviewed }) {
  if (!title.trim() || !body.trim()) throw new Error("Enter a title and post copy.");
  let url;
  if (source.trim()) {
    try { url = new URL(source.trim()); } catch { throw new Error("Use a complete HTTP or HTTPS source URL."); }
    if (!["https:", "http:"].includes(url.protocol) || url.username || url.password) throw new Error("Use a public HTTP or HTTPS source URL.");
  }
  const channelCopies = Object.fromEntries(Object.entries(platforms).map(([platform, max]) => {
    const text = (overrides[platform] || body).trim();
    if (Array.from(text).length > max) throw new Error(`${platform} copy must have at most ${max} characters. Add a platform-specific version.`);
    return [platform, text];
  }));
  const eventDate = schedule ? new Date(schedule) : null;
  if (eventDate && Number.isNaN(eventDate.getTime())) throw new Error("Choose a valid review date and time.");
  const when = eventDate?.toISOString();
  const { scenes } = readTimeline(timeline);
  const chapters = scenes.map(({ start, title: heading }) =>
    `${Math.floor(start / 60)}:${String(start % 60).padStart(2, "0")} ${heading}`);
  const youtubeChapters = scenes.length >= 3 && scenes.every(scene => scene.duration >= 10) ? chapters : [];
  const normalizedTitle = oneLine(title);
  if (Array.from(normalizedTitle).length > 100) throw new Error("Keep the title to 100 characters for YouTube.");
  const receipt = {
    content: body, platformOverrides: Object.fromEntries(Object.entries(channelCopies).map(([platform, content]) => [platform, { content }])), status: "draft",
  };
  const out = {
    "open-post-draft.json": JSON.stringify(receipt, null, 2),
    "channel-copy.md": `# ${normalizedTitle}\n\n${Object.entries(channelCopies).map(([platform, copy]) => `## ${platform}\n\n${copy}`).join("\n\n")}\n`,
    "youtube-review.md": `# ${normalizedTitle}\n\n${body}\n\n## Cue points\n\n${list(chapters)}\n\n## Review\n\n- [${reviewed.facts ? "x" : " "}] Facts and links checked\n- [${reviewed.rights ? "x" : " "}] Media rights confirmed\n- [${reviewed.media ? "x" : " "}] Final media reviewed\n`,
  };
  if (url && reviewed.facts && reviewed.rights && reviewed.media) {
    const description = [body, `Source: ${url.href}`, youtubeChapters.join("\n")].filter(Boolean).join("\n\n");
    if (Array.from(description).length > 5000) throw new Error("Keep the YouTube description, source and chapters to 5,000 characters.");
    out["youtube-studio-metadata.json"] = JSON.stringify({ title: normalizedTitle, description, privacyStatus: "private", source: url.href }, null, 2);
    out["youtube-agent-request.json"] = JSON.stringify({ topic: normalizedTitle, style: "tutorial", autoPublish: false }, null, 2);
  }
  if (when) {
    const stamp = value => value.replaceAll(/[-:]/g, "").replace(/\.\d{3}/, "");
    const ical = value => value.replaceAll("\\", "\\\\").replaceAll(",", "\\,").replaceAll(";", "\\;").replace(/\r?\n/g, "\\n");
    out["release-calendar.ics"] = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ShipOS//Production Studio//EN",
      "BEGIN:VEVENT", `UID:${eventDate.getTime()}-${encodeURIComponent(normalizedTitle)}@shipos`, `DTSTAMP:${stamp(new Date().toISOString())}`,
      `DTSTART:${stamp(when)}`, `SUMMARY:${ical("Review " + normalizedTitle)}`, `DESCRIPTION:${ical(url?.href ?? "Review release drafts")}`,
      "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
  }
  return out;
}
