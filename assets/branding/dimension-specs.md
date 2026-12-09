# ShipOS Branding Asset Dimension Specifications

This document catalogues every raster and vector asset shipped in the kit.

## Raster PNGs (rendered from SVG sources)

| File | Dimensions | Purpose | Source SVG |
|------|------------|---------|------------|
| `social-preview.png` | 1280 x 640 | Open Graph / Twitter Card preview | `social-preview.svg` |
| `readme-banner.png` | 1600 x 600 | GitHub README header image | `readme-banner.svg` |
| `release-cover.png` | 1920 x 1080 | GitHub Releases cover image | `release-cover.svg` |
| `icon-512.png` | 512 x 512 | PWA / App store icon | `logo.svg` |
| `icon-192.png` | 192 x 192 | PWA shortcut / Android icon | `logo.svg` |
| `favicon-32.png` | 32 x 32 | Browser tab icon | `favicon.svg` |

## Vector assets (source-of-truth, infinitely scalable)

| File | viewBox | Purpose |
|------|---------|---------|
| `logo.svg` | 0 0 512 512 | Master logo, used as source for all icon PNGs |
| `favicon.svg` | 0 0 64 64 | Browser favicon (vector form) |
| `social-preview.svg` | 0 0 1280 640 | Source for social preview PNG |
| `readme-banner.svg` | 0 0 1600 600 | Source for README banner PNG |
| `release-cover.svg` | 0 0 1920 1080 | Source for release cover PNG |

## Color palette

| Token | Hex | Usage |
|-------|-----|-------|
| Indigo 500 | `#6366f1` | Gradient start, accents |
| Violet 500 | `#8b5cf6` | Gradient mid-point |
| Violet 400 | `#a78bfa` | Gradient end, hover |
| Slate 900 | `#0f172a` | Dark backgrounds |
| Slate 800 | `#1e293b` | Dark surfaces |
| Indigo 950 | `#1e1b4b` | Deep gradient bg |
| Indigo 900 | `#312e81` | Mid gradient bg |
| Indigo 700 | `#4338ca` | End gradient bg |

## Regenerating PNGs from SVG sources

```bash
# one-shot render of all sizes from the SVG sources
pip install cairosvg
python3 - <<'PY'
import cairosvg
cairosvg.svg2png(url='assets/branding/social-preview.svg',
                 write_to='assets/branding/social-preview.png',
                 output_width=1280, output_height=640)
cairosvg.svg2png(url='assets/branding/readme-banner.svg',
                 write_to='assets/branding/readme-banner.png',
                 output_width=1600, output_height=600)
cairosvg.svg2png(url='assets/branding/release-cover.svg',
                 write_to='assets/branding/release-cover.png',
                 output_width=1920, output_height=1080)
cairosvg.svg2png(url='assets/branding/logo.svg',
                 write_to='assets/branding/icon-512.png',
                 output_width=512, output_height=512)
cairosvg.svg2png(url='assets/branding/logo.svg',
                 write_to='assets/branding/icon-192.png',
                 output_width=192, output_height=192)
cairosvg.svg2png(url='assets/branding/favicon.svg',
                 write_to='assets/branding/favicon-32.png',
                 output_width=32, output_height=32)
PY
```

Alternative using `sharp-cli` (Node.js):

```bash
npx sharp-cli convert --input assets/branding/logo.svg --output assets/branding/icon-512.png --width 512 --height 512
```
