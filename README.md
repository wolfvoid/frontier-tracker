# 前沿追踪 · Frontier Tracker

追踪全球最前沿基础模型、效果亮点与完整发布时间线的交互式可视化项目。纯静态、零依赖、白底竖向时间线设计、数据与界面分离。

## 本地打开

直接双击 `index.html`（或技术词典页 `glossary.html`）即可（使用传统 `<script>`，`file://` 下可运行）。也可以：

```sh
python3 -m http.server 8000   # 然后访问 http://localhost:8000
```

## 界面与功能

- **白底极简编辑风格**：纯白主画布与克制层级，按大类自动派生可读强调色；顶栏展示当前数据截止版本（`2026-12`），并提供主时间线与 **技术词典（`glossary.html`）** 的直达切换。
- **竖向 SVG 家族时间线**：
  - 时间自上而下纵向流淌，自适应防碰撞排布确保密集发布月绝不重叠。
  - 支持 **最新在上 / 时间正序** 切换，以及 **全部节点 / 仅看有技术披露** 筛选。
  - 自动默认选中当前家族的 **最前沿** 节点并在右栏展开详细技术卡片；支持 `↑` `↓` 键在节点间上下移动。
  - 节点两种形态：**实心点** = 有技术披露的完整节点（含架构/训练方法）；**空心点** = 无公开技术披露，仅保留版本、时间与简要定位。
  - 若节点为某项前沿技术的首发源头，卡片上自动标出 `首发 <术语>` 微徽章；右栏详情卡片展示 **关联技术词条与首次出处** 并可直达词典档案。
- **竖向大类图谱**：同一大类下所有家族以纵向泳道并排对齐，支持顶部表头与左侧年份刻度粘性固定，点击节点看详情、点击列头直达家族时间线。
- **前沿对比**：并排对比最多 4 个版本（默认当前大类最新发布的 4 个前沿版本；详情卡片可把任意历史版本加入对比）。
- **全局搜索与技术出处置顶**：按 `/` 聚焦，输入技术关键词（如 `GRPO`、`MoE`、`Hybrid Linear Attention`、`Loop Transformer`、`mHC`、`Engram`、`Gated DeltaNet`）时，结果列表顶部优先显示 **技术出处 · 首次提出**（首次提出年份、论文/工作与机构）并支持一键直达 `glossary.html#<id>`；下方同步检索模型家族与版本节点。
- **前沿技术词典与出处（`glossary.html`）**：
  - 独立白底竖向时间线页面，涵盖 **5 大技术领域、50 个技术词条（含 29 个 2025–2026 新兴术语与 21 个经典基石技术）**。
  - 支持按 **最新提出在上 / 经典溯源正序 / 按领域分组** 排序，支持筛选 **全部术语 / 仅看 2025–26 新术语** 与实时关键词过滤。
  - 右侧溯源档案完整展示 **首次提出出处**（时间、机构/作者、首发论文/工作）、**核心定义**、**原理解析**、**技术演进脉络** 与 **代表应用模型**，支持双向点击跳转回主时间线对应版本节点。

## 分类体系（5 大类 · 51 个家族 · 390 个版本节点）

| 大类 | 家族清单 |
|---|---|
| 通用对话与推理大模型 | GPT/o、Claude、Gemini、DeepSeek、GLM、Kimi、Qwen、Llama、Grok、Mistral、MiniMax、Seed/豆包、Tencent Hy 混元 |
| 编程 / Coding | Codex/GPT 编程线、Claude 编程线/Claude Code、DeepSeek-Coder、Qwen-Coder、MiMo、GLM Coding/CodeGeeX、Code Llama、Codestral/Devstral、Google 编程线 |
| 视频生成 | Sora、Veo、Kling 可灵、Seedance/Seaweed、MAGI(SandAI)、Wan 通义万相、Runway Gen、Vidu、Hailuo 海螺、HunyuanVideo、FLUX 3 Video、PixVerse 爱诗科技 |
| 图像生成 | DALL·E/GPT Image、Seedream、Imagen/Nano Banana、Midjourney、FLUX、Stable Diffusion、Ideogram、Recraft、Qwen-Image、MiniMax H3-Image |
| 实时语音 / 原生多模态 | GPT-4o Voice/Realtime、Gemini Live、Moshi/Hibiki、Qwen-Audio/Qwen-Omni、GLM-4-Voice、Step-Audio、MiniCPM-o |

