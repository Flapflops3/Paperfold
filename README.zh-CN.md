<p align="center"><strong>简体中文</strong>　·　<a href="README.ja.md">日本語</a>　·　<a href="README.md">English</a></p>

<p align="center"><a href="https://flapflops3.github.io/Paperfold/?lang=zh"><img src=".github/try-zh.svg" width="50%" alt="在线翻阅说明书"></a><a href="https://github.com/Flapflops3/Paperfold/releases/download/v1.0.0/Paperfold-Skill.zip"><img src=".github/get-zh.svg" width="50%" alt="下载技能包"></a></p>

[![Paperfold 折页说明书](.github/live-cover.svg)](https://flapflops3.github.io/Paperfold/?lang=zh)

<p align="center">用 Codex 把产品截图做成能翻阅、能铺开的图文说明书</p>

<p align="center"><a href="https://flapflops3.github.io/Paperfold/?lang=zh"><img src="docs/demo.gif" width="100%" alt="展开并翻转八格折页"></a></p>

<p align="center"><a href="https://github.com/Flapflops3/Paperfold/raw/refs/heads/main/docs/Paperfold.html">离线 HTML</a> · <a href="https://github.com/Flapflops3/Paperfold/releases/download/v1.0.0/Paperfold.pdf">PDF 样册</a></p>

<details>
<summary>说明书细节</summary>

**Paperfold 折页说明书** 是一套在 Codex 中制作产品说明书的 Agent 和技能。每个栏目占一组对页，左页展示插图，右页分三步讲清操作。默认英文在前，简体中文在后

折叠状态下，纸背的图文会按实际位置镜像透出。封面透印 3.1%，内页 4.3%，翻动时跟随纸面，打印和导出 PDF 时自动隐藏

[在 YouTube 观看英文演示](https://youtu.be/z8GkIXnMs3I) · [下载演示 MP4](https://github.com/Flapflops3/Paperfold/releases/download/v1.0.0/Paperfold-English.mp4) · [查看唱片架随附的折页](https://github.com/Flapflops3/Self-Coverflow/blob/main/docs/images/manual.jpg)

</details>

## 先翻一翻

[打开在线样册](https://flapflops3.github.io/Paperfold/?lang=zh)，左右拖动翻页，双击页脚铺开。也可以下载单文件 HTML 离线阅读，无需安装 Codex

| 操作 | 用法 |
| --- | --- |
| 进入栏目 | 单击封面目录 |
| 翻页 | 横向拖动或按左右方向键 |
| 铺开 | 双击页脚或按空格键 |
| 查看局部 | 滚轮缩放，按住中键平移 |
| 折叠 | 单击相邻两页之间的折痕 |
| 翻面 | 铺开后横向拖动纸面 |
| 返回封面 | 按 Home 键 |

![八格折页背面](docs/back.jpg)

## 安装与使用

生成手册需要 Node.js 22.13 或更新版本，自动检查与导出 PDF 需要 Chrome 或 Chromium，无需安装 npm 依赖

1. 完整解压 [Paperfold 技能包](https://github.com/Flapflops3/Paperfold/archive/refs/heads/main.zip)，保留隐藏目录 .agents 和 .codex
2. 仅在当前项目使用时，将解压目录作为受信任项目在 Codex 中打开。希望跨项目使用时，在解压目录运行 `node install.mjs`，任一安装位置已有同名内容时会停止
3. 开启新对话，用 `$paperfold` 调用技能，或明确要求 Codex 将任务交给 paperfold 这个 Agent

> 请用 $paperfold 根据随附的截图和版本说明制作一本快速入门手册。英文在前，简体中文在后，交付离线交互网页、可打印 PDF 和可编辑源文件

[Agent 定义](.codex/agents/paperfold.toml) 负责描述任务，[技能目录](.agents/skills/paperfold/SKILL.md) 包含编写方法、渲染程序和检查脚本。个人安装只在用户主目录添加这两项，卸载前请备份改动，再移除这两项

## 生成样册

在解压目录运行

```sh
node .agents/skills/paperfold/scripts/build.mjs examples/product.json out
node .agents/skills/paperfold/scripts/review.mjs out/Paperfold.html out/review --pdf
```

打开 `out/Paperfold.html` 检查交互，逐页截图和 16 页 PDF 位于 `out/review`。PDF 为单独的方页，折叠与缩放保留在网页中。找不到浏览器时，将环境变量 `CHROME_PATH` 指向浏览器可执行文件

制作其他产品的说明书时，复制 [examples](examples)，按[字段说明](.agents/skills/paperfold/references/format.zh-CN.md) 编辑 [product.json](examples/product.json)，替换样图并移除作者签名。每次生成使用新的输出目录，分享前检查来源清单是否包含私人信息

反馈问题时请附操作系统、浏览器、Node 版本和移除个人信息的示例

© 2026 Flapflops3 · Paperfold 技能包 · 保留所有权利 · [权利与署名](NOTICE.md)

<p align="right"><a href="https://github.com/Flapflops3"><img src="docs/signature.png" width="128" alt="Flapflops"></a></p>
