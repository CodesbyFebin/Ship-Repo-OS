export const companions = [
  {
    id: "open-post", name: "Open Post", archive: "Open-Post-main.zip",
    source: "https://github.com/CodesbyFebin/Open-Post", packageName: "open-post", run: ["npm", "start"], port: 3470,
    summary: "Compose, schedule, and deliver posts across social channels.",
    features: ["Platform-specific composer and X threads", "Scheduling, calendars, delivery logs and retries", "Sandbox channels, local storage and AI drafting"],
    handoff: "Export open-post-draft.json in Release drafts. Send it to a running Open Post service with the draft command in the companion guide.",
  },
  {
    id: "open-video-cloner", name: "Open Video Cloner", archive: "Open-Video-Cloner-main.zip",
    source: "https://github.com/CodesbyFebin/Open-Video-Cloner", packageName: "open-video-cloner", run: ["npm", "start"], port: 3471,
    summary: "Manage uploaded footage and run local FFmpeg jobs.",
    features: ["Upload and probe source footage", "Convert, trim, extract frames and join clips", "Queued jobs, cancellation and artifact downloads"],
    handoff: "Import recordings from ShipOS into the companion. The supplied archive exposes FFmpeg operations. Its AI clone endpoint is unimplemented.",
  },
  {
    id: "recordly", name: "Recordly", archive: "Recordly-main.zip",
    source: "https://github.com/webadderallorg/Recordly", packageName: "recordly", run: ["npm", "run", "dev"], port: null,
    summary: "Record and edit demos in the desktop application.",
    features: ["Display and window capture, system audio and microphones", "Cursor zoom, timeline edits, annotations and webcam overlays", "Editable projects and MP4 or GIF exports"],
    handoff: "Open ShipOS capture cues next to Recordly, then import the exported recording into Capture & edit.",
  },
  {
    id: "brag", name: "BRAG Project Video", archive: "brag--Project-video--main.zip",
    source: "https://github.com/latent-spaces/brag", packageName: null, run: null, port: null,
    summary: "Direct a cinematic showcase with the BRAG agent workflow.",
    features: ["Product discovery, creative direction and shot selection", "Site and product capture workflow", "Hyperframes film assembly and bundled creative resources"],
    handoff: "Give the installed BRAG skill the project URL and capture-cues.md from the ShipOS film kit.",
  },
  {
    id: "freefield", name: "Freefield", archive: "freefield-main.zip",
    source: "", packageName: "freefield", run: ["npm", "run", "serve"], port: 3472,
    summary: "Generate and process images and video on a configured GPU backend.",
    features: ["Model registry and ComfyUI workflows", "Image creation, edits, upscaling and background removal", "Video generation, interpolation, effects and reframing"],
    handoff: "Use title-card.svg or a PNG frame as an asset. The companion guide includes local app discovery, job submission, and run status commands.",
  },
  {
    id: "open-seo", name: "OpenSEO", archive: "open-seo-main.zip",
    source: "https://github.com/every-app/open-seo", packageName: "open-seo", run: ["pnpm", "dev"], port: null,
    summary: "Research keywords, rankings, competitors, and backlinks.",
    features: ["Keyword research and rank tracking", "Site audits, backlinks and competitor insights", "AI visibility, reports and MCP tools"],
    handoff: "Run the HTML preflight in ShipOS, then open the configured OpenSEO site for network-backed research and tracking.",
  },
  {
    id: "youtube-agent", name: "YouTube Automation Agent", archive: "youtube-automation-agent-master.zip",
    source: "https://github.com/darkzOGx/youtube-automation-agent", packageName: "youtube-automation-agent", run: ["npm", "start"], port: 3456,
    summary: "Produce and review videos for isolated YouTube channel workspaces.",
    features: ["Topic research, scripts, narration and media assembly", "Shorts, localization, thumbnails and evidence review", "Approved publishing, analytics and channel learning"],
    handoff: "Review facts, rights and media in ShipOS to unlock YouTube metadata and the companion generation request. Publishing stays in the connected companion workspace.",
  },
  {
    id: "hypit", name: "Hypit", archive: "hypit-main.zip",
    source: "https://github.com/hypit-ai/hypit", packageName: "@hypit/hypit", run: ["pnpm", "studio"], port: null,
    summary: "Author editable video compositions and reusable variants.",
    features: ["SVML authoring and timeline composition", "Media, caption and component workflows", "Variants, render pipeline and reusable components"],
    handoff: "Import hypit/scenes.svml as a text module in a Hypit composition. The film kit includes timing JSON and captions alongside it.",
  },
  {
    id: "dark-ui", name: "Dark Generative UI", archive: "Dark-Generative-ui-main.zip",
    source: "https://ui.shadcn.com/docs", packageName: "ui", run: ["pnpm", "dev"], port: null,
    summary: "Use the supplied shadcn/ui component registry and design system.",
    features: ["Accessible components and composable blocks", "Theme tokens, dark mode and styling", "Registry packages, component examples and CLI"],
    handoff: "Apply the exported theme.css variables to your interface, or open the supplied registry to select full components and blocks.",
  },
  {
    id: "hyperframes", name: "Hyperframes", archive: "hyperframes-main.zip",
    source: "https://github.com/heygen-com/hyperframes", packageName: "hyperframes-monorepo", run: ["bun", "run", "studio"], port: null,
    summary: "Preview and render timed HTML compositions as video.",
    features: ["HTML, CSS and GSAP scene timelines", "Motion graphics, captions and reusable compositions", "Studio, CLI inspection and MP4 rendering"],
    handoff: "Open hyperframes/index.html from the film kit with Hyperframes preview, then render it with the upstream CLI.",
  },
];

export function companionUrl(value) {
  const url = new URL(value.trim());
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (!(url.protocol === "https:" || (url.protocol === "http:" && local)) || url.username || url.password) {
    throw new Error("Use an HTTPS address or a local HTTP address, without credentials.");
  }
  return url.href;
}
