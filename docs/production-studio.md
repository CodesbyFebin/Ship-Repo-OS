# Production Studio and companion tools

Open **Production Studio** in the full app or Pages workbench. Import a demo Markdown file from Launch Kit or enter timed scenes. The film ZIP includes a capture cue sheet, WebVTT captions, a JSON timeline, a Hyperframes project entry, and a Hypit text module.

**Capture & edit** imports footage or uses your browser’s screen picker. It exports a PNG still, the original recording, or a framed cut. Keep the browser visible during real-time export. The recorder uses available browser audio and recording formats. **Visual design** shares frame sizes and colors with the storyboard and exports CSS theme tokens and an SVG title card.

**SEO preflight** reads the HTML you supply and reports observable markup signals. **Release drafts** generates channel-specific copy, a draft for Open Post, and a calendar reminder. YouTube draft assets require a source URL and completed checks for facts, rights, and media review.

## Run the individual companion tools

The full app lists each tool under **Companions**. On Pages use **Companion tools**. Each entry opens its configured web address in its own tab and remembers that address on the current device. Desktop and skill companions run in their original interfaces.

Extract your supplied archive and follow its README to install dependencies and configure the service. The launcher runs the companion’s existing package command from that directory. It does not install dependencies or provision credentials. Companion package scripts run with your local user permissions. Use a separate directory for each app.

| Companion | Supplied source | Launch and connection |
| --- | --- | --- |
| Open Post | `Open-Post-main.zip` | `open-post` launches its full dashboard on port 3470. Configure channel credentials in Open Post. |
| Open Video Cloner | `Open-Video-Cloner-main.zip` | `open-video-cloner` launches the authenticated FFmpeg dashboard on port 3471. Install FFmpeg and FFprobe and set `OVC_API_KEY`. The supplied AI clone endpoint reports that cloning is unavailable. |
| Recordly | `Recordly-main.zip` | `recordly` runs its development launcher. Native capture helpers, platform SDKs and packaged desktop builds follow Recordly’s README. |
| BRAG Project Video | `brag--Project-video--main.zip` | Use the supplied BRAG skill in a supported agent. Give it the project URL and capture cues. Its rendering workflow uses Hyperframes. |
| Freefield | `freefield-main.zip` | `freefield` launches its dashboard on port 3472. Configure its GPU or ComfyUI backend and model packs. |
| OpenSEO | `open-seo-main.zip` | `open-seo` runs its development server. Use the URL reported by OpenSEO. For the full research tools, configure the provider and storage described in the source README. |
| YouTube Automation Agent | `youtube-automation-agent-master.zip` | `youtube-agent` launches the dashboard on port 3456. Configure media providers and connect channels in the companion. |
| Hypit | `hypit-main.zip` | `hypit` runs the project’s Studio command. Use the URL it prints. Import the SVML text module into a project composition and map timing or media there. |
| Dark Generative UI | `Dark-Generative-ui-main.zip` | `dark-ui` runs the archive’s shadcn/ui development workspace. Choose the registry app from the reported local URLs. |
| Hyperframes | `hyperframes-main.zip` | `hyperframes` runs the upstream Studio development command. With the upstream CLI installed, open the extracted `hyperframes` project with the preview command and render from there. |

```sh
node scripts/companion.mjs list
node scripts/companion.mjs launch open-post /absolute/path/to/Open-Post-main
```

The three built-in service adapters default to loopback. To target a different configured address, set `SHIPOS_COMPANION_URL`. The Open Post adapter creates a draft. The YouTube adapter requests generation, with publishing subject to the companion’s configured review and release controls. Freefield jobs can consume GPU time.

```sh
node scripts/companion.mjs open-post-draft ./open-post-draft.json
node scripts/companion.mjs youtube-generate ./youtube-agent-request.json
node scripts/companion.mjs freefield-apps
node scripts/companion.mjs freefield-run APP_ID --value INPUT_ID 'Example prompt' --file IMAGE_INPUT ./frame.png
node scripts/companion.mjs freefield-status RUN_ID
```

Use `OPEN_POST_API_TOKEN` or `YOUTUBE_AGENT_API_KEY` for services that require them. Use the actual app and input IDs returned by Freefield. Open the companion dashboard to inspect results and manage jobs.
