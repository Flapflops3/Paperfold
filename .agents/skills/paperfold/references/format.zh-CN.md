# 产品资料格式

UTF-8 JSON。封面和各图均用相对于 product.json 的路径。图片可用 PNG、JPG、WebP 或仅含内嵌几何和文字的静态 SVG。文件必须在产品目录内，不允许网页脚本或外部资源。可选 sound 为本地 MP3 或 WAV 短音效，signature 为经授权的署名图片。两者不用时省略字段。原始图片建议控制在每张 1 MB 内

下面展示一个章节和一条附记的结构。实际应写满 7 个不同章节和 4 条附记，便于完成单行八格双面风琴折。sources 供核对使用，输出为独立文件

```json
{
  "slug":"Example-Guide",
  "name":"示例产品",
  "edition":"入门指南 / 01",
  "accent":"#202125",
  "cover":"media/cover.png",
  "coverAlt":"产品正面",
  "about":["版本与日期","Edition and date"],
  "chapters":[{
    "title":["第一步","First steps"],
    "guide":"打开手册",
    "art":"media/start.png",
    "alt":"目录条目与相应图示",
    "caption":["点目录打开一栏","Select a topic"],
    "steps":[["找到封面","打开本地文件","Open the local file"],["选一栏","点击栏目名称","Select a topic"],["确认位置","核对页眉编号","Check the chapter number"]],
    "translations":[["日本語","目次を開く"],["FR","Ouvrir le sommaire"]]
  }],
  "notes":[["阅读","打开 HTML 查看交互版","Open the HTML file for interaction"]],
  "sources":["资料文件名、版本、页码或来源地址、插图来源与授权说明"]
}
```

slug 为英文文件名主体，可用数字、连字符和下划线。封面名优先 18 个拉丁字母或 9 个汉字以内。title 用简短栏目名，推荐中文 2 至 5 字，英文 1 至 3 词。guide 是右页标题。steps 每项为短标题、主语言动作、译文，避免连续三句都写成多行。translations 可省略或给 1 至 4 组语种和短句。附记可放支持、兼容、限制、版本。只有对应来源明确才填写联系信息

设备可按认识部件、准备、连接、基本操作、进阶、清洁、排查组织。软件可按安装、首次打开、账号、核心任务、快捷操作、导出、排查组织。自由调整以符合实际产品
默认英文在前、简体中文在后。使用上面的中文优先样式时，请在顶层加上字段 lang 并设为 zh-Hans，正文需要自行按目标语言顺序填写
