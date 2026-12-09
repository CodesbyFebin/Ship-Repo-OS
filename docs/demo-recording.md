# Record the three-minute ShipOS demo

[ShipOS README](../README.md) · [Workbench commands](workbench.md) · [Recordly](https://github.com/webadderallorg/recordly)

Start with the [hosted Workbench](https://codesbyfebin.github.io/Ship-Repo-OS/) or follow the README to run the full app. Use the local app for Demo Maker. Select the **180s** preset for a storyboard that ends at three minutes. The storyboard gives you edit points for capturing the live walkthrough in Recordly.

## Prepare the capture

1. Open ShipOS, this repository, and a terminal in the checkout. Set the capture window to 1920 × 1080 where available. Increase terminal font size and enable Do Not Disturb.
2. In Recordly, choose the app window or a dedicated display if showing a terminal and browser in one take. Choose microphone audio for narration and system audio only if required. Make a short test capture on your OS.
3. Use this public repository or a clean demo checkout. Hide credentials, local environment files, and private repositories. Use a fresh output path when generating a pack.

## Shot list and narration

| Time | Action | Narration |
| --- | --- | --- |
| 0:00–0:10 | Open ShipOS and reveal GitHub Workbench | “ShipOS turns repository evidence into a launch kit.” |
| 0:10–0:30 | Show the three Workbench modes and open Evidence Audit | “Start with checks, then build the assets. The utilities are available on the side.” |
| 0:30–1:00 | Run a local audit with `node scripts/workbench.mjs audit .` | “This reads the working tree. Here are the readiness and evidence coverage figures for this checkout.” |
| 1:00–1:30 | Zoom into one passing finding and one unverified setting | “The README is here. Branch protection still needs GitHub evidence, so the result stays unverified.” |
| 1:30–2:00 | Generate a launch pack and open its manifest | “The pack contains drafts and flags paths that already exist. Review the conflicts before adding files to Git.” |
| 2:00–2:30 | Choose Demo Maker’s **180s** preset. Show the storyboard and caption export | “The storyboard is a timed cut. The captions can travel with the recording.” |
| 2:30–2:50 | Run `node scripts/workbench.mjs tool semver-bump --input "1.1.0 minor"` | “The CLI shares the utility catalog. A minor bump gives us 1.2.0.” |
| 2:50–3:00 | Show the GitHub repository and its quick start | “Try the Workbench from the README, or clone the repo and run the audit on your own project.” |

Generate the pack used on camera from the checkout root.

```bash
node scripts/workbench.mjs pack --repo CodesbyFebin/Ship-Repo-OS --against . --out ./local-demo-pack
```

## Edit and export

- Record in sections if switching windows is awkward. Trim loading and dead air. Add zoom regions in the editor where the viewer needs to read a score, conflict, or caption control.
- Use pointer smoothing and click effects sparingly. Add short annotations for the transition from audit to pack to storyboard. Use a webcam overlay only if it leaves the evidence visible.
- Export a 1080p MP4 around **3:00**. Review captions, playback, and clip boundaries. For a README GIF, export a focused excerpt at about 800 px wide, 15 fps, with looping enabled.
- Keep the README banner light. Link to the MP4 and caption track when publishing the finished capture.

## Render a terminal banner

From the checkout root, install [VHS](https://github.com/charmbracelet/vhs#installation) and its dependencies, then run:

```bash
vhs docs/media/workbench-demo.tape
```

The tape runs the audit and utilities on the current checkout. Results update as the repository changes. To capture a manual terminal session instead, record with `asciinema rec demo.cast`, stop it after the commands finish, and run `agg --theme monokai --font-size 16 demo.cast demo.gif`.
