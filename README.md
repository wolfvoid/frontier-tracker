# 前沿追踪 · Frontier Tracker

追踪全球最前沿基础模型、效果亮点与完整发布时间线的交互式可视化项目。纯静态、零依赖、白底竖向时间线设计、数据与界面分离。

## 本地打开

直接双击 `index.html` 即可（使用传统 `<script>`，`file://` 下可运行）。也可以：

```sh
python3 -m http.server 8000   # 然后访问 http://localhost:8000
```

## 界面与功能

- **白底极简编辑风格**：纯白主画布与克制层级，按大类自动派生可读强调色；顶栏展示当前数据截止版本（`2026-12`）。
- **竖向 SVG 家族时间线**：
  - 时间自上而下纵向流淌，自适应防碰撞排布确保密集发布月绝不重叠。
  - 支持 **最新在上 / 时间正序** 切换，以及 **全部节点 / 仅看有技术披露** 筛选。
  - 自动默认选中当前家族的 **最前沿** 节点并在右栏展开详细技术卡片；支持 `↑` `↓` 键在节点间上下移动。
  - 节点两种形态：**实心点** = 有技术披露的完整节点（含架构/训练方法）；**空心点** = 无公开技术披露，仅保留版本、时间与简要定位。
- **竖向大类图谱**：同一大类下所有家族以纵向泳道并排对齐，支持顶部表头与左侧年份刻度粘性固定，点击节点看详情、点击列头直达家族时间线。
- **前沿对比**：并排对比最多 4 个版本（默认当前大类最新发布的 4 个前沿版本；详情卡片可把任意历史版本加入对比）。
- **全局搜索**：按 `/` 聚焦，实时检索模型家族、版本号、机构及技术描述；URL hash 同步当前视图与筛选状态。

## 分类体系（5 大类 · 49 个家族 · 305 个版本节点）

| 大类 | 家族清单 |
|---|---|
| 通用对话与推理大模型 | GPT/o、Claude、Gemini、DeepSeek、GLM、Kimi、Qwen、Llama、Grok、Mistral、MiniMax、Seed/豆包 |
| 编程 / Coding | Codex/GPT 编程线、Claude 编程线/Claude Code、DeepSeek-Coder、Qwen-Coder、MiMo、GLM Coding/CodeGeeX、Code Llama、Codestral/Devstral、Google 编程线 |
| 视频生成 | Sora、Veo、Kling 可灵、Seedance/Seaweed、MAGI(SandAI)、Wan 通义万相、Runway Gen、Vidu、Hailuo 海螺、HunyuanVideo、FLUX 3 Video |
| 图像生成 | DALL·E/GPT Image、Seedream、Imagen/Nano Banana、Midjourney、FLUX、Stable Diffusion、Ideogram、Recraft、Qwen-Image、MiniMax H3-Image |
| 实时语音 / 原生多模态 | GPT-4o Voice/Realtime、Gemini Live、Moshi/Hibiki、Qwen-Audio/Qwen-Omni、GLM-4-Voice、Step-Audio、MiniCPM-o |

边界规则见 `js/data/meta.js` 中各大类的 `rule`。

## 目录结构

```
index.html          入口页面（默认白底 + 数据截至标识）
css/style.css       样式（白底编辑风格、竖向时间线与响应式抽屉）
js/app.js           界面逻辑（竖向 SVG 主轴绘制、状态、搜索、对比）
js/data/meta.js     数据入口：大类定义、字段约定、辅助函数、数据截止时间
js/data/llm.js      通用对话与推理大模型
js/data/coding.js   编程模型
js/data/video.js    视频生成模型
js/data/image.js    图像生成模型
js/data/voice.js    实时语音 / 原生多模态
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

- 数据整理截至 **2026-12**，涵盖 5 大类、49 个模型家族、305 个版本节点（其中 112 个有公开技术披露，193 个轻量节点）。
- 全部 85 个 arXiv 链接已通过 arXiv API 逐一核对论文标题；全部 119 个官方/开源链接已验证返回 HTTP 200。
- 部分闭源或未公开具体发布日的产品版本日期保留为月份精度（`YYYY-MM`）。
