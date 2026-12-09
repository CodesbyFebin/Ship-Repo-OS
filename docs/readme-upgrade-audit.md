# ShipOS README and media audit

Baseline `a69dec9`. The uploaded archive matched the main checkout.

| Finding | Upgrade |
| --- | --- |
| The README described the Workbench counts without listing the entries. | Added a source-derived index of 40 checks, 30 assets, 30 utilities, and the demo and evidence workflows. |
| Widget examples needed repository-specific targets. | Linked 15 badges to GitHub and documented additional widget options with prerequisites. |
| The existing MP4 ran nine seconds. | Added a GIF that replays real CLI output, a VHS tape that reruns the commands, a 180-second Demo Maker preset, and a Recordly shot list. |
| The default checkout audit had no GitHub settings input. | Recorded the local baseline and the external evidence it needs. |

## Reproduce the baseline

```bash
node scripts/workbench.mjs audit .
```

The baseline had 33 passing checks, no failures, and seven unverified checks. The unverified items were published releases, branch protection, repository description, repository topics, an HTTPS homepage, a profile README, and a social preview. The public repository API returned a description, topics, and the Pages homepage. To include GitHub settings in a Workbench result, supply independently checked values via the [metadata option](workbench.md#evidence-and-scoring). The score is a measure of this rubric and its evidence coverage.

The committed terminal GIF is a replay made from captured command output. The VHS tape gives maintainers a live rerun, and the separate Recordly workflow covers actual window capture, narration, edits, and review.
