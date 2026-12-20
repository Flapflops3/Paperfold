# Product folder

Keep product.json in UTF-8 beside its images. Use short relative paths within that folder. Images may be PNG, JPEG, WebP or static self-contained SVG. Aim for 788 × 312 for the cover and 788 × 466 for each chapter. The optional signature field takes an authorized image. The optional sound field takes a local MP3 or WAV

| Field | Value |
| --- | --- |
| slug | Filename stem of up to 65 ASCII letters, digits, hyphens or underscores, beginning with a letter or digit |
| lang | en by default, or zh-Hans for Chinese controls |
| name, edition | Cover title and edition, up to 30 and 28 characters |
| accent | Optional six-digit hex color with a leading # |
| cover, coverAlt | Local image and its description |
| about | Two lines for the last page |
| chapters | Seven objects in reading order |
| notes | Four triples of heading, primary text and translation |
| sources | A nonempty list of source references and artwork credits, written to a separate manifest |

Each chapter has a title pair, a short guide heading, art and alt fields, a caption pair, three steps and optionally up to four translations. Place the main language first in all pairs and steps. The lang field sets interface labels only. Supply both texts explicitly

```json
{
  "title": ["Setup", "安装"],
  "guide": "Open the guide",
  "art": "setup.svg",
  "alt": "A folder containing the HTML guide",
  "caption": ["Open the HTML file", "打开 HTML 文件"],
  "steps": [
    ["Extract", "Unzip the folder", "解压文件夹"],
    ["Open", "Open Guide.html in a browser", "在浏览器中打开 Guide.html"],
    ["Choose", "Select a topic on the cover", "点击封面目录"]
  ],
  "translations": [["FR", "Ouvrir le guide"]]
}
```

This is one chapter. The repository includes a complete example in examples/product.json. Keep the primary title under 13 characters, guide at most 16 and caption at most 62. Check every spread after rendering. Long words and font differences can overflow even within character limits

[简体中文](format.zh-CN.md)
