/* ============================================================
   Nick Lee — Personal Homepage  V4
   双语切换 / 双主题切换 / 入场动画 / 导航毛玻璃 / 项目详情模态
   R3 互动数据（浏览量 · 喜爱 · 留言，Supabase 直连）
   Supabase 按需加载 / Feedback 表单（V3 R2）/ Scroll Spy
   V4.1：Projects 板块「项目进程」Timeline（双语 · 阶段编号 + 状态）
   ============================================================ */

(function () {
  "use strict";

  /* 页面底部版本号跟随当前 main.js 的缓存版本，避免漏改静态文案 */
  var SITE_VERSION = (function () {
    var script = document.currentScript;
    var match = script && script.src && script.src.match(/[?&]v=([^&]+)/);
    return match ? match[1] : "6.6.8";
  })();

  /* ---------- 1. i18n 词典 ---------- */
  var i18n = {
    zh: {
      "nav.about": "关于",
      "nav.projects": "项目",
      "nav.learning": "学习与兴趣",
      "nav.contact": "联系",
      "nav.feedback": "反馈",

      "hero.eyebrow": "Nick Lee",
      "hero.name": "李泽毓",
      "hero.location": "深圳 · 开放交流",
      "hero.exploring": "当前探索 · AI for Science",
      "hero.positioning": "计算机科学学生，探索 AI、数学与金融",
      "hero.identity": "天津大学 × 香港理工大学 · 深圳未来技术学院",
      "hero.tagline": "喜欢把复杂的问题拆开、把零散的线索串成体系；平时用数学和代码理解世界，也一步步朝着金融方向走去。",
      "hero.ctaPrimary": "查看我的项目",
      "hero.ctaSecondary": "联系我",
      "hero.scroll": "向下滚动",

      "about.eyebrow": "About",
      "about.title": "关于我",
      "about.body": "目前，我正专注于适应大学学习节奏，夯实计算机与数学专业基础；参与科研竞赛项目，打磨学生骨干经历；同步提升英文能力，为海外申研积累履历。",
      "about.f1.title": "逻辑严谨",
      "about.f1.desc": "做事有条理，擅长拆解复杂概念。",
      "about.f2.title": "科研与实践并行",
      "about.f2.desc": "兼顾科研实践与学生工作，多维成长。",
      "about.f3.title": "目标明确",
      "about.f3.desc": "方向清晰，执行力强。",
      "about.hint": "点击了解更多 ▾",
      "about.hintLess": "收起 ▴",
      "about.f1.more": "习惯把零散知识点整理成结构化笔记，对细节敏感，会主动梳理知识之间的关联——把\"拆解复杂\"变成可复用的方法。",
      "about.f2.more": "专业课学习、科研项目与学生工作三线并行：以课程打牢数理基础，以科研（如 Digital Resin）锻炼方法，以学生工作磨练协作与执行。",
      "about.f3.more": "以海外申研为中期目标，持续积累履历与英文能力；长期希望进入金融行业——目标清晰，路径明确。",

      "projects.eyebrow": "Projects",
      "projects.title": "项目",
      "projects.status.inprogress": "进行中",
      "projects.p1.name": "Digital Resin · 离子交换树脂数字孪生模型",
      "projects.p1.desc": "AI for Science 研究项目：构建离子交换树脂的数字孪生模型——输入树脂参数与运行条件，输出吸附性能预测的虚拟实验。",
      "projects.p4.name": "大学志愿者论坛小程序",
      "projects.p4.desc": "面向大学志愿者社群的微信小程序，已开发完成提出建议与志愿活动公告功能，尚未上线运营。",
      "projects.p4.tag": "微信小程序",
      "projects.p2.name": "ExpResin · 树脂实验数字化流水线",
      "projects.p2.desc": "AI for Science 实验数据平台：把树脂实验的 Excel 原始记录识别、规范化并归档，一键导出标准记录表、衍生量与穿透曲线。",
      "projects.p3.name": "Binary Repair · 二进制漏洞修复",
      "projects.p3.desc": "无源码条件下修复 Linux x86-64 ELF 已知漏洞的本地分析工具：两条独立修复路线产出候选字节，由确定性验收引擎判定修复是否成立。",
      "projects.status.planning": "筹备中",
      "projects.status.completed": "已完成",
      "projects.hint": "查看详情",

      "timeline.eyebrow": "Roadmap",
      "timeline.title": "项目进程",
      "timeline.lead": "从分子建模到 MVP：Digital Resin 的推进路径与下一步计划。",
      "timeline.phaseLabel": "阶段",
      "timeline.status.done": "已完成",
      "timeline.status.current": "进行中",
      "timeline.status.planned": "规划中",

      "modal.eyebrow": "项目详情",
      "modal.views": "浏览量",
      "modal.likes": "喜爱",
      "modal.sec.background": "项目背景",
      "modal.sec.goals": "项目目标（MVP 阶段）",
      "modal.sec.done": "已完成工作",
      "modal.sec.stack": "技术栈",
      "modal.sec.next": "MVP 收尾计划",
      "modal.sec.future": "未来扩展方向",
      "modal.comingSoon": "项目详情筹备中，敬请期待。",
      "comments.title": "留言",
      "comments.loading": "正在加载留言……",
      "comments.loadFail": "留言加载失败，请稍后刷新。",
      "comments.empty": "还没有留言，欢迎写下第一条。",
      "comments.namePh": "昵称（可留空，默认显示「访客」）",
      "comments.contentPh": "写下你想说的话……",
      "comments.submit": "发表留言",
      "comments.posting": "提交中……",
      "comments.success": "✓ 留言已发布，感谢！",
      "comments.error": "留言失败，请检查网络后重试。",
      "comments.emptyContent": "请先输入留言内容。",
      "comments.wait": "留言太频繁了，请稍后再试。",
      "comments.guest": "访客",

      "learning.eyebrow": "Learning & Interests",
      "learning.title": "学习与兴趣",
      "learning.i1.title": "数理基础",
      "learning.i1.desc": "数学分析、线性代数——喜欢溯源推导底层原理。",
      "learning.i2.title": "计算机技术",
      "learning.i2.desc": "开发环境配置、AI Agent、提示词工程、代码调试。",
      "learning.i3.title": "人文历史",
      "learning.i3.desc": "历史思辨、文学心理解析。",
      "learning.i4.title": "规划成长",
      "learning.i4.desc": "升学规划、履历打磨、效率工具研究。",
      "learning.i5.title": "摄影",
      "learning.i5.desc": "热爱影像记录与光影表达——9 幅个人作品已上线，点击走进线上画展。",
      "gallery.entry": "查看摄影画廊",
      "gallery.title": "光影集 · 线上摄影展",
      "gallery.hintDesk": "滚轮 / ← → 翻页 · 点击侧卡聚焦 · 点击中央看大图",
      "gallery.hintTouch": "左右滑动翻页 · 轻点中央看大图",
      "view.info": "信息",
      "view.chat": "聊天",
      "chat.orbLabel": "和分身聊聊",
      "chat.greeting": "你好！我是 Nick 的数字分身。关于我的学业、科研与项目，想了解的都可以问我。",
      "chat.q1": "Nick 最近在学什么？",
      "chat.a1": "我在夯实计算机与数学的专业基础，同时探索 AI for Science——把机器学习与仿真方法用于真实科学问题（比如 Digital Resin）；课外参与学生工作，也保持着摄影这项长期爱好。",
      "chat.q2": "能介绍一下 Digital Resin 项目吗？",
      "chat.a2": "当然。Digital Resin 是我的科研项目：为离子交换树脂构建数字孪生模型，用计算机模拟吸附过程，辅助树脂筛选与工艺优化。目前已完成分子建模、结合能计算与一维扩散-吸附模拟，处于 MVP 阶段。完整进展可以点击项目卡片，在项目详情中查看。",
      "chat.chipsLabel": "你还可以问",
      "chat.chip1": "如何联系 Nick？",
      "chat.chip2": "Nick 的长期目标是什么？",
      "chat.chip3": "Nick 有哪些兴趣爱好？",
      "chat.placeholder": "向 Nick 提问……",
      "chat.note": "基于公开资料回答 · 语音由豆包 ASR / TTS 提供",
      "chat.thinking": "正在思考……",
      "chat.thinkingInline": "正在思考",
      "chat.thoughtFor": "思考了 {seconds} 秒",
      "chat.deepThinking": "深度思考",
      "chat.deepOff": "开启后边思考边回答，通常 15–25 秒",
      "chat.deepOn": "已开启，边思考边回答",
      "chat.textError": "这次没连上，麻烦稍后再试一次。",
      "chat.voiceFallback": "你仍可以改用文字提问。",
      "chat.voiceStart": "语音提问",
      "chat.voiceStop": "结束说话",
      "chat.voiceConnecting": "正在准备麦克风……",
      "chat.processing": "正在识别语音并生成回答……",
      "chat.transcribing": "正在识别…",
      "chat.voiceReady": "语音已生成，点击朗读键播放。",
      "chat.ttsFallback": "语音合成暂时失败，已改为文字回答。",
      "chat.audioLabel": "数字分身的语音回答",
      "chat.audioPlay": "播放语音",
      "chat.audioPause": "暂停播放",
      "chat.audioFailed": "语音播放失败，请再试一次。",
      "chat.audioGenerate": "生成语音",
      "chat.audioGenerating": "生成语音中…",
      "chat.audioGenerateFailed": "语音生成失败，请重试。",
      "chat.audioOnDemand": "点击朗读键即可生成语音。",
      "chat.listening": "正在听，请自然说话；说完点击停止。",
      "chat.speaking": "正在播报回答……",
      "chat.voiceError": "语音服务暂时不可用，请改用文字提问。",
      "chat.voiceUnsupported": "当前浏览器无法使用语音功能，请改用文字提问。",
      "chat.voiceTooShort": "说话时间太短了，请再试一次。",
      "chat.voiceNotRecognized": "无法识别语音，请重新尝试",
      "chat.voiceNetworkError": "语音服务连接失败，请稍后再试。",
      "chat.micError": "无法访问麦克风，请检查浏览器权限。",
      "chat.noTranscript": "（没有识别到清晰语音）",
      "chat.browserVoiceFallback": "服务端语音暂不可用，已启用浏览器朗读。",
      "chat.actionsLabel": "回答操作",
      "chat.copy": "复制回答",
      "chat.copied": "回答已复制。",
      "chat.copyFailed": "复制失败，请手动选择文本。",
      "chat.readAloud": "朗读回答",
      "chat.readStop": "停止朗读",
      "chat.share": "分享回答",
      "chat.shared": "已打开分享面板。",
      "chat.shareCopied": "回答已复制，可粘贴分享。",
      "chat.more": "评价或报告",
      "chat.love": "喜爱",
      "chat.loved": "已喜爱",
      "chat.loveThanks": "感谢你的喜爱。",
      "chat.report": "报告问题",
      "chat.reportTitle": "这条回答哪里有问题？",
      "chat.reportBack": "返回",
      "chat.reportInaccurate": "内容不准确",
      "chat.reportOffTopic": "答非所问",
      "chat.reportInappropriate": "内容不当",
      "chat.reportSending": "正在提交……",
      "chat.reportThanks": "已收到报告，会检查这条回答。",
      "chat.feedbackFailed": "提交失败，请稍后再试。",
      "chat.alreadyReported": "这条回答已报告。",

      "contact.eyebrow": "Contact",
      "contact.title": "联系我",
      "contact.lead": "欢迎交流学习、科研合作或任何想法。",
      "contact.email": "邮箱",
      "contact.copyHint": "点击条目即可复制邮箱地址",
      "contact.copied": "已复制 ✓",

      "a11y.switchLang": "切换语言",
      "a11y.toggleTheme": "切换主题",
      "a11y.menu": "菜单",
      "a11y.scrollDown": "向下滚动",
      "a11y.chatSend": "发送",
      "a11y.chatOrb": "和 Nick 的数字分身聊天",
      "a11y.galleryOpen": "查看摄影作品",
      "a11y.galleryClose": "关闭画廊",
      "a11y.backToTop": "返回顶部",

      "feedback.eyebrow": "Feedback",
      "feedback.title": "留言反馈",
      "feedback.lead": "无论是内容、设计还是使用体验——你的每一条反馈，都会直接决定下一版的改进方向。",
      "feedback.contentLabel": "你的反馈",
      "feedback.contentPh": "对内容、结构、设计或任何想法的建议……",
      "feedback.contentHint": "至少写 6 个字，让建议更具体、更可执行",
      "feedback.contactLabel": "联系方式（可选）",
      "feedback.contactPh": "邮箱或其他，方便我回复；可不填",
      "feedback.relLabel": "你与我的关系",
      "feedback.relPlaceholder": "请选择",
      "feedback.relClassmate": "同学",
      "feedback.relTeacher": "老师",
      "feedback.relFriend": "朋友",
      "feedback.relFamily": "家人",
      "feedback.relColleague": "同事",
      "feedback.relOther": "其他",
      "feedback.relRequired": "请选择你与我的关系。",
      "feedback.deviceLabel": "你浏览所用的设备",
      "feedback.deviceMobile": "手机",
      "feedback.deviceTablet": "平板",
      "feedback.deviceDesktop": "电脑",
      "feedback.deviceOther": "其他",
      "feedback.deviceHint": "已按当前浏览器自动预选，可手动修正；设备问题修复以此为据",
      "feedback.submit": "提交反馈",
      "feedback.submitting": "提交中……",
      "feedback.success": "✓ 提交成功！感谢你的反馈，它会直接参与下一版的改进决策。",
      "feedback.error": "提交失败，请检查网络后重试。",
      "feedback.empty": "请先填写反馈内容。",

      "footer.text": "© 2026 Nick Lee · V" + SITE_VERSION
    },

    en: {
      "nav.about": "About",
      "nav.projects": "Projects",
      "nav.learning": "Learning",
      "nav.contact": "Contact",
      "nav.feedback": "Feedback",

      "hero.eyebrow": "Li Zeyu",
      "hero.name": "Nick Lee",
      "hero.location": "Shenzhen · Open to opportunities",
      "hero.exploring": "Currently exploring · AI for Science",
      "hero.positioning": "Computer Science student exploring AI, mathematics, and finance",
      "hero.identity": "Tianjin University × The Hong Kong Polytechnic University · Shenzhen Institute of Future Technology",
      "hero.tagline": "I like taking complicated problems apart and weaving scattered ideas into a system. These days I use maths and code to make sense of the world — and I'm steadily working toward finance.",
      "hero.ctaPrimary": "View My Projects",
      "hero.ctaSecondary": "Get in Touch",
      "hero.scroll": "Scroll",

      "about.eyebrow": "About",
      "about.title": "About Me",
      "about.body": "I am currently building a strong foundation in computer science and mathematics, engaging in research and competition projects, growing through student leadership roles, and strengthening my English in preparation for graduate school applications abroad.",
      "about.f1.title": "Rigorous Logic",
      "about.f1.desc": "Structured in my work, skilled at breaking down complex concepts.",
      "about.f2.title": "Research & Practice",
      "about.f2.desc": "Balancing research practice with student leadership.",
      "about.f3.title": "Clear Goals",
      "about.f3.desc": "A clear direction with strong execution.",
      "about.hint": "Click for more ▾",
      "about.hintLess": "Show less ▴",
      "about.f1.more": "I turn scattered knowledge into structured notes, stay sensitive to details, and map how concepts connect — turning \"breaking down complexity\" into a reusable method.",
      "about.f2.more": "Coursework, research, and student leadership in parallel — courses build my foundation, research (e.g., Digital Resin) sharpens method, and student work trains execution.",
      "about.f3.more": "Mid-term: building credentials and English for graduate applications abroad; long-term: a career in finance — a clear goal with a defined path.",

      "projects.eyebrow": "Projects",
      "projects.title": "Projects",
      "projects.status.inprogress": "In Progress",
      "projects.p1.name": "Digital Resin · Ion Exchange Resin Digital Twin",
      "projects.p1.desc": "An AI for Science project: a digital twin of ion exchange resin — virtual experiments that predict adsorption performance from resin parameters and operating conditions.",
      "projects.p4.name": "University Volunteer Forum",
      "projects.p4.desc": "A WeChat mini program for university volunteer communities. Suggestion submission and volunteer announcement features are complete, but it has not yet launched.",
      "projects.p4.tag": "WeChat Mini Program",
      "projects.p2.name": "ExpResin · Resin Experiment Digitization Pipeline",
      "projects.p2.desc": "An AI for Science data platform: recognize, canonicalize and archive raw resin-experiment Excel workbooks, then export standard record sheets, derived quantities and breakthrough curves.",
      "projects.p3.name": "Binary Repair · Binary Vulnerability Repair",
      "projects.p3.desc": "A local analyst tool that repairs one known vulnerability in a Linux x86-64 ELF without source: two independent repair routes produce candidate bytes, and a deterministic acceptance engine decides whether the repair holds.",
      "projects.status.planning": "Planning",
      "projects.status.completed": "Completed",
      "projects.hint": "View Details",

      "timeline.eyebrow": "Roadmap",
      "timeline.title": "Project Roadmap",
      "timeline.lead": "From molecular modeling to MVP: how Digital Resin has progressed, and what comes next.",
      "timeline.phaseLabel": "Phase",
      "timeline.status.done": "Completed",
      "timeline.status.current": "In Progress",
      "timeline.status.planned": "Planned",

      "modal.eyebrow": "Project Detail",
      "modal.views": "Views",
      "modal.likes": "Like",
      "modal.sec.background": "Background",
      "modal.sec.goals": "Goals (MVP)",
      "modal.sec.done": "Completed",
      "modal.sec.stack": "Tech Stack",
      "modal.sec.next": "MVP Wrap-up",
      "modal.sec.future": "Future Directions",
      "modal.comingSoon": "Details coming soon.",
      "comments.title": "Comments",
      "comments.loading": "Loading comments…",
      "comments.loadFail": "Failed to load comments. Please refresh later.",
      "comments.empty": "No comments yet — be the first to leave one.",
      "comments.namePh": "Nickname (optional, defaults to \u201cGuest\u201d)",
      "comments.contentPh": "Share your thoughts…",
      "comments.submit": "Post Comment",
      "comments.posting": "Posting…",
      "comments.success": "✓ Comment posted — thank you!",
      "comments.error": "Failed to post — please check your connection and try again.",
      "comments.emptyContent": "Please write something first.",
      "comments.wait": "Too frequent — please try again in a moment.",
      "comments.guest": "Guest",

      "learning.eyebrow": "Learning & Interests",
      "learning.title": "Learning & Interests",
      "learning.i1.title": "Mathematical Foundations",
      "learning.i1.desc": "Mathematical analysis and linear algebra — tracing principles back to their origins.",
      "learning.i2.title": "Computer Science",
      "learning.i2.desc": "Dev environments, AI agents, prompt engineering, and debugging.",
      "learning.i3.title": "Humanities & History",
      "learning.i3.desc": "Historical reasoning and literary-psychological analysis.",
      "learning.i4.title": "Growth Planning",
      "learning.i4.desc": "Academic planning, portfolio building, and productivity tools.",
      "learning.i5.title": "Photography",
      "learning.i5.desc": "Passionate about visual storytelling and light — 9 personal works now live. Step into the online gallery.",
      "gallery.entry": "View photo gallery",
      "gallery.title": "Light & Shadow · Online Photography Exhibition",
      "gallery.hintDesk": "Scroll / ← → to browse · Click a side card to focus · Click center to enlarge",
      "gallery.hintTouch": "Swipe to browse · Tap center to enlarge",
      "view.info": "Info",
      "view.chat": "Chat",
      "chat.orbLabel": "Ask my twin",
      "chat.greeting": "Hi! I'm Nick's digital twin. Ask me anything about my studies, research, or projects.",
      "chat.q1": "What is Nick currently learning?",
      "chat.a1": "I'm strengthening my CS and math foundations while exploring AI for Science — applying machine learning and simulation to real scientific problems (like Digital Resin). Beyond class, I serve in student leadership and keep photography as a long-term hobby.",
      "chat.q2": "Tell me about Digital Resin.",
      "chat.a2": "Sure. Digital Resin is my research project: a digital twin for ion-exchange resins that simulates adsorption in silico, supporting resin screening and process optimization. Molecular modeling, binding-energy computation, and 1D diffusion–adsorption simulation are complete — it's at MVP stage. Open the project card to see the full roadmap in its details.",
      "chat.chipsLabel": "You can also ask",
      "chat.chip1": "How can I reach Nick?",
      "chat.chip2": "What are Nick's long-term goals?",
      "chat.chip3": "What are Nick's hobbies?",
      "chat.placeholder": "Ask Nick anything…",
      "chat.note": "Answers based on public information · Voice by Doubao ASR / TTS",
      "chat.thinking": "Thinking…",
      "chat.thinkingInline": "Thinking",
      "chat.thoughtFor": "Thought for {seconds}s",
      "chat.deepThinking": "Deep thinking",
      "chat.deepOff": "Streams its reasoning; usually 15–25s",
      "chat.deepOn": "On. Reasons and answers as it goes.",
      "chat.textError": "I couldn't connect this time. Please try again in a moment.",
      "chat.voiceFallback": "You can still ask by text.",
      "chat.voiceStart": "Ask by voice",
      "chat.voiceStop": "Stop speaking",
      "chat.voiceConnecting": "Preparing the microphone…",
      "chat.processing": "Recognizing speech and preparing the answer…",
      "chat.transcribing": "Transcribing…",
      "chat.voiceReady": "Voice ready. Tap the speaker button to play it.",
      "chat.ttsFallback": "Voice synthesis failed, so here is the text answer instead.",
      "chat.audioLabel": "Digital twin voice answer",
      "chat.audioPlay": "Play voice",
      "chat.audioPause": "Pause",
      "chat.audioFailed": "Playback failed. Please try again.",
      "chat.audioGenerate": "Generate voice",
      "chat.audioGenerating": "Generating voice…",
      "chat.audioGenerateFailed": "Voice generation failed. Please try again.",
      "chat.audioOnDemand": "Tap the speaker button to generate voice.",
      "chat.listening": "Listening. Speak naturally, then tap stop.",
      "chat.speaking": "Playing the answer…",
      "chat.voiceError": "Voice is unavailable right now. Please use text instead.",
      "chat.voiceUnsupported": "Voice is not supported in this browser. Please use text instead.",
      "chat.voiceTooShort": "That was too short. Please try again.",
      "chat.voiceNotRecognized": "Speech not recognized. Please try again.",
      "chat.voiceNetworkError": "Could not reach the voice service. Please try again.",
      "chat.micError": "Microphone unavailable. Please check browser permissions.",
      "chat.noTranscript": "(No clear speech detected)",
      "chat.browserVoiceFallback": "Server voice is unavailable, so browser speech is enabled.",
      "chat.actionsLabel": "Answer actions",
      "chat.copy": "Copy answer",
      "chat.copied": "Answer copied.",
      "chat.copyFailed": "Copy failed. Please select the text manually.",
      "chat.readAloud": "Read aloud",
      "chat.readStop": "Stop reading",
      "chat.share": "Share answer",
      "chat.shared": "Share sheet opened.",
      "chat.shareCopied": "Answer copied and ready to share.",
      "chat.more": "Rate or report",
      "chat.love": "Love it",
      "chat.loved": "Loved",
      "chat.loveThanks": "Thanks for the love.",
      "chat.report": "Report a problem",
      "chat.reportTitle": "What is wrong with this answer?",
      "chat.reportBack": "Back",
      "chat.reportInaccurate": "Inaccurate",
      "chat.reportOffTopic": "Off topic",
      "chat.reportInappropriate": "Inappropriate",
      "chat.reportSending": "Sending…",
      "chat.reportThanks": "Report received. I'll review this answer.",
      "chat.feedbackFailed": "Submission failed. Please try again.",
      "chat.alreadyReported": "This answer has already been reported.",

      "contact.eyebrow": "Contact",
      "contact.title": "Get in Touch",
      "contact.lead": "Feel free to reach out for academic exchange, research collaboration, or any ideas.",
      "contact.email": "Email",
      "contact.copyHint": "Click the entry to copy the email address",
      "contact.copied": "Copied ✓",

      "a11y.switchLang": "Switch language",
      "a11y.toggleTheme": "Toggle theme",
      "a11y.menu": "Menu",
      "a11y.scrollDown": "Scroll down",
      "a11y.chatSend": "Send",
      "a11y.chatOrb": "Chat with Nick's digital twin",
      "a11y.galleryOpen": "View Nick's photography",
      "a11y.galleryClose": "Close gallery",
      "a11y.backToTop": "Back to top",

      "feedback.eyebrow": "Feedback",
      "feedback.title": "Leave Feedback",
      "feedback.lead": "Content, design, usability — every piece of feedback directly shapes the next version.",
      "feedback.contentLabel": "Your feedback",
      "feedback.contentPh": "Suggestions on content, structure, design, or anything else…",
      "feedback.contentHint": "At least 6 characters — the more specific, the better",
      "feedback.contactLabel": "Contact (optional)",
      "feedback.contactPh": "Email or anything — only if you'd like a reply.",
      "feedback.relLabel": "Your relationship with me",
      "feedback.relPlaceholder": "Select…",
      "feedback.relClassmate": "Classmate",
      "feedback.relTeacher": "Teacher",
      "feedback.relFriend": "Friend",
      "feedback.relFamily": "Family",
      "feedback.relColleague": "Colleague",
      "feedback.relOther": "Other",
      "feedback.relRequired": "Please select your relationship with me.",
      "feedback.deviceLabel": "Device you're browsing on",
      "feedback.deviceMobile": "Phone",
      "feedback.deviceTablet": "Tablet",
      "feedback.deviceDesktop": "Computer",
      "feedback.deviceOther": "Other",
      "feedback.deviceHint": "Auto-detected from your browser — correct it if wrong; device-specific fixes rely on this",
      "feedback.submit": "Send Feedback",
      "feedback.submitting": "Sending…",
      "feedback.success": "✓ Thank you! Your feedback was submitted and will shape the next version.",
      "feedback.error": "Submission failed — please check your connection and try again.",
      "feedback.empty": "Please write your feedback first.",

      "footer.text": "© 2026 Nick Lee · V" + SITE_VERSION
    }
  };

  /* ---------- 1b. 项目详情数据（V2，双语） ---------- */
  var PROJECTS = {
    resin: {
      zh: {
        name: "Digital Resin · 离子交换树脂数字孪生模型",
        badge: "进行中",
        stage: "MVP 阶段",
        background: "在水处理领域，离子交换树脂被广泛用于去除水中的阳离子（如 Na⁺、Ca²⁺、Mg²⁺ 及重金属离子）。传统上，树脂的筛选、工艺参数优化和性能预测高度依赖湿实验，存在周期长、成本高、难以覆盖多变量组合等问题。AI for Science 的兴起为解决这些问题提供了新路径。本项目旨在构建一个离子交换树脂的数字孪生模型，在计算机中模拟树脂对离子的吸附过程，最终实现“输入树脂参数与运行条件，输出吸附性能预测”的虚拟实验能力。",
        goals: [
          "构建树脂官能团与目标离子的分子模型；",
          "使用机器学习势函数计算离子与树脂官能团的结合能；",
          "生成树脂颗粒的孔隙结构，并估算孔隙率与有效扩散系数；",
          "使用物理信息神经网络求解扩散-吸附方程，模拟离子在树脂颗粒内的传质与吸附过程；",
          "输出吸附动力学曲线和吸附等温线，形成最小可用的数字孪生原型。"
        ],
        done: [
          "使用 RDKit 构建了苯乙烯磺酸单体与 Na⁺ 的分子结构；",
          "使用 MACE-MP-0 对结构进行优化，计算得到 Na⁺ 与磺酸基团的结合能（-264.6 kJ/mol）；",
          "使用 Boolean 模型生成了二维孔隙结构，孔隙率为 0.343；",
          "使用 Bruggeman 关系将孔隙率映射为有效扩散系数；",
          "使用 DeepXDE 成功求解了含 Langmuir 吸附项的一维扩散-吸附方程；",
          "提取了平均吸附量随时间变化的动力学曲线，且曲线形态合理。"
        ],
        stack: [
          ["分子构建", "RDKit, ASE"],
          ["微观能量计算", "MACE-MP-0"],
          ["孔隙生成", "Boolean 随机几何模型"],
          ["介观仿真", "Physics-Informed Neural Networks (DeepXDE)"],
          ["数值与绘图", "NumPy, Matplotlib"]
        ],
        next: [
          "生成吸附等温线（理论或从 PINN 提取）；",
          "编写统一入口脚本 main.py，实现参数输入与结果输出；",
          "整理代码结构与文档，形成可交付的 MVP 版本。"
        ],
        future: [
          "支持多种离子（Ca²⁺、Mg²⁺、重金属）与温度变化；",
          "引入双尺度孔隙模型（Cox Boolean）或实验孔径分布；",
          "建立柱式吸附模型，预测突破曲线；",
          "模拟树脂再生过程；",
          "进行参数敏感性分析；",
          "开发 Streamlit 可视化界面；",
          "引入实验数据训练与主动学习，逐步实现 AI Agent 自主学习闭环。"
        ],
        github: "https://github.com/leesirleesirlee-star/Digital-Resin"
      },
      en: {
        name: "Digital Resin · Ion Exchange Resin Digital Twin",
        badge: "In Progress",
        stage: "MVP Stage",
        background: "In water treatment, ion exchange resins are widely used to remove cations (Na⁺, Ca²⁺, Mg²⁺, heavy metals). Resin screening, process optimization and performance prediction have traditionally relied on wet experiments — slow, costly, and hard to scale across variable combinations. AI for Science opens a new path: a digital twin that simulates adsorption in silico — resin parameters and operating conditions in, adsorption performance prediction out.",
        goals: [
          "Build molecular models of resin functional groups and target ions;",
          "Compute ion–functional-group binding energies with a machine-learned potential;",
          "Generate pore structures and estimate porosity and effective diffusivity;",
          "Solve the diffusion–adsorption equation with physics-informed neural networks;",
          "Output adsorption kinetics and isotherms — a minimum viable digital twin."
        ],
        done: [
          "Built styrene-sulfonate monomer and Na⁺ structures with RDKit;",
          "Optimized with MACE-MP-0 and obtained the Na⁺–sulfonate binding energy (−264.6 kJ/mol);",
          "Generated a 2D pore structure with a Boolean model (porosity 0.343);",
          "Mapped porosity to effective diffusivity via the Bruggeman relation;",
          "Solved the 1D diffusion–adsorption equation with a Langmuir term using DeepXDE;",
          "Extracted a kinetics curve of average adsorption over time with a reasonable shape."
        ],
        stack: [
          ["Molecular building", "RDKit, ASE"],
          ["Micro-scale energetics", "MACE-MP-0"],
          ["Pore generation", "Boolean stochastic geometry"],
          ["Meso-scale simulation", "PINNs (DeepXDE)"],
          ["Numerics & plotting", "NumPy, Matplotlib"]
        ],
        next: [
          "Generate adsorption isotherms (theoretical or from the PINN);",
          "Write a unified entry script main.py for parameter input and result output;",
          "Organize code structure and documentation into a deliverable MVP."
        ],
        future: [
          "Support more ions (Ca²⁺, Mg²⁺, heavy metals) and temperature variation;",
          "Introduce a dual-scale pore model (Cox Boolean) or experimental pore-size distributions;",
          "Build a column adsorption model to predict breakthrough curves;",
          "Simulate resin regeneration;",
          "Parameter sensitivity analysis;",
          "Streamlit visualization interface;",
          "Experimental-data training and active learning toward an autonomous AI-Agent closed loop."
        ],
        github: "https://github.com/leesirleesirlee-star/Digital-Resin"
      }
    },
    expresin: {
      zh: {
        name: "ExpResin · 树脂实验数字化流水线",
        badge: "进行中",
        stage: "活跃开发",
        background: "树脂实验的原始记录散落在格式各异的 Excel 工作簿里，整理、复核和复用都很费时间。ExpResin 是一条从原始工作簿到结构化实验档案的数字化流水线，按「识别 → 规范化 → 归档 → 导出」把实验数据变成可查询、可对比、可复用的资产。",
        goals: [
          "自动识别实验记录的表头、数据区块与列语义，并保留置信度供人工复核；",
          "把识别结果整理为统一的 canonical 长表，数值始终回读原始工作簿；",
          "按实验类型导出标准记录模板，并计算带方法与说明的衍生量。"
        ],
        done: [
          "完成 L1/L2 表格识别与人工复核流程；",
          "覆盖批量、柱式与四种电化学实验的记录模板与 Excel 导出；",
          "衍生量覆盖去除率、qe、BV、Ct/C0、电流密度与能耗，无法计算时明确给出原因；",
          "完成账号与数据隔离、归档镜像到 NAS、AI 成长总结与穿透曲线绘制。"
        ],
        stack: [
          ["后端", "FastAPI, SQLite"],
          ["前端", "Vue 3, Vite"],
          ["AI", "DeepSeek 结构化报告"],
          ["存储", "NAS / SMB"]
        ],
        next: [
          "提升复杂表格的识别稳健性，补充真实数据基准；",
          "扩展更多实验类型的模板与衍生量定义。"
        ],
        note: "真实实验数据与本地档案库不公开，仓库只包含代码与文档。",
        github: "https://github.com/leesirleesirlee-star/ExpResin"
      },
      en: {
        name: "ExpResin · Resin Experiment Digitization Pipeline",
        badge: "In Progress",
        stage: "Active development",
        background: "Resin experiment records live in Excel workbooks with inconsistent formats, making cleanup, review and reuse expensive. ExpResin is a pipeline from raw workbooks to structured experiment archives — recognize, canonicalize, archive, export — turning experiment data into a queryable and comparable asset.",
        goals: [
          "Detect headers, data blocks and column semantics, keeping confidence scores for human review;",
          "Materialize results into a canonical long table, always re-reading values from the raw workbook;",
          "Export standard record templates per experiment type and compute derived quantities with explicit methods."
        ],
        done: [
          "Built L1/L2 table recognition with a human review step;",
          "Covered batch, column and four electrochemical experiment types for record templates and Excel export;",
          "Derived removal rate, qe, BV, Ct/C0, current density and energy consumption, with an explicit reason when a value cannot be computed;",
          "Added account and data isolation, NAS archiving, AI growth reports and breakthrough curves."
        ],
        stack: [
          ["Backend", "FastAPI, SQLite"],
          ["Frontend", "Vue 3, Vite"],
          ["AI", "DeepSeek structured reports"],
          ["Storage", "NAS / SMB"]
        ],
        next: [
          "Improve recognition robustness on complex tables and add real-data benchmarks;",
          "Extend templates and derived-quantity definitions to more experiment types."
        ],
        note: "Real experiment data and the local archive stay private; the repository ships code and documents only.",
        github: "https://github.com/leesirleesirlee-star/ExpResin"
      }
    },
    binrepair: {
      zh: {
        name: "Binary Repair · 二进制漏洞修复",
        badge: "已完成",
        stage: "MVP 验收通过 · v1.2.1",
        background: "没有源码时，二进制漏洞修复高度依赖人工逆向，结论也难以复核。Binary Repair 把流程拆成两条互不依赖的修复路线，再由统一的确定性验收引擎对最终字节做 V0–V5 判定——模型给出的解释只作参考，不作为证据。",
        goals: [
          "在无源码条件下定位并修复 Linux x86-64 ELF 的单一已知漏洞；",
          "用两条独立路线产出候选字节，避免单一路径的偶然成功；",
          "由确定性引擎给出 success_within_scope、rejected 等明确结论。"
        ],
        done: [
          "Route A：把脆弱调用重定向到经过审查的代码洞穴；",
          "Route B：恢复 C 代码、重新编译并回接目标函数；",
          "控制器与隔离 guest worker 分离，宿主不执行上传或修复后的二进制；",
          "v1.2.1 验收通过：730 项测试中 728 项通过（2 项 Linux-only 跳过），浏览器 e2e 12 项通过。"
        ],
        stack: [
          ["控制器 / UI", "Python, FastAPI, Jinja"],
          ["分析对象", "Linux x86-64 ELF"],
          ["执行隔离", "独立 guest worker"],
          ["验收", "V0–V5 确定性引擎"]
        ],
        next: [
          "扩展二进制、架构与编译器的覆盖范围；",
          "引入独立复核，补足当前单人角色分离的限制。"
        ],
        note: "V4 结论只在模型层成立，不是二进制级整体证明；当前仅覆盖单一公开 fixture 家族，属于课程 / MVP 交付，不是生产产品。",
        github: "https://github.com/leesirleesirlee-star/Binary_Repair"
      },
      en: {
        name: "Binary Repair · Binary Vulnerability Repair",
        badge: "Completed",
        stage: "MVP accepted · v1.2.1",
        background: "Without source code, binary vulnerability repair depends heavily on manual reverse engineering and is hard to verify. Binary Repair splits the work into two independent repair routes, then lets one deterministic acceptance engine check the final bytes against V0–V5. A model explanation is never treated as evidence.",
        goals: [
          "Locate and repair one known vulnerability in a Linux x86-64 ELF without source;",
          "Produce candidate bytes through two independent routes instead of relying on a single lucky path;",
          "Return an explicit verdict such as success_within_scope or rejected from a deterministic engine."
        ],
        done: [
          "Route A redirects the vulnerable call into a reviewed code cave;",
          "Route B recovers C code, recompiles it and reintegrates the target function;",
          "Controller and isolated guest worker are separate processes; the host never executes uploaded or repaired binaries;",
          "v1.2.1 accepted: 728 of 730 tests passed (2 Linux-only skipped) and 12 browser e2e tests passed."
        ],
        stack: [
          ["Controller / UI", "Python, FastAPI, Jinja"],
          ["Target", "Linux x86-64 ELF"],
          ["Isolation", "Separate guest worker"],
          ["Acceptance", "V0–V5 deterministic engine"]
        ],
        next: [
          "Broaden coverage across binaries, architectures and compilers;",
          "Add independent review to offset the current single-operator role separation."
        ],
        note: "The V4 result holds at model scope, not as whole-program binary proof. Coverage is one public fixture family; this is a course / MVP deliverable, not a production product.",
        github: "https://github.com/leesirleesirlee-star/Binary_Repair"
      }
    },
    forum: {
      zh: {
        name: "大学志愿者论坛小程序",
        badge: "已完成",
        stage: "已开发完成，尚未上线",
        desc: "面向大学志愿者社群的微信小程序，已开发完成提出建议与志愿活动公告功能，服务志愿活动的组织与沟通。",
        note: "项目功能已开发完成，目前尚未上线公开运营。"
      },
      en: {
        name: "University Volunteer Forum",
        badge: "Completed",
        stage: "Development complete; not yet launched",
        desc: "A WeChat mini program for university volunteer communities. Suggestion submission and volunteer announcement features are complete.",
        note: "Development is complete; public operation has not started."
      }
    }
  };

  /* ---------- 1b-2. 项目进程 Timeline 数据（V4.1，双语） ----------
     总览级粒度：已完成 3 阶段 / 进行中 1 阶段 / 规划中 1 阶段；
     详细清单仍在项目详情模态中展示，两者互补不重复 */
  var TIMELINE = [
    {
      status: "done",
      zh: {
        title: "分子建模与能量计算",
        desc: "使用 RDKit 构建苯乙烯磺酸单体与 Na⁺ 的分子结构；经 MACE-MP-0 优化，算得结合能 -264.6 kJ/mol。"
      },
      en: {
        title: "Molecular Modeling & Energetics",
        desc: "Built styrene-sulfonate monomer and Na⁺ structures with RDKit; optimized with MACE-MP-0 to obtain a binding energy of −264.6 kJ/mol."
      }
    },
    {
      status: "done",
      zh: {
        title: "孔隙结构与扩散映射",
        desc: "以 Boolean 随机几何模型生成二维孔隙结构（孔隙率 0.343），并经 Bruggeman 关系映射为有效扩散系数。"
      },
      en: {
        title: "Pore Structure & Diffusivity Mapping",
        desc: "Generated a 2D pore structure with a Boolean stochastic model (porosity 0.343), mapped to effective diffusivity via the Bruggeman relation."
      }
    },
    {
      status: "done",
      zh: {
        title: "扩散-吸附数值模拟",
        desc: "使用 DeepXDE 求解含 Langmuir 吸附项的一维扩散-吸附方程，提取平均吸附量随时间变化的动力学曲线。"
      },
      en: {
        title: "Diffusion–Adsorption Simulation",
        desc: "Solved the 1D diffusion–adsorption equation with a Langmuir term using DeepXDE, and extracted the adsorption-kinetics curve over time."
      }
    },
    {
      status: "current",
      zh: {
        title: "MVP 收尾",
        desc: "生成吸附等温线、编写统一入口脚本 main.py、整理代码与文档，形成可交付的 MVP 版本。"
      },
      en: {
        title: "MVP Wrap-up",
        desc: "Generating adsorption isotherms, writing the unified main.py entry script, and organizing code and docs into a deliverable MVP."
      }
    },
    {
      status: "planned",
      zh: {
        title: "后续扩展",
        desc: "多离子与温度支持、双尺度孔隙模型、柱式吸附突破曲线、Streamlit 可视化与主动学习闭环。"
      },
      en: {
        title: "Future Extensions",
        desc: "Multi-ion and temperature support, dual-scale pore models, column breakthrough curves, Streamlit visualization, and an active-learning loop."
      }
    }
  ];

  /* ---------- 1c. Supabase 客户端（V4：按需加载） ----------
     anon key 为 Supabase 可公开密钥，安全由 RLS 策略保证；service key 永不入库。
     首屏不加载 supabase-js（218KB）：打开项目详情 / 提交反馈时动态引入，加载一次并复用 */
  var SUPABASE_URL = "https://hblrhrhwmnlpvpadvgmq.supabase.co";
  var SUPABASE_FUNCTIONS_URL = "https://hblrhrhwmnlpvpadvgmq.functions.supabase.co";
  var SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhibHJocmh3bW5scHZwYWR2Z21xIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODk2Mjc4NTUsImV4cCI6MjEwNTIwMzg1NX0.tBGCHkTJN_EoiycwZf36ARirJSKK8xvJXYSlQISe1tM";
  var SUPABASE_API_URL = SUPABASE_URL;
  var supabaseClient = null;
  var supabaseLoading = null;
  var supabaseProxyUnavailable = false;

  /* 国内网络优先走同源反向代理：浏览器只访问当前站点，不直连 *.supabase.co。
     GitHub Pages / 本地预览没有 Pages Functions，自动回退到 Supabase 直连。 */
  (function selectSupabaseApiBase() {
    var host = window.location.hostname;
    var localOrGithub = /^(localhost|127\.0\.0\.1|::1)$/.test(host) || /\.github\.io$/i.test(host);
    if (!localOrGithub && window.location.protocol === "https:") {
      SUPABASE_API_URL = window.location.origin + "/api/supabase";
    }
  })();

  function supabaseDirectUrl(url) {
    if (SUPABASE_API_URL === SUPABASE_URL) return url;
    if (url.indexOf(SUPABASE_API_URL) !== 0) return url;
    return SUPABASE_URL + url.slice(SUPABASE_API_URL.length);
  }

  function supabaseFetch(input, init) {
    var url = String(input);
    if (SUPABASE_API_URL === SUPABASE_URL || supabaseProxyUnavailable || url.indexOf(SUPABASE_API_URL) !== 0) {
      return window.fetch(input, init);
    }
    return window.fetch(input, init).then(function (response) {
      var type = response.headers.get("content-type") || "";
      /* 未部署 Pages Function 时静态站点会回退到 index.html；反代 5xx 也回退直连。 */
      if (type.indexOf("text/html") >= 0 || response.status >= 500) {
        supabaseProxyUnavailable = true;
        return window.fetch(supabaseDirectUrl(url), init);
      }
      return response;
    }).catch(function (error) {
      supabaseProxyUnavailable = true;
      return window.fetch(supabaseDirectUrl(url), init).catch(function () { throw error; });
    });
  }

  function loadSupabase() {
    if (supabaseClient) return Promise.resolve(supabaseClient);
    if (supabaseLoading) return supabaseLoading;
    supabaseLoading = new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = "assets/vendor/supabase-js.js";
      s.onload = function () {
        if (window.supabase && typeof window.supabase.createClient === "function") {
          supabaseClient = window.supabase.createClient(SUPABASE_API_URL, SUPABASE_ANON_KEY, {
            global: { fetch: supabaseFetch }
          });
          resolve(supabaseClient);
        } else {
          supabaseLoading = null;
          reject(new Error("supabase-js unavailable"));
        }
      };
      s.onerror = function () {
        supabaseLoading = null;
        reject(new Error("supabase-js load failed"));
      };
      document.head.appendChild(s);
    });
    return supabaseLoading;
  }

  /* ---------- 1d. 通用工具（V4） ---------- */
  function dict() {
    return i18n[htmlEl.getAttribute("lang") === "en" ? "en" : "zh"] || i18n.zh;
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '\"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function pad2(n) {
    return (n < 10 ? "0" : "") + n;
  }

  function fmtDate(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }

  function safeGet(store, key) {
    try { return store.getItem(key); } catch (e) { return null; }
  }

  function safeSet(store, key, value) {
    try { store.setItem(key, value); } catch (e) {}
  }

  /* ---------- 2. 语言切换 ---------- */
  var htmlEl = document.documentElement;
  var langToggle = document.getElementById("lang-toggle");
  var themeToggle = document.getElementById("theme-toggle");

  function detectLang() {
    var saved = null;
    try { saved = localStorage.getItem("nick-homepage-lang"); } catch (e) {}
    if (saved === "zh" || saved === "en") return saved;
    var nav = (navigator.language || "en").toLowerCase();
    return nav.indexOf("zh") === 0 ? "zh" : "en";
  }

  function applyLang(lang) {
    var dict = i18n[lang] || i18n.zh;
    var nodes = document.querySelectorAll("[data-i18n]");
    for (var i = 0; i < nodes.length; i++) {
      var key = nodes[i].getAttribute("data-i18n");
      if (dict[key]) nodes[i].textContent = dict[key];
    }
    /* placeholder 类属性走 data-i18n-ph（textContent 之外的文案） */
    var phNodes = document.querySelectorAll("[data-i18n-ph]");
    for (var p = 0; p < phNodes.length; p++) {
      var phKey = phNodes[p].getAttribute("data-i18n-ph");
      if (dict[phKey]) phNodes[p].setAttribute("placeholder", dict[phKey]);
    }
    /* aria-label 走 data-i18n-aria（读屏文案随语言切换，V5.6） */
    var ariaNodes = document.querySelectorAll("[data-i18n-aria]");
    for (var a = 0; a < ariaNodes.length; a++) {
      var ariaKey = ariaNodes[a].getAttribute("data-i18n-aria");
      if (dict[ariaKey]) ariaNodes[a].setAttribute("aria-label", dict[ariaKey]);
    }
    /* 语言切换时还原"已复制"态，避免上一语言的文案残留（V5.6） */
    var copyBtns = document.querySelectorAll("[data-copy-email]");
    for (var c = 0; c < copyBtns.length; c++) {
      if (typeof copyBtns[c]._restoreCopy === "function") copyBtns[c]._restoreCopy();
    }
    htmlEl.setAttribute("lang", lang === "zh" ? "zh-CN" : "en");
    document.title = lang === "zh"
      ? "Nick Lee 李泽毓 · Personal Homepage"
      : "Nick Lee · Personal Homepage";
    langToggle.textContent = lang === "zh" ? "EN" : "中";
    if (window.NickDigitalTwin && typeof window.NickDigitalTwin.refreshLanguage === "function") {
      window.NickDigitalTwin.refreshLanguage();
    }
    try { localStorage.setItem("nick-homepage-lang", lang); } catch (e) {}
    // 模态打开时切换语言：重渲染详情并重新加载互动数据
    if (openProjectId) {
      renderProjectModal(openProjectId);
      initProjectInteraction(openProjectId);
    }
    // 已展开的 About 卡片，重设 hint 文案
    var expandedCards = document.querySelectorAll(".feature-card.expanded");
    for (var ec = 0; ec < expandedCards.length; ec++) {
      var hint = expandedCards[ec].querySelector(".feature-hint");
      if (hint) hint.textContent = dict["about.hintLess"];
    }
  }

  langToggle.addEventListener("click", function () {
    var current = htmlEl.getAttribute("lang") === "en" ? "en" : "zh";
    applyLang(current === "zh" ? "en" : "zh");
  });

  /* ---------- 2b. Digital Resin 项目进程（仅呈现在项目详情中） ---------- */
  function timelineMarkup() {
    var d = dict();
    var lang = htmlEl.getAttribute("lang") === "en" ? "en" : "zh";
    var html = '<ol class="timeline timeline--modal" aria-label="' + escapeHtml(d["timeline.title"]) + '">';
    for (var i = 0; i < TIMELINE.length; i++) {
      var item = TIMELINE[i];
      var copy = item[lang] || item.zh;
      html += '<li class="timeline-item timeline-item--' + item.status + '">'
        + '<div class="timeline-phase">'
        + '<span class="timeline-phase-label">' + d["timeline.phaseLabel"] + '</span>'
        + '<span class="timeline-phase-num">' + pad2(i + 1) + '</span>'
        + '</div>'
        + '<span class="timeline-dot" aria-hidden="true"></span>'
        + '<div class="timeline-content">'
        + '<div class="timeline-item-head">'
        + '<h4>' + escapeHtml(copy.title) + '</h4>'
        + '<span class="tl-status tl-status--' + item.status + '">' + d["timeline.status." + item.status] + '</span>'
        + '</div>'
        + '<p>' + escapeHtml(copy.desc) + '</p>'
        + '</div>'
        + '</li>';
    }
    return html + '</ol>';
  }

  /* ---------- 3. 主题切换 ---------- */
  function detectTheme() {
    var saved = null;
    try { saved = localStorage.getItem("nick-homepage-theme"); } catch (e) {}
    if (saved === "light" || saved === "dark") return saved;
    if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
      return "dark";
    }
    return "light";
  }

  function applyTheme(theme) {
    htmlEl.setAttribute("data-theme", theme);
    try { localStorage.setItem("nick-homepage-theme", theme); } catch (e) {}
  }

  themeToggle.addEventListener("click", function () {
    var current = htmlEl.getAttribute("data-theme") === "dark" ? "dark" : "light";
    applyTheme(current === "dark" ? "light" : "dark");
  });

  /* ---------- 4. 入场动画（IntersectionObserver，滚入重播） ---------- */
  var revealObserver = null;
  var revealInitDone = false;

  /* 动态渲染的 .reveal 节点（如 Timeline 项）在此登记：
     初始化阶段留给 initReveal 统一观察；IO 不可用时直接显现 */
  function observeRevealNodes(nodes) {
    if (!nodes || !nodes.length) return;
    if (revealObserver) {
      for (var i = 0; i < nodes.length; i++) revealObserver.observe(nodes[i]);
      return;
    }
    if (!revealInitDone) return;
    for (var j = 0; j < nodes.length; j++) nodes[j].classList.add("visible");
  }

  function initReveal() {
    var items = document.querySelectorAll(".reveal");
    revealInitDone = true;
    if (!("IntersectionObserver" in window)) {
      for (var i = 0; i < items.length; i++) items[i].classList.add("visible");
      return;
    }
    revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        /* 滚入视口→显现；离开→回到初始态，下次滚入再次重播 */
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
        } else {
          entry.target.classList.remove("visible");
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    for (var j = 0; j < items.length; j++) revealObserver.observe(items[j]);
  }

  /* ---------- 5. 导航毛玻璃 ---------- */
  function initNavbar() {
    var navbar = document.getElementById("navbar");
    var isScrolled = false;
    function onScroll() {
      var show = window.scrollY > 24;
      if (show === isScrolled) return;
      isScrolled = show;
      navbar.classList.toggle("scrolled", show);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    // 移动端菜单
    var menuBtn = document.getElementById("menu-btn");
    var mobileMenu = document.getElementById("mobile-menu");
    if (menuBtn && mobileMenu) {
      function toggleMenu(open) {
        var isOpen = typeof open === "boolean" ? open : !mobileMenu.classList.contains("open");
        /* 重新打开时取消挂起的延迟关闭，防边界竞争 */
        if (isOpen && mobileMenu._closeTimer) {
          clearTimeout(mobileMenu._closeTimer);
          mobileMenu._closeTimer = null;
        }
        mobileMenu.classList.toggle("open", isOpen);
        menuBtn.classList.toggle("open", isOpen);
        menuBtn.setAttribute("aria-expanded", isOpen ? "true" : "false");
        mobileMenu.setAttribute("aria-hidden", isOpen ? "false" : "true");
        document.body.style.overflow = isOpen ? "hidden" : "";
      }
      menuBtn.addEventListener("click", function () { toggleMenu(); });
      var mobileLinks = mobileMenu.querySelectorAll("a");
      for (var m = 0; m < mobileLinks.length; m++) {
        mobileLinks[m].addEventListener("click", function () {
          /* chat 视图下点锚点：先回到信息页再跳转 */
          if (document.body.getAttribute("data-view") === "chat") setView("info");
          toggleMenu(false);
        });
      }
    }

    // Scroll spy：高亮当前 section 对应的导航链接
    var links = document.querySelectorAll(".nav-links a");
    var sections = [
      { id: "about", el: document.getElementById("about") },
      { id: "projects", el: document.getElementById("projects") },
      { id: "learning", el: document.getElementById("learning") },
      { id: "contact", el: document.getElementById("contact") },
      { id: "feedback", el: document.getElementById("feedback") }
    ];
    // 滑动指示器：蓝底胶囊抽为独立滑块，切页时平滑滑动（而非消失再现）
    var navLinksBox = document.querySelector(".nav-links");
    var indicator = null;
    var indicatorOn = false;
    if (navLinksBox) {
      indicator = document.createElement("span");
      indicator.className = "nav-indicator";
      indicator.setAttribute("aria-hidden", "true");
      navLinksBox.appendChild(indicator);
    }
    function moveIndicator(link, instant) {
      if (!indicator || !link) return;
      if (instant) indicator.classList.add("no-anim");
      indicator.style.width = link.offsetWidth + "px";
      indicator.style.transform = "translateX(" + link.offsetLeft + "px)";
      if (instant) { void indicator.offsetWidth; indicator.classList.remove("no-anim"); }
      indicator.classList.add("on");
      indicatorOn = true;
    }
    function hideIndicator() {
      if (!indicator) return;
      indicator.classList.remove("on");
      indicatorOn = false;
    }
    function repositionIndicator() {
      if (!indicator || !navLinksBox) return;
      var act = navLinksBox.querySelector("a.active");
      if (act) moveIndicator(act, true); /* 缩放/切换语言后瞬时重测量 */
    }
    if (indicator) {
      if (window.ResizeObserver) {
        var navRO = new ResizeObserver(repositionIndicator);
        navRO.observe(navLinksBox);
        for (var r = 0; r < links.length; r++) navRO.observe(links[r]);
      } else {
        window.addEventListener("resize", repositionIndicator);
      }
    }

    function clearActive() {
      for (var a = 0; a < links.length; a++) {
        links[a].classList.remove("active");
        links[a].removeAttribute("aria-current");
      }
      hideIndicator();
    }
    function setActive(id) {
      var wasOn = indicatorOn; /* 首次出现就地淡入，其后平滑滑动 */
      clearActive();
      for (var a = 0; a < links.length; a++) {
        if (links[a].getAttribute("href") === "#" + id) {
          links[a].classList.add("active");
          links[a].setAttribute("aria-current", "true");
          moveIndicator(links[a], !wasOn);
        }
      }
    }
    var hero = document.getElementById("hero");
    if (hero) {
      var heroObs = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) clearActive();
      }, { rootMargin: "-45% 0px -50% 0px" });
      heroObs.observe(hero);
    }
    if ("IntersectionObserver" in window) {
      var spyObs = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) setActive(entry.target.id);
        });
      }, { rootMargin: "-45% 0px -50% 0px", threshold: 0 });
      for (var s = 0; s < sections.length; s++) {
        if (sections[s].el) spyObs.observe(sections[s].el);
      }
    } else {
      // 降级：滚动时按位置判断
      var altLinks = links;
      function onSpyScroll() {
        var pos = window.scrollY + 120;
        var current = "";
        for (var s2 = 0; s2 < sections.length; s2++) {
          var el = sections[s2].el;
          if (el && el.offsetTop <= pos) current = sections[s2].id;
        }
        if (window.scrollY < 200) clearActive();
        else setActive(current);
      }
      window.addEventListener("scroll", onSpyScroll, { passive: true });
      onSpyScroll();
    }
  }

  /* ---------- 5b. 项目详情模态（V2） ---------- */
  var modal = document.getElementById("project-modal");
  var modalBody = document.getElementById("modal-body");
  var modalClose = document.getElementById("modal-close");
  var openProjectId = null;

  function modalSectionTitle(key) {
    return i18n[htmlEl.getAttribute("lang") === "en" ? "en" : "zh"][key] || "";
  }

  function renderProjectModal(id) {
    var lang = htmlEl.getAttribute("lang") === "en" ? "en" : "zh";
    var t = modalSectionTitle;
    var p = PROJECTS[id] && PROJECTS[id][lang];
    if (!p) { modalBody.innerHTML = ""; return; }

    var gh = p.github
      ? '<a class="modal-github" href="' + p.github + '" target="_blank" rel="noopener noreferrer">GitHub ↗</a>'
      : "";

    var html = '';
    html += '<p class="modal-eyebrow">' + (lang === "zh" ? "项目详情" : "Project Detail") + '</p>';
    html += '<h2 class="modal-title" id="modal-title">' + p.name + '</h2>';
    html += '<div class="modal-meta">';
    html += '<span class="badge">' + p.badge + '</span>';
    if (p.stage) html += '<span class="stage-chip">' + p.stage + '</span>';
    html += gh;
    html += '</div>';

    /* R3 互动数据（V4）：浏览量（打开即计数）+ 喜爱按钮（本地去重，单向） */
    html += '<div class="modal-stats">';
    html += '<span class="stat">' + t("modal.views") + ' <b id="stat-views-num">—</b></span>';
    html += '<button class="stat stat-like" id="stat-like" type="button" aria-pressed="false">' + t("modal.likes") + ' <b id="stat-likes-num">—</b></button>';
    html += '</div>';

    if (p.background) {
      html += '<section class="m-sec"><h3>' + t("modal.sec.background") + '</h3><p>' + p.background + '</p></section>';
    }
    if (p.goals && p.goals.length) {
      html += '<section class="m-sec"><h3>' + t("modal.sec.goals") + '</h3><ol>' +
        p.goals.map(function (g) { return "<li>" + g + "</li>"; }).join("") + '</ol></section>';
    }
    if (id === "resin") {
      html += '<section class="m-sec m-sec--timeline"><h3>' + t("timeline.title") + '</h3>';
      html += '<p class="timeline-lead">' + t("timeline.lead") + '</p>' + timelineMarkup() + '</section>';
    }
    if (p.done && p.done.length) {
      html += '<section class="m-sec"><h3>' + t("modal.sec.done") + '</h3><ul>' +
        p.done.map(function (d) { return "<li>" + d + "</li>"; }).join("") + '</ul></section>';
    }
    if (p.stack && p.stack.length) {
      html += '<section class="m-sec"><h3>' + t("modal.sec.stack") + '</h3><div class="stack">' +
        p.stack.map(function (row) {
          return '<div class="stack-row"><span class="stack-mod">' + row[0] + '</span><span class="stack-tool">' + row[1] + '</span></div>';
        }).join("") + '</div></section>';
    }
    if (p.next && p.next.length) {
      html += '<section class="m-sec"><h3>' + t("modal.sec.next") + '</h3><ul>' +
        p.next.map(function (n) { return "<li>" + n + "</li>"; }).join("") + '</ul></section>';
    }
    if (p.future && p.future.length) {
      html += '<section class="m-sec"><h3>' + t("modal.sec.future") + '</h3><ul>' +
        p.future.map(function (f) { return "<li>" + f + "</li>"; }).join("") + '</ul></section>';
    }
    if (p.note) {
      html += '<section class="m-sec"><p class="modal-note">' + p.note + '</p></section>';
    }

    /* R3 留言（V4）：列表 + 发表表单（honeypot + 30s 限频） */
    html += '<section class="m-sec"><h3>' + t("comments.title") + '</h3>';
    html += '<div class="comments-list" id="comments-list"><p class="comments-loading">' + t("comments.loading") + '</p></div>';
    html += '<form class="comment-form" id="comment-form" novalidate>';
    html += '<input class="comment-input" id="comment-name" type="text" maxlength="30" autocomplete="nickname" placeholder="' + t("comments.namePh") + '" aria-label="' + t("comments.namePh") + '">';
    html += '<textarea class="comment-textarea" id="comment-content" maxlength="500" rows="3" placeholder="' + t("comments.contentPh") + '" aria-label="' + t("comments.contentPh") + '"></textarea>';
    html += '<input type="text" id="comment-hp" class="fb-hp" tabindex="-1" autocomplete="off" aria-hidden="true">';
    html += '<div class="comment-form-foot">';
    html += '<button class="comment-submit" id="comment-submit" type="submit">' + t("comments.submit") + '</button>';
    html += '<p class="comment-status" id="comment-status" role="status" aria-live="polite"></p>';
    html += '</div>';
    html += '</form></section>';

    modalBody.innerHTML = html;
  }

  function openProjectModal(id) {
    if (!id) return;
    openProjectId = id;
    renderProjectModal(id);
    initProjectInteraction(id);
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    modalClose.focus();
  }

  function closeProjectModal() {
    openProjectId = null;
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  function initModal() {
    var cards = document.querySelectorAll(".project-card[data-project]");
    for (var i = 0; i < cards.length; i++) {
      cards[i].addEventListener("click", function (e) {
        if (e.target.closest("a")) return; // 放行独立链接（GitHub）
        openProjectModal(this.getAttribute("data-project"));
      });
      cards[i].addEventListener("keydown", function (e) {
        if (e.target.closest("a")) return; // 焦点在内嵌链接上时放行默认跳转（与 click 对称，V5.6）
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openProjectModal(this.getAttribute("data-project"));
        }
      });
    }
    modalClose.addEventListener("click", closeProjectModal);
    modal.addEventListener("click", function (e) {
      if (e.target === modal) closeProjectModal();
    });
    window.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && openProjectId) closeProjectModal();
    });
  }

  /* ---------- 5b-2. R3 互动数据（V4）：浏览量 / 喜爱 / 留言 ---------- */
  var VIEW_KEY = "viewed:";
  var LIKE_KEY = "liked:";
  var LAST_COMMENT_KEY = "lastCommentAt";
  var COMMENT_COOLDOWN = 30000; /* 30s 简易限频 */

  function hasViewed(id) { return safeGet(sessionStorage, VIEW_KEY + id) === "1"; }
  function markViewed(id) { safeSet(sessionStorage, VIEW_KEY + id, "1"); }
  function isLiked(id) { return safeGet(localStorage, LIKE_KEY + id) === "1"; }
  function markLiked(id) { safeSet(localStorage, LIKE_KEY + id, "1"); }

  function setCommentStatus(type, text) {
    var el = document.getElementById("comment-status");
    if (!el) return;
    el.className = "comment-status" + (type ? " " + type : "");
    el.textContent = text || "";
  }

  function loadComments(sb, id) {
    var listEl = document.getElementById("comments-list");
    if (!listEl) return;
    function fail() {
      listEl.innerHTML = '<p class="comments-empty">' + escapeHtml(dict()["comments.loadFail"]) + '</p>';
    }
    sb.from("comments")
      .select("nickname, content, created_at")
      .eq("project_id", id)
      .order("created_at", { ascending: false })
      .limit(50)
      .then(function (res) {
        var d = dict();
        if (res.error) { fail(); return; }
        var rows = res.data || [];
        if (!rows.length) {
          listEl.innerHTML = '<p class="comments-empty">' + escapeHtml(d["comments.empty"]) + '</p>';
          return;
        }
        var html = "";
        for (var i = 0; i < rows.length; i++) {
          var r = rows[i];
          html += '<div class="comment-item">';
          html += '<div class="comment-head">';
          html += '<span class="comment-name">' + escapeHtml(r.nickname || d["comments.guest"]) + '</span>';
          html += '<span class="comment-date">' + escapeHtml(fmtDate(r.created_at)) + '</span>';
          html += '</div>';
          html += '<p class="comment-text">' + escapeHtml(r.content) + '</p>';
          html += '</div>';
        }
        listEl.innerHTML = html;
      }, fail);
  }

  function initProjectInteraction(id) {
    var viewsNum = document.getElementById("stat-views-num");
    var likesNum = document.getElementById("stat-likes-num");
    var likeBtn = document.getElementById("stat-like");

    /* 喜爱：本地单向去重（已赞不可取消） */
    if (likeBtn) {
      if (isLiked(id)) {
        likeBtn.classList.add("liked");
        likeBtn.setAttribute("aria-pressed", "true");
      }
      likeBtn.addEventListener("click", function () {
        if (isLiked(id)) return;
        likeBtn.disabled = true;
        loadSupabase().then(function (sb) {
          return sb.rpc("increment_likes", { p_project_id: id });
        }).then(function (res) {
          likeBtn.disabled = false;
          if (!res || res.error) return;
          if (typeof res.data === "number" && likesNum) likesNum.textContent = res.data;
          markLiked(id);
          likeBtn.classList.add("liked");
          likeBtn.setAttribute("aria-pressed", "true");
        }, function () {
          likeBtn.disabled = false;
        });
      });
    }

    /* 统计 + 留言：按需加载 supabase-js 后拉取 */
    loadSupabase().then(function (sb) {
      sb.from("project_stats").select("views, likes").eq("project_id", id).single().then(function (res) {
        if (!res.error && res.data) {
          if (likesNum) likesNum.textContent = res.data.likes;
          if (hasViewed(id) && viewsNum) viewsNum.textContent = res.data.views;
        }
        /* 本会话首次打开：RPC 计数；先本地标记，避免并发重复 +1 */
        if (!hasViewed(id)) {
          markViewed(id);
          sb.rpc("increment_views", { p_project_id: id }).then(function (r2) {
            if (!r2.error && typeof r2.data === "number" && viewsNum) viewsNum.textContent = r2.data;
          });
        }
      });
      loadComments(sb, id);
    }, function () {
      var listEl = document.getElementById("comments-list");
      if (listEl) listEl.innerHTML = '<p class="comments-empty">' + escapeHtml(dict()["comments.loadFail"]) + '</p>';
    });

    /* 留言提交 */
    var formEl = document.getElementById("comment-form");
    if (!formEl) return;
    formEl.addEventListener("submit", function (e) {
      e.preventDefault();
      var d = dict();
      var hpEl = document.getElementById("comment-hp");
      if (hpEl && hpEl.value) { formEl.reset(); return; } /* honeypot：机器人静默丢弃 */
      var nameEl = document.getElementById("comment-name");
      var contentEl = document.getElementById("comment-content");
      var submitBtn = document.getElementById("comment-submit");
      var content = contentEl.value.trim();
      if (!content) { setCommentStatus("error", d["comments.emptyContent"]); contentEl.focus(); return; }
      var last = parseInt(safeGet(localStorage, LAST_COMMENT_KEY) || "0", 10) || 0;
      if (Date.now() - last < COMMENT_COOLDOWN) { setCommentStatus("error", d["comments.wait"]); return; }

      submitBtn.disabled = true;
      var originalText = submitBtn.textContent;
      submitBtn.textContent = d["comments.posting"];

      loadSupabase().then(function (sb) {
        var payload = { project_id: id, content: content.slice(0, 500) };
        var name = (nameEl.value || "").trim().slice(0, 30);
        if (name) payload.nickname = name; /* 留空则用数据库默认「访客」 */
        return sb.from("comments").insert(payload).then(function (res) {
          return { res: res, sb: sb };
        });
      }).then(function (out) {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
        if (!out.res || out.res.error) { setCommentStatus("error", d["comments.error"]); return; }
        safeSet(localStorage, LAST_COMMENT_KEY, String(Date.now()));
        setCommentStatus("success", d["comments.success"]);
        formEl.reset();
        loadComments(out.sb, id);
      }, function () {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
        setCommentStatus("error", d["comments.error"]);
      });
    });
  }

  /* ---------- 5c. About 卡片展开（V2） ---------- */
  function initExpand() {
    var cards = document.querySelectorAll(".feature-card[data-expand]");
    for (var i = 0; i < cards.length; i++) {
      (function (card) {
        var hint = card.querySelector(".feature-hint");
        function toggle() {
          var dict = i18n[htmlEl.getAttribute("lang") === "en" ? "en" : "zh"];
          var expanded = card.classList.toggle("expanded");
          if (hint) hint.textContent = expanded ? dict["about.hintLess"] : dict["about.hint"];
        }
        card.addEventListener("click", toggle);
        card.addEventListener("keydown", function (e) {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            toggle();
          }
        });
      })(cards[i]);
    }
  }

  /* ---------- 5d. 视图切换（Info / Chat，仿 ChatGPT 顶部切换） ---------- */
  var syncViewIndicators = null; /* 由 initViewSwitch 注入：滑块同步器 */
  var viewScrollTimer = null;

  function setView(view, shouldFocus) {
    if (view !== "info" && view !== "chat") return;
    document.body.setAttribute("data-view", view);

    /* 隐藏视图从可访问性树和 Tab 顺序中移除，避免键盘焦点跑进叠层页面 */
    var infoView = document.getElementById("view-info");
    var chatView = document.getElementById("view-chat");
    if (infoView) {
      infoView.inert = view === "chat";
      if (view === "chat") infoView.setAttribute("aria-hidden", "true");
      else infoView.removeAttribute("aria-hidden");
    }
    if (chatView) {
      chatView.inert = view === "info";
      if (view === "info") chatView.setAttribute("aria-hidden", "true");
      else chatView.removeAttribute("aria-hidden");
    }

    var btns = document.querySelectorAll(".view-switch-btn");
    for (var i = 0; i < btns.length; i++) {
      var on = btns[i].getAttribute("data-view-target") === view;
      btns[i].classList.toggle("active", on);
      btns[i].setAttribute("aria-selected", on ? "true" : "false");
    }
    if (syncViewIndicators) syncViewIndicators(false);

    /* 切视图前关掉打开中的模态与移动端菜单，避免浮层残留 */
    if (openProjectId) closeProjectModal();

    var mobileMenu = document.getElementById("mobile-menu");
    var menuBtn = document.getElementById("menu-btn");
    if (mobileMenu && mobileMenu.classList.contains("open")) {
      /* 手机端：延迟 240ms 再关菜单，让滑块滑动先播完，而非"点击即消失" */
      clearTimeout(mobileMenu._closeTimer);
      mobileMenu._closeTimer = setTimeout(function () {
        mobileMenu._closeTimer = null;
        if (!mobileMenu.classList.contains("open")) return; /* 期间被手动关闭则跳过 */
        mobileMenu.classList.remove("open");
        mobileMenu.setAttribute("aria-hidden", "true");
        if (menuBtn) {
          menuBtn.classList.remove("open");
          menuBtn.setAttribute("aria-expanded", "false");
        }
        document.body.style.overflow = "";
      }, 240);
    }

    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* 交叉淡入期间保留当前视口，等信息页完全淡出后再回顶，避免切页跳一下 */
    if (viewScrollTimer) {
      clearTimeout(viewScrollTimer);
      viewScrollTimer = null;
    }
    if (view === "chat") {
      viewScrollTimer = setTimeout(function () {
        viewScrollTimer = null;
        if (document.body.getAttribute("data-view") !== "chat") return;
        document.documentElement.style.scrollBehavior = "auto";
        window.scrollTo(0, 0);
        document.documentElement.style.scrollBehavior = "";
      }, reduced ? 0 : 380);
    }

    /* 进入 chat 后把焦点交给对话区；手机不主动弹键盘，避免打断浏览 */
    if (view === "chat" && shouldFocus !== false) {
      setTimeout(function () {
        if (document.body.getAttribute("data-view") !== "chat") return;
        var isFinePointer = window.matchMedia && window.matchMedia("(pointer: fine)").matches;
        var target = isFinePointer ? document.getElementById("chat-input") : chatView;
        if (target && typeof target.focus === "function") {
          try { target.focus({ preventScroll: true }); } catch (error) { target.focus(); }
        }
      }, reduced ? 0 : 360);
    }
  }

  function initViewSwitch() {
    /* 首帧禁用过渡：直接打开 ?view=chat 时不要从信息页闪一下 */
    document.body.classList.add("view-instant");

    /* 主页面悬浮玻璃球：点击进入数字分身 */
    var chatOrb = document.getElementById("chat-orb");
    if (chatOrb) {
      chatOrb.addEventListener("click", function () { setView("chat"); });
    }

    /* 滑块工厂：每个 .view-switch（桌面导航 + 移动菜单）注入一个指示器 */
    var recs = [];
    var switches = document.querySelectorAll(".view-switch");
    for (var s = 0; s < switches.length; s++) {
      var box = switches[s];
      var ind = document.createElement("span");
      ind.className = "view-indicator";
      ind.setAttribute("aria-hidden", "true");
      box.appendChild(ind);
      recs.push({ box: box, ind: ind, shown: false });
    }

    function setGeometry(rec, btn) {
      rec.ind.style.width = btn.offsetWidth + "px";
      rec.ind.style.transform = "translateX(" + btn.offsetLeft + "px)";
    }

    /* 点击切换：平滑滑动到目标档（配合菜单延迟关闭，滑动可见） */
    function syncAll() {
      var view = document.body.getAttribute("data-view") || "info";
      for (var i = 0; i < recs.length; i++) {
        var rec = recs[i];
        var btn = rec.box.querySelector('.view-switch-btn[data-view-target="' + view + '"]');
        if (!btn) continue;
        setGeometry(rec, btn);
        rec.ind.classList.add("on");
        rec.shown = true;
      }
    }
    syncViewIndicators = syncAll;

    /* 可见性感知（手机端优化）：菜单关→开时几何就位 + 背景淡入，
       不再带着旧状态突然出现；开→关时淡出复位，下次打开重新淡入 */
    function syncVisible() {
      var view = document.body.getAttribute("data-view") || "info";
      for (var i = 0; i < recs.length; i++) {
        var rec = recs[i];
        var btn = rec.box.querySelector('.view-switch-btn[data-view-target="' + view + '"]');
        if (!btn || btn.offsetWidth === 0) {
          if (rec.shown) { rec.ind.classList.remove("on"); rec.shown = false; }
          continue;
        }
        rec.ind.classList.add("no-anim");
        setGeometry(rec, btn);
        void rec.ind.offsetWidth;
        rec.ind.classList.remove("no-anim");
        if (!rec.shown) { rec.ind.classList.add("on"); rec.shown = true; }
      }
    }
    syncVisible();

    var btns = document.querySelectorAll(".view-switch-btn");
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener("click", function () {
        setView(this.getAttribute("data-view-target"));
      });
    }

    /* 缩放 / 切换语言 / 菜单开合 → 可见性感知重测 */
    if (window.ResizeObserver) {
      var vsRO = new ResizeObserver(function () { syncVisible(); });
      for (var r = 0; r < recs.length; r++) {
        vsRO.observe(recs[r].box);
        var b2 = recs[r].box.querySelectorAll(".view-switch-btn");
        for (var b = 0; b < b2.length; b++) vsRO.observe(b2[b]);
      }
    } else {
      window.addEventListener("resize", function () { syncVisible(); });
    }

    /* chat 视图下点 logo：先回到信息页 */
    var logo = document.querySelector(".nav-logo");
    if (logo) {
      logo.addEventListener("click", function () {
        if (document.body.getAttribute("data-view") === "chat") setView("info");
      });
    }

    /* 支持 ?view=chat 直达聊天，便于预览和分享单条回答。 */
    var initialView = null;
    try { initialView = new URLSearchParams(window.location.search).get("view"); } catch (error) { initialView = null; }
    if (initialView === "chat" || initialView === "info") setView(initialView, false);

    function clearInstant() { document.body.classList.remove("view-instant"); }
    if (window.requestAnimationFrame) {
      requestAnimationFrame(function () { requestAnimationFrame(clearInstant); });
    } else {
      setTimeout(clearInstant, 40);
    }
  }

  /* ---------- 5e. 返回顶部按钮 ---------- */
  function initBackToTop() {
    var btn = document.getElementById("back-to-top");
    if (!btn) return;
    var isVisible = false;
    function onScroll() {
      var show = window.scrollY > 400;
      if (show === isVisible) return;
      isVisible = show;
      btn.classList.toggle("show", show);
      btn.setAttribute("aria-hidden", show ? "false" : "true");
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    btn.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  /* ---------- 5f. 数字分身：真实文本对话与火山 ASR / TTS 半双工语音 ---------- */
  function initChat() {
    if (!window.NickDigitalTwin || !document.getElementById("chat-input")) return;
    window.NickDigitalTwin.init({
      loadSupabase: loadSupabase,
      supabaseUrl: SUPABASE_URL,
      functionsUrl: SUPABASE_FUNCTIONS_URL,
      apiBase: SUPABASE_API_URL,
      supabaseAnonKey: SUPABASE_ANON_KEY,
      getLang: function () { return htmlEl.getAttribute("lang") === "en" ? "en" : "zh"; },
      text: function (key) { return key ? (dict()[key] || key) : ""; }
    });
  }

  /* ---------- 5f-2. 邮箱点击复制（V5.6）：明文 mailto 改为 copy-to-clipboard，防爬虫采集 ---------- */
  function initContactCopy() {
    var btn = document.getElementById("copy-email");
    if (!btn) return;
    var valueEl = btn.querySelector(".contact-value");
    var email = btn.getAttribute("data-copy-email") || "";
    var restoreTimer = null;

    function showCopied() {
      var t = dict();
      btn.classList.add("copied");
      if (valueEl && t["contact.copied"]) {
        if (!valueEl.getAttribute("data-original")) {
          valueEl.setAttribute("data-original", valueEl.textContent);
        }
        valueEl.textContent = t["contact.copied"];
      }
      if (restoreTimer) clearTimeout(restoreTimer);
      restoreTimer = setTimeout(restore, 2000);
    }

    function restore() {
      btn.classList.remove("copied");
      if (valueEl && valueEl.getAttribute("data-original")) {
        valueEl.textContent = valueEl.getAttribute("data-original");
        valueEl.removeAttribute("data-original");
      }
      restoreTimer = null;
    }

    btn.addEventListener("click", function () {
      if (!email) return;
      function done() { showCopied(); }
      function fallback() {
        /* 非安全上下文降级：临时 textarea + execCommand */
        try {
          var ta = document.createElement("textarea");
          ta.value = email;
          ta.setAttribute("readonly", "");
          ta.style.position = "fixed";
          ta.style.opacity = "0";
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          document.body.removeChild(ta);
          done();
        } catch (err) {}
      }
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(email).then(done, fallback);
      } else {
        fallback();
      }
    });

    /* 语言切换时若处于"已复制"态，先还原避免文案残留（applyLang 统一调用） */
    btn._restoreCopy = restore;
  }

  /* ---------- 5g. Feedback 表单（V3 R2：Supabase 直连，免登录） ---------- */
  function initFeedback() {
    var form = document.getElementById("feedback-form");
    if (!form) return;
    var contentEl = document.getElementById("fb-content");
    var contactEl = document.getElementById("fb-contact");
    var relEl = document.getElementById("fb-relationship");
    var deviceEl = document.getElementById("fb-device");
    var hpEl = document.getElementById("fb-company");
    var submitBtn = document.getElementById("fb-submit");
    var submitLabel = submitBtn.querySelector("span");
    var statusEl = document.getElementById("fb-status");
    var fadeTimer = null;

    /* R2.5：按 UA 自动预选设备大类（用户可改）；提交时另采集完整技术细节 */
    function detectDeviceType() {
      var ua = navigator.userAgent;
      if (/iPad|Tablet|PlayBook|Silk/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) return "tablet";
      if (/Mobile|iPhone|iPod|Windows Phone/i.test(ua)) return "mobile";
      return "desktop";
    }
    function collectDeviceInfo() {
      return [
        navigator.userAgent,
        "screen:" + (window.screen ? window.screen.width + "x" + window.screen.height : "?"),
        "viewport:" + window.innerWidth + "x" + window.innerHeight,
        "touch:" + (("ontouchstart" in window) ? "yes" : "no"),
        "osLang:" + navigator.language
      ].join(" | ").slice(0, 500);
    }
    deviceEl.value = detectDeviceType();

    function setStatus(type, text) {
      if (fadeTimer) { clearTimeout(fadeTimer); fadeTimer = null; }
      statusEl.className = "fb-status" + (type ? " " + type : "");
      statusEl.style.opacity = "1";
      statusEl.textContent = text || "";
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      /* honeypot：机器人填写则静默丢弃（不暴露拦截行为） */
      if (hpEl.value) { form.reset(); deviceEl.value = detectDeviceType(); return; }
      var d = dict();
      if (!relEl.value) { setStatus("error", d["feedback.relRequired"]); relEl.focus(); return; }
      var content = contentEl.value.trim();
      if (!content) { setStatus("error", d["feedback.empty"]); return; }

      submitBtn.disabled = true;
      submitLabel.textContent = d["feedback.submitting"];
      setStatus("pending", d["feedback.submitting"]);

      function restore() {
        submitBtn.disabled = false;
        submitLabel.textContent = d["feedback.submit"];
      }
      /* V4：supabase-js 按需加载后再提交（首屏省 218KB） */
      loadSupabase().then(function (sb) {
        return sb.from("feedback").insert({
          content: content,
          contact: contactEl.value.trim() || null,
          relationship: relEl.value,
          device_type: deviceEl.value || detectDeviceType(),
          device_info: collectDeviceInfo(),
          lang: htmlEl.getAttribute("lang") === "en" ? "en" : "zh",
          page: "home"
        });
      }).then(function (res) {
        restore();
        if (!res || res.error) { setStatus("error", d["feedback.error"]); return; }
        setStatus("success", d["feedback.success"]);
        form.reset();
        deviceEl.value = detectDeviceType();
        fadeTimer = setTimeout(function () {
          statusEl.style.opacity = "0";
        }, 5000);
      }, function () {
        restore();
        setStatus("error", d["feedback.error"]);
      });
    });
  }

  /* ---------- 6. 初始化 ----------
     每个模块独立 try/catch：任一模块异常都不许拖垮整页
     （曾因分身模块在 applyLang 阶段抛错，导致 initReveal 未执行、整页停在 opacity:0） */
  function safe(name, fn) {
    try {
      fn();
    } catch (error) {
      if (window.console && console.error) console.error("[init:" + name + "]", error);
    }
  }

  safe("theme", function () { applyTheme(detectTheme()); });
  safe("lang", function () { applyLang(detectLang()); });
  safe("reveal", initReveal);
  safe("navbar", initNavbar);
  safe("modal", initModal);
  safe("expand", initExpand);
  safe("view", initViewSwitch);
  safe("backToTop", initBackToTop);
  safe("chat", initChat);
  safe("contactCopy", initContactCopy);
  safe("feedback", initFeedback);
})();
