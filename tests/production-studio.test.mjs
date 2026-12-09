import assert from "node:assert/strict";
import test from "node:test";
import { companions, companionUrl } from "../src/lib/shipos/production/companions.mjs";
import { makeFilmFiles, makePublishingFiles, readDemoMarkdown, readTimeline } from "../src/lib/shipos/production/plan.mjs";

const timeline = "10 | Start | Show <source>\n10 | Open | Demonstrate the app\n10 | Done | See the result";
const draft = { title: "Launch", body: "Release announcement", source: "https://example.com/source", schedule: "2027-01-02T14:15:00Z", overrides: {}, timeline };

test("timeline imports ShipOS Launch Kit scenes and rejects invalid lengths", () => {
  const rows = readDemoMarkdown("# 60-second demo\n\n## 0–20s · A\n\nIntro | demo\n\n## 20–60s · B\n\nLast frame.");
  const plan = readTimeline(rows);
  assert.equal(plan.duration, 60);
  assert.deepEqual(plan.scenes.map(scene => scene.caption), ["Intro · demo", "Last frame."]);
  assert.throws(() => readTimeline("0 | Blank"));
  assert.throws(() => readTimeline(Array(6).fill("120 | Long").join("\n")), /10 minutes/);
});

test("film kit carries portable caption, storyboard, Hyperframes, and Hypit artifacts", () => {
  const files = makeFilmFiles({ title: "<Title>", timeline, format: "portrait", accent: "#71dabe", background: "#151923" });
  assert.match(files["captions.vtt"], /00:00:10.000 --> 00:00:20.000/);
  assert.match(files["captions.vtt"], /&lt;source&gt;/);
  assert.match(files["hyperframes/index.html"], /data-width="720" data-height="1280"/);
  assert.match(files["hyperframes/index.html"], /&lt;Title&gt;/);
  assert.match(files["hypit/scenes.svml"], /<text:Value id="scene-1">Show &lt;source&gt;/);
  assert.equal(JSON.parse(files["timeline.json"]).scenes[2].start, 20);
});

test("publishing exports Open Post drafts and withholds YouTube exports until reviewed", () => {
  const files = makePublishingFiles({ ...draft, reviewed: { facts: true, rights: false, media: true } });
  const post = JSON.parse(files["open-post-draft.json"]);
  assert.equal(post.status, "draft");
  assert.deepEqual(post.platformOverrides.x, { content: draft.body });
  assert.equal(files["youtube-agent-request.json"], undefined);
  assert.match(files["release-calendar.ics"], /DTSTART:20270102T141500Z/);
  const reviewed = makePublishingFiles({ ...draft, reviewed: { facts: true, rights: true, media: true } });
  assert.equal(JSON.parse(reviewed["youtube-agent-request.json"]).autoPublish, false);
  assert.match(JSON.parse(reviewed["youtube-studio-metadata.json"]).description, /0:20 Done/);
  assert.throws(() => makePublishingFiles({ ...draft, source: "javascript:alert(1)", reviewed: {} }), /HTTP or HTTPS/);
});

test("all ten distinct companion entries use explicit web addresses", () => {
  assert.equal(new Set(companions.map(item => item.id)).size, 10);
  assert.equal(new Set(companions.map(item => item.archive)).size, 10);
  assert.equal(companionUrl("http://127.0.0.1:3470"), "http://127.0.0.1:3470/");
  assert.equal(companionUrl("https://example.com/tool"), "https://example.com/tool");
  assert.throws(() => companionUrl("http://example.com/tool"));
  assert.throws(() => companionUrl("https://user:password@example.com/tool"));
});

test("HTML preflight parses supplied markup without a browser DOM", async () => {
  const { auditHtml } = await import("../src/lib/shipos/production/seo.mjs");
  const result = Object.fromEntries(auditHtml(`
    <title>Launch &amp; Demo</title><meta name="robots" content="noindex">
    <link rel="alternate canonical" href="https://example.com/demo">
    <h1>Launch</h1><img src="/picture" alt=""><img src="/missing-alt">
    <template><h1>An inert second heading</h1></template>
    <script type="application/ld+json">{"name":"Launch"}</script>
  `).map(([key, pass, detail]) => [key, { pass, detail }]));
  assert.deepEqual(result.Title, { pass: true, detail: "Launch & Demo" });
  assert.equal(result["Canonical URL"].pass, true);
  assert.equal(result["Primary heading"].pass, true);
  assert.equal(result["Robots directive"].pass, false);
  assert.equal(result["Image alt attributes"].pass, false);
  assert.equal(result["Structured data"].pass, true);
});
