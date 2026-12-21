<p align="center"><a href="README.zh-CN.md">简体中文</a>　·　<a href="README.ja.md">日本語</a>　·　<strong>English</strong></p>

<p align="center"><a href="https://flapflops3.github.io/Paperfold/?lang=en"><img src=".github/try-en.svg" width="50%" alt="Try the live manual"></a><a href="https://github.com/Flapflops3/Paperfold/releases/download/v1.0.0/Paperfold-Skill.zip"><img src=".github/get-en.svg" width="50%" alt="Download skill"></a></p>

[![Paperfold · A walking accordion manual](.github/live-cover.svg)](https://flapflops3.github.io/Paperfold/?lang=en)

<p align="center">A Codex skill that turns product screenshots into illustrated foldout manuals</p>

<p align="center"><a href="https://flapflops3.github.io/Paperfold/?lang=en"><img src="docs/demo.gif" width="100%" alt="A guide opens into a strip of eight panels"></a></p>

<p align="center"><a href="https://github.com/Flapflops3/Paperfold/raw/refs/heads/main/docs/Paperfold.html">Offline HTML</a> · <a href="https://github.com/Flapflops3/Paperfold/releases/download/v1.0.0/Paperfold.pdf">Read the PDF</a> · <a href="https://youtu.be/z8GkIXnMs3I">Watch the demo</a></p>

<details>
<summary>Inside the manual</summary>

**Paperfold** is a Codex agent and skill for making illustrated manuals. Give it product screenshots and release notes. Each topic gets a two-page spread with a large illustration on one side and three steps on the other

The folded reader shows the mirrored print on the reverse of each panel. Show-through is lighter on the cover (3.1%) than inside (4.3%). It moves with the sheet and disappears in print and PDF output

[Download the film](https://github.com/Flapflops3/Paperfold/releases/download/v1.0.0/Paperfold-English.mp4) · [See a finished manual for Self Coverflow](https://github.com/Flapflops3/Self-Coverflow/blob/main/docs/images/manual.jpg)

</details>

## Try the reader

[Open the reader](https://flapflops3.github.io/Paperfold/?lang=en) and drag a page to turn it. Double-click the footer to unfold the strip. The offline HTML includes the text and illustrations in one file and runs without Codex

| Action | Control |
| --- | --- |
| Open a topic | Select a heading on the cover |
| Turn a page | Drag sideways or use the arrow keys |
| Unfold | Double-click the footer or press Space |
| Explore the sheet | Scroll to zoom and hold the middle mouse button to pan |
| Fold two panels | Click the crease between them |
| Turn the sheet over | Drag sideways on the open strip |
| Return to the cover | Press Home |

[See the reverse of the accordion guide](docs/back.jpg)

## Make a manual

Use Node.js 22.13 or newer. Chrome or Chromium is required for layout checks and PDF export. No npm packages are required

1. Extract the [Paperfold Skill ZIP](https://github.com/Flapflops3/Paperfold/archive/refs/heads/main.zip), including the hidden .agents and .codex folders
2. For project-only use, open that folder in Codex as a trusted project. For a personal installation across projects, run `node install.mjs` in the extracted folder. It stops if either destination already exists
3. Start a new session and invoke `$paperfold`, or explicitly ask Codex to delegate the guide to the paperfold agent

> Use $paperfold to turn the attached screenshots and release notes into a quick-start guide. Include an offline HTML manual, a printable PDF and editable sources

The [agent definition](.codex/agents/paperfold.toml) describes the assignment. The [skill](.agents/skills/paperfold/SKILL.md) contains the writing instructions, renderer and checks. The personal installer adds these two entries to your home folder. To uninstall, back up any edits and remove those entries

## Rebuild the sample

From the extracted folder run

```sh
node .agents/skills/paperfold/scripts/build.mjs examples/product.json out
node .agents/skills/paperfold/scripts/review.mjs out/Paperfold.html out/review --pdf
```

Open `out/Paperfold.html` and inspect the images and 16-page PDF in `out/review`. The PDF contains separate square pages. Interactive folding is available in HTML. Set `CHROME_PATH` to your browser executable if needed

Copy [examples](examples) to a new directory and edit [product.json](examples/product.json) using the [field guide](.agents/skills/paperfold/references/format.md). Replace the artwork and remove the author's signature. Use a fresh output folder and check the source manifest for private details before sharing

When reporting a bug, include the OS, browser, Node version and a sanitized example

© 2026 Flapflops3 · Paperfold Skill · All rights reserved · [Rights and credits](NOTICE.md)

<p align="right"><a href="https://github.com/Flapflops3"><img src="docs/signature.png" width="128" alt="Flapflops"></a></p>
