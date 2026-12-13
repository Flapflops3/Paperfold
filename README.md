# Paperfold

[简体中文](README.zh-CN.md) · [Download Paperfold 1.0](https://github.com/Flapflops3/Paperfold/releases/download/v1.0.0/Paperfold-1.0.0.zip) · [Interactive sample](https://github.com/Flapflops3/Paperfold/releases/download/v1.0.0/Paperfold.html) · [PDF sample](https://github.com/Flapflops3/Paperfold/releases/download/v1.0.0/Paperfold.pdf)

Paperfold is a Codex agent and skill that turns product materials into an illustrated manual. Each topic pairs a large diagram with three steps. Turn the pages, unfold a strip of eight panels or fold a single pair back together

[![Fold and turn an eight-panel manual](docs/demo.gif)](https://youtu.be/z8GkIXnMs3I)

[Watch on YouTube](https://youtu.be/z8GkIXnMs3I) · [Download the film](https://github.com/Flapflops3/Paperfold/releases/download/v1.0.0/Paperfold-English.mp4) · [See the guide in Self Coverflow](https://github.com/Flapflops3/Self-Coverflow/blob/main/docs/images/manual.jpg)

## Try the reader

Download the HTML sample and open it in a desktop browser. Text and images travel in a single file. Reading it requires neither Codex nor a network connection

| Action | Control |
| --- | --- |
| Open a topic | Select a heading on the cover |
| Turn a page | Drag sideways or use the arrow keys |
| Unfold | Double-click the footer or press Space |
| Explore the sheet | Scroll to zoom and hold the middle mouse button to pan |
| Fold two panels | Click the crease between them |
| Turn the sheet over | Drag sideways on the open strip |
| Return to the cover | Press Home |

![Reverse of the accordion guide](docs/back.jpg)

## Make a manual

Use Node.js 22.13 or newer. Chrome or Chromium is required for layout checks and PDF export. The build uses Node's built-in modules

1. Extract the [release ZIP](https://github.com/Flapflops3/Paperfold/releases/download/v1.0.0/Paperfold-1.0.0.zip), including the hidden .agents and .codex folders
2. For project-only use, open that folder in Codex as a trusted project. For a personal installation across projects, run `node install.mjs` in the extracted folder. It stops if either destination already exists
3. Start a new session and invoke `$paperfold`, or explicitly ask Codex to delegate the guide to the paperfold agent

> Use $paperfold to turn the attached screenshots and release notes into a quick-start guide. Put English first and Simplified Chinese second. Include an offline HTML manual, a printable PDF and editable sources

The [agent definition](.codex/agents/paperfold.toml) describes the assignment. The [skill](.agents/skills/paperfold/SKILL.md) contains the writing instructions, renderer and checks. The personal installer adds these two entries to your home folder. To uninstall, back up any edits and remove those entries

## Rebuild the sample

From the extracted folder run

```sh
node .agents/skills/paperfold/scripts/build.mjs examples/product.json out
node .agents/skills/paperfold/scripts/review.mjs out/Paperfold.html out/review --pdf
```

Open `out/Paperfold.html` and inspect the images and 16-page PDF in `out/review`. The PDF contains separate square pages. Interactive folding is available in HTML. Set `CHROME_PATH` to your browser executable if needed

Copy [examples](examples) to a new directory and edit [product.json](examples/product.json) using the [field guide](.agents/skills/paperfold/references/format.md). Replace the artwork and remove the author's signature. Use a fresh output folder and check the source manifest for private details before sharing

Run `node --test tests/build.test.mjs` to check validation, packaging and installation. When reporting a bug, include the OS, browser, Node version and a sanitized example

© 2026 Flapflops3 · Public source, all rights reserved · [Rights and credits](NOTICE.md)

<p align="right"><a href="https://github.com/Flapflops3"><img src="docs/signature.png" width="128" alt="Flapflops"></a></p>
