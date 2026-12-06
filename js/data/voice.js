(function () {
  const { L, arx, add } = window.FT;
  add("voice", [
    {
      id: "openai-realtime", name: "GPT-4o Voice / Realtime", org: "OpenAI",
      desc: "原生音频的端到端语音对话与 Realtime API。",
      versions: [
        { v: "GPT-4o 语音", d: "2024-05-13", t: "端到端处理音频,平均约 320ms 响应",
          arch: "官方称单一模型端到端处理文本、视觉与音频;此前 Voice Mode 为 ASR→GPT→TTS 三段管线,延迟 2.8–5.4 秒。",
          links: [L("发布博客", "https://openai.com/index/hello-gpt-4o/")] },
        { v: "Advanced Voice Mode", d: "2024-09-24", t: "ChatGPT 付费用户开始获得高级语音" },
        { v: "Realtime API", d: "2024-10-01", t: "面向开发者的低延迟语音到语音 API" },
        { v: "gpt-realtime", d: "2025-08-28", t: "Realtime API 正式可用,支持 SIP、MCP 与图像输入" },
      ],
    },
    {
      id: "gemini-live", name: "Gemini Live / Native Audio", org: "Google DeepMind",
      desc: "Gemini 的实时语音与原生音频输出。",
      versions: [
        { v: "Gemini Live", d: "2024-08-13", t: "手机端自然语音对话" },
        { v: "Multimodal Live API", d: "2024-12-11", t: "随 Gemini 2.0 Flash,实时音视频流式交互" },
        { v: "Gemini 2.5 Native Audio", d: "2025-05-20", t: "原生音频对话与情感化语音输出" },
      ],
    },
    {
      id: "moshi", name: "Moshi", org: "Kyutai",
      desc: "首个开源的全双工实时语音对话基础模型之一。",
      versions: [
        { v: "Moshi", d: "2024-07-03", t: "全双工语音对话,理论延迟 160ms",
          arch: "以 7B 文本模型 Helium 为主干,配合 Mimi 神经音频编解码器;同时建模用户与自身两路音频流,并以文本“内心独白”前缀提升语言质量。",
          links: [arx("2410.00037", "论文 arXiv:2410.00037")] },
      ],
    },
    {
      id: "qwen-omni", name: "Qwen-Audio / Qwen-Omni", org: "阿里巴巴 通义千问",
      desc: "端到端同时处理文本、图像、音频、视频,并流式输出文本与语音。",
      versions: [
        { v: "Qwen2-Audio", d: "2024-08-09", t: "语音聊天与音频分析两种交互模式",
          links: [arx("2407.10759", "论文 arXiv:2407.10759")], arch: "音频编码器接入 Qwen 语言模型;面向音频理解与语音对话。" },
        { v: "Qwen2.5-Omni", d: "2025-03-26", t: "Thinker-Talker 架构的端到端多模态模型",
          arch: "Thinker 负责理解与文本生成,Talker 负责流式语音生成;TMRoPE 时间对齐位置编码;块式流式处理。",
          links: [arx("2503.20215", "技术报告 arXiv:2503.20215")] },
        { v: "Qwen3-Omni", d: "2025-09-22", t: "MoE 化的 Thinker-Talker,更低首包延迟",
          arch: "Thinker-Talker MoE 架构,自研音频编码器;报告给出端到端首包延迟的实测数值。",
          links: [arx("2509.17765", "技术报告 arXiv:2509.17765")] },
      ],
    },
    {
      id: "glm-voice", name: "GLM-4-Voice", org: "智谱 Z.ai",
      desc: "端到端中英语音对话模型。",
      versions: [
        { v: "GLM-4-Voice", d: "2024-10-25", t: "9B 端到端中英语音对话模型",
          arch: "基于 GLM-4-9B,配合 12.5Hz 单码本语音 tokenizer,实现语音 token 与文本交错建模。",
          links: [arx("2412.02612", "论文 arXiv:2412.02612")] },
      ],
    },
  ]);
})();
