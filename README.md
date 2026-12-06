# 前沿追踪 · Frontier Tracker

追踪全球最前沿基础模型、效果亮点与完整发布时间线的交互式可视化项目。纯静态、零依赖、数据与界面分离。

## 本地打开

直接双击 `index.html` 即可(使用传统 `<script>`,`file://` 下可运行)。也可以:

```sh
python3 -m http.server 8000   # 然后访问 http://localhost:8000
```

## 功能

- **家族时间线**:选择模型家族,查看从初代到当前最前沿版本的 SVG 时间线;可缩放、适应宽度,`← →` 在节点间移动。
- **大类图谱**:同一大类下所有家族的泳道总览,一眼看清发布节奏。
- **前沿对比**:并排对比最多 4 个版本(默认各家族最前沿版本;详情卡片可加入任意版本)。
- **搜索**:按 `/` 聚焦,检索家族、版本、机构及技术描述。
- **节点两种形态**:实心点 = 有技术披露的完整节点(含架构/训练方法);空心点 = 无公开技术披露,仅保留版本、时间与简要定位。
- 明暗主题切换;URL hash 保存当前视图,可分享链接。

## 分类体系

| 大类 | 说明 |
|---|---|
| 通用对话与推理大模型 | GPT/o、Claude、Gemini、DeepSeek、GLM、Kimi、Qwen、Llama、Grok、Mistral |
| 编程 / Coding | Codex、Claude Code、DeepSeek-Coder、Qwen-Coder、MiMo、GLM Coding/CodeGeeX、Code Llama、Codestral/Devstral、Google AlphaCode/Gemini |
| 视频生成 | Sora、Veo、Kling、Seedance、MAGI(SandAI)、Wan、Runway、Vidu、Hailuo、HunyuanVideo |
| 图像生成 | DALL·E/GPT Image、Seedream、Imagen/Nano Banana、Midjourney、FLUX、Stable Diffusion、Ideogram、Recraft、Qwen-Image |
| 实时语音 / 原生多模态 | GPT-4o Voice/Realtime、Gemini Live、Moshi、Qwen-Omni、GLM-4-Voice |

边界规则见 `js/data/meta.js` 中各大类的 `rule`。

## 目录结构

```
index.html          入口页面
css/style.css       样式(含明暗主题变量)
js/app.js           界面逻辑(状态、SVG 渲染、搜索、对比)
js/data/meta.js     数据入口:大类定义、字段约定、辅助函数、数据截止时间
js/data/llm.js      通用对话与推理大模型
js/data/coding.js   编程模型
js/data/video.js    视频生成模型
js/data/image.js    图像生成模型
js/data/voice.js    实时语音 / 原生多模态
```

## 追加新版本 / 新模型

**新版本**:在对应文件中找到家族的 `versions` 数组,追加一项(顺序无关,界面按日期排序,日期最新者自动标为“最前沿”):

```js
{ v: "GPT-6", d: "2026-03-01", t: "一句话定位",
  hl: "效果亮点(可选)",
  feat: ["新增功能 1", "新增功能 2"],
  arch: "架构/结构变化(仅在官方披露时填写)",
  train: "训练方法(仅在官方披露时填写)",
  links: [arx("2601.00000"), L("官方博客", "https://…")] }
```

**披露规则**:只要填写了 `arch` 或 `train`,节点即显示为“完整节点”;否则为“轻量节点”,界面会标注“无公开技术披露”。**没有官方披露就只写 `v` / `d` / `t`,不要编造细节或链接**;若报告存在但刻意不披露某项,在对应字段写明或用 `note` 说明。非 http(s) 链接会被忽略。

**新模型家族**:在对应数据文件的 `add("<大类id>", [...])` 数组中新增:`{ id, name, org, desc, versions: [...] }`。`id` 需全局唯一。新大类则在 `meta.js` 的 `categories` 中新增并新建数据文件、在 `index.html` 中引入。

## 数据说明与核对

- 数据整理依据截至 **2025-12** 的知识,2026 年之后发布的版本需自行追加并对照官方来源核对。
- 全部 arXiv 链接已核对标题;其他官方链接已确认可访问(HTTP 200)。部分轻量节点的发布日期为月份级精度(`YYYY-MM`)。
- 厂商后续可能调整页面地址,发现失效请直接修改数据文件。
