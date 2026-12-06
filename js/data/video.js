(function () {
  const { L, arx, add } = window.FT;
  add("video", [
    {
      id: "sora", name: "Sora", org: "OpenAI",
      desc: "把视频生成定义为“世界模拟器”的路线。",
      versions: [
        { v: "Sora(预览)", d: "2024-02-15", t: "一分钟长视频,时空 patch 上的扩散 Transformer",
          arch: "扩散 Transformer,作用于视频压缩到潜空间后的时空 patch;支持可变分辨率、时长与宽高比。",
          train: "视频与图像联合训练;采用类似 DALL·E 3 的重字幕(re-captioning)提升文本对齐。",
          links: [L("技术报告", "https://openai.com/index/video-generation-models-as-world-simulators/")] },
        { v: "Sora(公开版)", d: "2024-12-09", t: "sora.com 向用户开放,最长 20 秒 1080p" },
        { v: "Sora 2", d: "2025-09-30", t: "同步音频、更强物理一致性,并推出独立应用",
          links: [L("发布公告", "https://openai.com/index/sora-2/")] },
      ],
    },
    {
      id: "veo", name: "Veo", org: "Google DeepMind",
      desc: "Google 的视频生成线,从 Veo 3 起原生生成音频。",
      versions: [
        { v: "Veo", d: "2024-05-14", t: "I/O 发布,1080p、可超过一分钟" },
        { v: "Veo 2", d: "2024-12-16", t: "最高 4K,更真实的物理与镜头语言" },
        { v: "Veo 3", d: "2025-05-20", t: "原生同步生成对白、音效与音乐" },
        { v: "Veo 3.1", d: "2025-10-15", t: "参考图、首尾帧控制与场景延展" },
      ],
    },
    {
      id: "kling", name: "Kling 可灵", org: "快手 Kuaishou",
      desc: "快手的视频生成线,迭代节奏密集。",
      versions: [
        { v: "Kling 1.0", d: "2024-06-06", t: "首发,可生成约 2 分钟 1080p 视频(官方宣称)" },
        { v: "Kling 1.5", d: "2024-09-19", t: "1080p 与画质、运动幅度提升" },
        { v: "Kling 1.6", d: "2024-12", t: "提示遵循与画面一致性提升" },
        { v: "Kling 2.0", d: "2025-04-15", t: "新一代主模型,并发布图像模型 KOLORS 2.0" },
        { v: "Kling 2.1", d: "2025-05-29", t: "标准 / 高品质档位,成本与速度优化" },
        { v: "Kling 2.5 Turbo", d: "2025-09-23", t: "更强的文本遵循与动态表现,价格下调" },
        { v: "Kling 2.6", d: "2025-12", t: "加入音画同步生成能力" },
      ],
    },
    {
      id: "seedance", name: "Seedance / Seaweed", org: "字节跳动 ByteDance",
      desc: "字节(豆包/即梦)视频生成线,有较完整的公开技术报告。",
      versions: [
        { v: "PixelDance", d: "2023-11", t: "字节早期视频扩散模型,以首/尾帧图像与文本为条件生成高动态视频",
          arch: "在扩散模型中引入图像指令(首帧、尾帧)与文本共同作为条件。",
          links: [arx("2311.10982", "论文 arXiv:2311.10982")] },
        { v: "Seaweed-7B", d: "2025-04", t: "7B 参数、低成本训练的视频基础模型",
          hl: "论文披露约 66.5 万 H100 GPU 小时的训练预算,效果媲美更大模型。",
          arch: "7B 参数的视频扩散基础模型;论文重点是低成本训练配方(数据、模型设计、训练策略)。",
          links: [arx("2504.08685", "论文 arXiv:2504.08685")] },
        { v: "Seedance 1.0", d: "2025-06-11", t: "原生多镜头叙事、精确指令遵循,生成速度快",
          arch: "解耦的时空层、交错式多模态位置编码的扩散 Transformer。",
          train: "多阶段后训练含 SFT 与视频专用 RLHF;并通过蒸馏加速推理。",
          links: [arx("2506.09113", "技术报告 arXiv:2506.09113")] },
        { v: "Seedance 1.5 Pro", d: "2025-12", t: "音画同步生成的新版本" },
      ],
    },
    {
      id: "magi", name: "MAGI", org: "SandAI",
      desc: "SandAI 的自回归视频生成模型,开源。",
      versions: [
        { v: "MAGI-1", d: "2025-04-21", t: "按块(chunk)自回归去噪的视频生成,支持流式与长视频延展",
          arch: "自回归视频生成:按固定帧数的 chunk 逐块去噪,块内并行、块间因果;Transformer 式 VAE 压缩;开放 24B 与 4.5B 规模。",
          train: "块级流匹配(flow matching)训练,并使用蒸馏加速。",
          links: [arx("2505.13211", "技术报告 arXiv:2505.13211")] },
      ],
    },
    {
      id: "wan", name: "Wan 通义万相", org: "阿里巴巴",
      desc: "阿里开源的视频生成线,开源社区使用最广的视频基座之一。",
      versions: [
        { v: "Wan2.1", d: "2025-02-25", t: "开源视频基础模型,1.3B 与 14B",
          arch: "扩散 Transformer + 流匹配;T5 文本编码器;因果 3D VAE(Wan-VAE)。",
          links: [arx("2503.20314", "技术报告 arXiv:2503.20314")] },
        { v: "Wan2.2", d: "2025-07-28", t: "首个视频扩散 MoE:高噪与低噪专家分工",
          arch: "MoE 视频扩散:高噪声专家负责布局、低噪声专家负责细节,按信噪比切换;另有 5B 的高压缩 VAE 混合文图生视频版本。",
          links: [L("GitHub", "https://github.com/Wan-Video/Wan2.2")] },
        { v: "Wan2.5(预览)", d: "2025-09-24", t: "原生音画同步生成" },
      ],
    },
    {
      id: "runway", name: "Runway Gen", org: "Runway",
      desc: "最早商业化的视频生成产品线。",
      versions: [
        { v: "Gen-1", d: "2023-02", t: "视频到视频的结构与内容引导生成",
          arch: "潜在视频扩散模型,以深度结构信息与 CLIP 内容表示共同条件化。",
          links: [arx("2302.03011", "论文 arXiv:2302.03011")] },
        { v: "Gen-2", d: "2023-06", t: "首批商业可用的文生视频之一" },
        { v: "Gen-3 Alpha", d: "2024-06-17", t: "画质、一致性与运动控制显著提升" },
        { v: "Gen-4", d: "2025-03-31", t: "参考图驱动的角色与场景一致性" },
        { v: "Aleph", d: "2025-07", t: "上下文视频编辑模型" },
        { v: "Gen-4.5", d: "2025-12", t: "Gen-4 之后的画质与物理表现升级" },
      ],
    },
    {
      id: "vidu", name: "Vidu", org: "生数科技 Shengshu",
      desc: "基于 U-ViT 架构的国产视频模型。",
      versions: [
        { v: "Vidu(预览)", d: "2024-04-27", t: "16 秒 1080p 视频生成",
          arch: "基于 U-ViT 的扩散 Transformer 视频架构。",
          links: [arx("2405.04233", "论文 arXiv:2405.04233")] },
        { v: "Vidu 1.5", d: "2024-11", t: "多主体一致性与理解能力提升" },
        { v: "Vidu 2.0", d: "2025-01", t: "生成速度与参考生视频提升" },
        { v: "Vidu Q1", d: "2025-04", t: "画质与可控性提升,支持首尾帧" },
        { v: "Vidu Q2", d: "2025-09", t: "更强的表情与运镜表现" },
      ],
    },
    {
      id: "hailuo", name: "Hailuo 海螺", org: "MiniMax",
      desc: "MiniMax 视频生成线,以动作与物理表现著称。",
      versions: [
        { v: "video-01 (Hailuo)", d: "2024-08-31", t: "首个视频模型,快速出圈" },
        { v: "Hailuo 02", d: "2025-06-18", t: "原生 1080p,官方强调更强的指令遵循与物理模拟" },
        { v: "Hailuo 2.3", d: "2025-10-28", t: "动作与风格表现提升" },
      ],
    },
    {
      id: "hunyuan-video", name: "HunyuanVideo", org: "腾讯混元",
      desc: "腾讯开源视频生成线。",
      versions: [
        { v: "HunyuanVideo", d: "2024-12-03", t: "130 亿参数开源视频生成模型",
          arch: "双流到单流的混合 Transformer;多模态大语言模型作为文本编码器;3D VAE;流匹配训练。",
          links: [arx("2412.03603", "技术报告 arXiv:2412.03603")] },
        { v: "HunyuanVideo 1.5", d: "2025-11", t: "轻量化开源版本,降低推理显存门槛" },
      ],
    },
  ]);
})();