边界规则见 `js/data/meta.js` 中各大类的 `rule`。

## 目录结构

```
index.html            模型时间线入口页面（默认白底 + 数据截至标识 + 技术出处搜索）
glossary.html         前沿技术词典与出处独立页面
css/style.css         统一样式（白底编辑风格、竖向时间线、词典档案与响应式抽屉）
js/app.js             主页面逻辑（竖向 SVG 主轴绘制、状态、搜索出处置顶、对比）
js/glossary.js        技术词典页逻辑（竖向词条轴、领域筛选、演进脉络与双向深链）
js/data/meta.js       数据入口：大类定义、字段约定、辅助函数、数据截止时间
js/data/llm.js        通用对话与推理大模型
js/data/coding.js     编程模型
js/data/video.js      视频生成模型
js/data/image.js      图像生成模型
js/data/voice.js      实时语音 / 原生多模态
js/data/glossary.js   前沿技术词典数据（经典基石与 2025–2026 新术语出处）
```

## 追加新版本 / 新模型

**新版本**：在对应文件中找到家族的 `versions` 数组，追加一项（顺序无关，界面按日期排序，日期最新者自动标为“最前沿”）：

```js
{ v: "GPT-7", d: "2027-03-01", t: "一句话定位",
  hl: "效果亮点（可选）",
  feat: ["新增功能 1", "新增功能 2"],
  arch: "架构/结构变化（仅在官方披露时填写）",
  train: "训练方法（仅在官方披露时填写）",
  links: [arx("2701.00000"), L("官方博客", "https://…")] }
```

**披露规则**：只要填写了 `arch` 或 `train`，节点即显示为“完整节点”；否则为“轻量节点”，界面会标注“无公开技术披露”。**没有官方披露就只写 `v` / `d` / `t`，不要编造细节或链接**；若报告存在但刻意不披露某项，在对应字段写明或用 `note` 说明。非 http(s) 链接会被忽略。

**新模型家族**：在对应数据文件的 `add("<大类id>", [...])` 数组中新增：`{ id, name, org, desc, versions: [...] }`。`id` 需全局唯一。新大类则在 `meta.js` 的 `categories` 中新增并新建数据文件、在 `index.html` 中引入。

## 数据说明与核对

- 数据整理截至 **2026-12**（最新发布节点 **2026-12-24**），涵盖 **5 大类、51 个模型家族、390 个版本节点**（其中 **132 个**有公开技术披露，**258 个**轻量节点），新增 2026 年 12 月中下旬发布（GPT-6.3 Astra / GPT-6.2 Cyber / GPT-Ada、Claude Opus 5.6 / Sonnet 5.6、Gemini Helium、DeepSeek-V4.1-Flash-1214、GLM-5.4 开源权重、Kimi K3.2 Flash、Mistral 5 Preview、Tencent Hy4.1 Flash、Kling 4.5 Preview、Seedance 2.6、HappyWan、Vidu S3、PixVerse V7、Nano Banana 3、Midjourney V9、Ideogram 4.6 dev、GPT-Live-1.2、MiniCPM-o 5.5）及历史补录 MiniMax-01。
- 全部历史节点深链接（含 `origin/main` 既有 `minimax::0–7` 与全部词典 `glossary.html#<id>`）均保持兼容不变。
- 技术词典收录 **5 大领域、50 个技术词条**（含 29 个 2025–2026 前沿术语），关联 **122 处模型节点** 与 **97 条演进脉络节点**，全部交叉引用均通过自动化一致性校验。
- 全部 **121 篇 arXiv 论文** 已核对 arXiv API；全部 **214 个官方/开源链接** 均实测可达（Midjourney 官方文档站拦截自动抓取，V9 未挂外链）。
- 部分闭源或未公开具体发布日的产品版本日期保留为月份精度（`YYYY-MM`）。
