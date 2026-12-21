<p align="center"><a href="README.zh-CN.md">简体中文</a>　·　<strong>日本語</strong>　·　<a href="README.md">English</a></p>

<p align="center"><a href="https://flapflops3.github.io/Paperfold/?lang=ja"><img src=".github/try-ja.svg" width="50%" alt="ブラウザで試し読み"></a><a href="https://github.com/Flapflops3/Paperfold/releases/download/v1.0.0/Paperfold-Skill.zip"><img src=".github/get-ja.svg" width="50%" alt="スキルを入手"></a></p>

[![Paperfold · 歩く蛇腹折りの説明書](.github/live-cover.svg)](https://flapflops3.github.io/Paperfold/?lang=ja)

<p align="center">製品のスクリーンショットから、折りたたみ式の図解マニュアルを作る Codex スキル</p>

<p align="center"><a href="https://flapflops3.github.io/Paperfold/?lang=ja"><img src="docs/demo.gif" width="100%" alt="蛇腹折りの説明書を 8 面に広げて裏返す様子"></a></p>

<p align="center"><a href="https://github.com/Flapflops3/Paperfold/raw/refs/heads/main/docs/Paperfold.html">オフライン HTML</a> · <a href="https://github.com/Flapflops3/Paperfold/releases/download/v1.0.0/Paperfold.pdf">PDF</a> · <a href="https://youtu.be/z8GkIXnMs3I">デモ動画</a></p>

<details>
<summary>マニュアルの構成</summary>

**Paperfold** は、図解入りの取扱説明書を作るための Codex エージェントとスキルです。製品のスクリーンショットやリリースノートを渡すと、テーマごとに見開きでまとめます。左のページには大きな図を、右のページには 3 ステップの操作手順を載せます

折り畳んだ状態では、紙の裏側にある文字や図が左右反転してうっすらと透けて見えます。透け具合は表紙が 3.1%、本文が 4.3% です。ページをめくると裏側の印刷も紙と一緒に動きます。印刷時と PDF 書き出し時には、この裏透けの効果が消えます

[デモ動画をダウンロード](https://github.com/Flapflops3/Paperfold/releases/download/v1.0.0/Paperfold-English.mp4) · [Self Coverflow に付属する説明書の作例](https://github.com/Flapflops3/Self-Coverflow/blob/main/docs/images/manual.jpg)

</details>

## サンプルをめくってみる

[オンラインで開き](https://flapflops3.github.io/Paperfold/?lang=ja)、紙を左右にドラッグしてページをめくります。下端をダブルクリックすると全体が開きます。HTML 版は Codex なしでオフラインでも読めます

| したいこと | 操作 |
| --- | --- |
| 読みたい項目を開く | 表紙の目次から見出しをクリック |
| ページをめくる | 左右にドラッグするか、左右の矢印キーを押す |
| 全体を広げる | ページ下部をダブルクリックするか、スペースキーを押す |
| 細部を見る | ホイールで拡大・縮小し、マウスの中ボタンを押しながらドラッグして移動 |
| 隣り合う 2 面を折り畳む | 2 面の間の折り目をクリック |
| 裏返す | 広げた状態で紙面を左右にドラッグ |
| 表紙に戻る | Home キーを押す |

![8 面に広げた説明書の裏側](docs/back.jpg)

## インストールと使い方

説明書の作成には Node.js 22.13 以降が必要です。レイアウトの自動チェックと PDF の書き出しには Chrome または Chromium を使います。Node.js の標準モジュールで動作するため、npm パッケージの追加は不要です

1. [Paperfold スキルの ZIP](https://github.com/Flapflops3/Paperfold/archive/refs/heads/main.zip) を、隠しフォルダーの `.agents` と `.codex` も含めてすべて展開します
2. このプロジェクトだけで使う場合は、Codex でそのフォルダーを信頼済みのプロジェクトとして開きます。複数のプロジェクトで使う場合は、そのフォルダーで `node install.mjs` を実行します。インストール先のどちらかに同名の項目があると、上書きせずに処理を中止します
3. 新しいセッションを始めて `$paperfold` でスキルを呼び出します。Codex に「説明書の作成を paperfold エージェントに任せてください」と頼むこともできます

既定では英語と簡体字中国語の順に併記します。日本語を先に載せたいときは、次のように指示できます

> $paperfold を使って、添付したスクリーンショットとリリースノートからクイックスタートガイドを作ってください。日本語を先に、英語をその後に載せて、オフラインで読める HTML、印刷用 PDF、編集用の元ファイルを用意してください

[エージェント定義](.codex/agents/paperfold.toml) には担当する作業が記載されています。[スキル](.agents/skills/paperfold/SKILL.md) には執筆手順、レンダラー、検証スクリプトが含まれます。個人用インストーラーがホームフォルダーに追加するのは、このエージェント定義とスキルフォルダーの 2 点です。アンインストールする場合は、変更した内容をバックアップしてから、この 2 点を削除します

## サンプルを生成する

展開したフォルダーで実行します

```sh
node .agents/skills/paperfold/scripts/build.mjs examples/product.json out
node .agents/skills/paperfold/scripts/review.mjs out/Paperfold.html out/review --pdf
```

`out/Paperfold.html` をブラウザで開き、ページめくりや折り畳み、拡大・縮小を試してください。`out/review` には確認用の画像と、正方形のページで構成された全 16 ページの PDF が保存されます。ブラウザが見つからない場合は、環境変数 `CHROME_PATH` にブラウザの実行ファイルのパスを指定します

自分の製品の説明書を作るには、[examples](examples) を新しいフォルダーにコピーし、[入力項目の説明（英語）](.agents/skills/paperfold/references/format.md) または [簡体字中国語版](.agents/skills/paperfold/references/format.zh-CN.md) を参照して [product.json](examples/product.json) を編集します。サンプルの図は自分の素材に差し替え、作者のサインは削除してください。出力先には毎回新しいフォルダーを使い、共有前に出典一覧に個人情報が含まれていないか確認します

不具合を報告する際は、OS、ブラウザ、Node.js のバージョンと、個人情報を取り除いた再現用のサンプルを添えてください

© 2026 Flapflops3 · Paperfold Skill · All rights reserved · [権利とクレジット](NOTICE.md)

<p align="right"><a href="https://github.com/Flapflops3"><img src="docs/signature.png" width="128" alt="Flapflops"></a></p>
