/* 前沿追踪 · 数据入口
 * 所有数据模块都挂载到 window.FT。使用传统 <script> 加载,保证 file:// 直接双击 index.html 即可运行。
 *
 * 节点(version)字段约定:
 *   v      版本号/名称           (必填)
 *   d      发布时间 "YYYY-MM" 或 "YYYY-MM-DD"  (必填)
 *   t      核心定位/一句话亮点    (必填)
 *   hl     效果亮点(可选,字符串)
 *   feat   新增功能(可选,字符串数组)
 *   arch   架构/结构变化(可选)     ─┐ 只要出现 arch 或 train,节点即被视为
 *   train  训练方法(可选)          ─┘ “有技术披露的完整节点”,否则为“轻量节点”
 *   links  链接数组 [L(标签,url) | arx(arXiv编号)]
 *   note   备注(可选,如“报告未披露架构”)
 *
 * 严格原则:官方没有披露的内容不要写。轻量节点只写 v / d / t(可附官方发布公告链接)。
 */
(function () {
  const FT = (window.FT = window.FT || {});
  FT.meta = {
    title: "前沿追踪",
    // 数据整理截至 2026-12,涵盖 2025-12 至 2026-12 期间已核实的前沿模型发布。
    dataAsOf: "2026-12",
  };
  FT.categories = [
    {
      id: "llm",
      name: "通用对话与推理大模型",
      en: "General LLM & Reasoning",
      color: "#6c7bf0",
      desc: "以文本(及多模态输入)为主的通用基础模型,含推理型(o 系列、R1、k1.5、Thinking)。",
      rule: "按模型家族主线收录。仅编程专用的版本/产品放入「编程模型」;原生语音对话放入「实时语音」。",
    },
    {
      id: "coding",
      name: "编程 / Coding 模型",
      en: "Coding Models",
      color: "#2fb985",
      desc: "专用代码模型或明确以智能体编程为主打的发布线(Codex、Claude Code、Coder 系列等)。",
      rule: "与通用主线有重叠的版本(如 GLM-4.5)只在编程线保留编程相关节点,避免重复叙述。",
    },
    {
      id: "video",
      name: "视频生成模型",
      en: "Video Generation",
      color: "#ee7a5f",
      desc: "文生视频 / 图生视频 / 音画同步生成模型及其产品线。",
      rule: "闭源产品线多数无技术披露,仅保留节点;开源模型(Wan、MAGI-1、HunyuanVideo)有报告。",
    },
    {
      id: "image",
      name: "图像生成模型",
      en: "Image Generation",
      color: "#d9a441",
      desc: "文生图 / 图像编辑模型,含扩散、流匹配与自回归路线。",
      rule: "收录有代表性的基础模型线;纯 LoRA/社区微调不在范围。",
    },
    {
      id: "voice",
      name: "实时语音 / 原生多模态对话",
      en: "Realtime Voice & Omni",
      color: "#3fb6d6",
      desc: "端到端语音对话、全双工、原生音频输入输出的模型,与纯文本对话区分。",
      rule: "ASR→LLM→TTS 级联管线不收录;需为端到端或原生音频模型。",
    },
  ];
  FT.families = [];
  // 辅助函数,数据文件使用
  FT.L = (label, url) => ({ label, url });
  FT.arx = (id, label) => ({ label: label || "arXiv:" + id, url: "https://arxiv.org/abs/" + id });
  FT.add = (cat, list) => list.forEach((f) => FT.families.push(Object.assign({ cat }, f)));
})();
