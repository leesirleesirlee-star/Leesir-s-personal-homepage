# 用 Claude Code 的 UI 语言重做数字分身状态层

> 规划稿 · 待审阅 · 暂不动代码

---

## 0. 结论先行

Claude Code 的状态层不是一个"加载动画"，而是一套**用字符编码运行状态**的系统。它由四件事组成：

1. **一个会正反旋转的星形字符**（120ms/帧，ping-pong）
2. **一个每轮固定、带省略号的动词**（186 个俏皮动词里随机取一个）
3. **一行括号内的元信息**（用时 · token 数 · 当前阶段）
4. **颜色随状态漂移**（正常主题色 → 卡住时渐变成红）

这套东西的价值在于：**用户不用读文字，看颜色和转速就知道"它在想 / 它在说 / 它卡了"**。

我的移植判断是：**借它的骨架，不借它的皮肤**。你的主页是克制的编辑风格，全盘终端化会打架。所以只取三样——**旋转星形 + 动词省略号 + 括号元信息**，字号压到 12px、用等宽字体局部呈现，其余保持你现在的留白和配色。

---

## 1. 调研来源与可信度

Claude Code 本体闭源。下面规格来自社区逆向与复刻项目，交叉验证过，标注了可信度：

| 来源 | 内容 | 可信度 |
|---|---|---|
| [claude-code-best/claude-code](https://github.com/claude-code-best/claude-code/blob/main/src/components/Spinner.tsx) `src/components/Spinner.tsx` | 真实的 `SpinnerWithVerb` 组件签名、`SPINNER_FRAMES` 构造方式 | 高（源码镜像） |
| [6551Team/claude-code-design-guide](https://github.com/6551Team/claude-code-design-guide) | v2.1.88 UI 渲染架构、Spinner 四个子组件（`SpinnerGlyph` / `ShimmerChar` / `GlimmerMessage` / `FlashingChar`） | 高（架构分析） |
| [Windy3f3f3f3f/how-claude-code-works](https://github.com/Windy3f3f3f3f/how-claude-code-works/blob/main/en/docs/12-user-experience.md) | 五模式状态机、50ms/200ms 两档 shimmer 的**设计动机**、停滞 RGB 插值、reducedMotion 降级 | 高（带源码路径） |
| [Ladbaby/picc-working-spinner](https://github.com/Ladbaby/picc-working-spinner) | 逐项参数对照表：帧序列、动词数、状态行字段顺序、2s/2s 时长节奏 | 中高（"从真实源码重新推导"） |
| [tweakcc](https://www.npmjs.com/package/tweakcc) | 官方可配置项默认值：`updateInterval: 120`、`phases`、`reverseMirror` | 高（直接读官方配置结构） |
| [awslabs/cli-agent-orchestrator PR #956](https://github.com/awslabs/cli-agent-orchestrator/pull/956) | 真实终端抓到的状态行样本，含 188 条动词、`●` 降级帧 | 高（真实输出） |

---

## 2. 扒到的真实规格

### 2.1 字符帧序列

```
macOS      : · ✢ ✳ ✶ ✻ ✽   （正向 6 帧 + 反向 6 帧 = 12 帧）
Linux/Win  : · ✢ ✶ ✻ ✽     （跳过 ✳，正向 5 + 反向 5 = 10 帧）
帧间隔      : 120ms
播放方式    : 正放到尾，再倒放回头（ping-pong，不是每轮从头开始）
reduced motion: 静态 ● ，配 2000ms 明暗呼吸（1s 亮 / 1s 暗）
```

关键细节：**ping-pong 而不是循环**。正向走完倒着走回来，视觉上是"星形在呼吸式膨胀"，不是"转圈"。

### 2.2 五个模式（这是整套设计的灵魂）

| 模式 | 触发 | 视觉 |
|---|---|---|
| `requesting` | 发出请求，等首字节 | **快速**微光 50ms/帧，箭头 ↑ |
| `thinking` | 收到 thinking 增量 | **慢速**微光 200ms/帧，正弦波辉光 |
| `responding` | 收到正文增量 | 星形旋转，箭头 ↓ |
| `tool-input` | 工具参数流式到达 | 星形旋转，换色 |
| `tool-use` | 工具执行中 | 星形旋转 + 进度 |

**为什么是两档速度**：等网络时 50ms 快闪表达"我在积极工作"，模型推理时 200ms 慢闪表达"我在深度思考"。同样一个加载态，速度就是语义。

### 2.3 状态行结构

真实终端输出样本：

```
✳ Twisting… (10m 6s · ↓ 18.3k tokens · thinking)
✻ Cultivating…
● Leavening… (12s · ↓ 300 tokens)        ← reduced motion
✻ Worked for 1m 52s                        ← 完成态，无省略号
```

字段顺序（`SpinnerAnimationRow.tsx`）：`[计时] · [token] · [阶段]`。

判定活跃与完成的区别极简：**有 `…` 就是在跑，没有就是跑完了**。

### 2.4 思考时长的展示节奏

```
0 – 2s      显示 "thinking"
2s 之后     显示 "thought for 4s"，持续 2s 后清除
完成         "✻ Worked for 1m 52s"
```

也就是**最短 2 秒**的"思考中"暗示——哪怕实际只用了 300ms，也会先演满 2 秒，避免"闪一下就好了"的廉价感。这一点很多人抄漏了。

### 2.5 停滞变色

```
3 秒无新 token 且无工具运行
→ 颜色从主题色线性过渡到 rgb(171, 43, 63)（Claude 的 error red），用时 2 秒
→ 强度跨过 0.5 时直接跳到红（不支持 RGB 的终端）
→ 一有 token 进入，立刻复位
```

这是最值得抄的一条：**用颜色表达"卡住了"，不用弹错误提示**。

### 2.6 前缀符号

| 符号 | 用途 |
|---|---|
| `⏺` | AI 消息行首 |
| `❯` | 用户输入提示符 |
| `✻` | 上下文压缩/分节标记 |
| `∴` | 部分复刻项目用作 thinking 前缀 |

### 2.7 配色

语义色板在 `src/utils/theme.ts`，错误红固定 `rgb(171,43,63)`。整体是**低饱和 + 单一强调色**，靠字符和节奏而非颜色堆信息。

---

## 3. 设计判断：怎么搬才不土

Claude Code 的 UI 是**终端原生**的：等宽、字符画、高信息密度。直接照搬到你的主页会有三个冲突：

| 冲突 | 说明 | 处理 |
|---|---|---|
| 字体 | 终端等宽 vs 你的编辑风排版 | 只在状态行局部用等宽，字号 12px，其余不动 |
| 密度 | 终端塞满元信息 vs 你的大量留白 | 元信息只留「用时」，砍掉 token 数 |
| 语气 | 英文俏皮动词 vs 中文克制 | 换中文动词表，去掉俏皮感，保留"拟人" |

**所以移植后的形态是**：

```
✻ 推敲… (1.2s)
```

一行，12px 等宽，灰色，左边一个 120ms 旋转的星形，动词每轮随机但整轮不变。就这么克制。

---

## 4. 网页映射

### 4.1 组件映射表

| Claude Code | 网页实现 | 说明 |
|---|---|---|
| `SpinnerGlyph` | `<span class="cc-glyph">` + JS 120ms 换字 | 12 帧 ping-pong |
| `ShimmerChar` / `GlimmerMessage` | `background-clip: text` 扫光 | 复用你现在的实现，改速度变量 |
| 动词 + `…` | `cc-verb` + `cc-ellipsis` | 中文动词表，整轮固定 |
| 状态行括号 | `cc-meta` | `(1.2s · 深度思考)` |
| 完成态 `✻ Worked for 1m 52s` | `✻ 思考了 4.2 秒` | 淡出，不占位 |
| 停滞变色 | `data-stall` + CSS transition | 3s 触发，2s 过渡到 `rgb(171,43,63)` |
| `⏺` 消息前缀 | AI 气泡左侧 `⏺` | 替代现在的头像圆点 |
| reduced motion | `●` + 2s 明暗呼吸 | 纯 CSS |

### 4.2 我们手上其实有真实的三个阶段

这一点很关键——**不需要造假**：

| 我们的阶段 | 对应的 Claude 模式 | 触发点 |
|---|---|---|
| 请求已发出，等响应 | `requesting` | `digital-twin.js:241` 的 `fetch` 前后 |
| （可选）思考内容到达 | `thinking` | 后端返回 thinking 时（见第 8 节决策） |
| 正在逐字输出 | `responding` | `typeChunk()` 开始处，`digital-twin.js:641` |

所以 P0 阶段即使不做"真思考"，也能跑通 `requesting → responding` 的完整状态机，视觉上已经很像。

### 4.3 DOM 结构

```html
<!-- 加载态 -->
<div class="cc-status" data-mode="requesting" data-stall="0">
  <span class="cc-glyph" aria-hidden="true">✻</span>
  <span class="cc-text">
    <span class="cc-verb">推敲</span><span class="cc-ellipsis">…</span>
  </span>
  <span class="cc-meta">(<span class="cc-timer">0.4s</span>)</span>
</div>
```

### 4.4 关键实现要点

**星形不抖**：不同字形宽度差异很大（`·` 极窄，`✻` 很宽）。必须固定盒子：

```css
.cc-glyph {
  display: inline-block;
  width: 1.05em;
  text-align: center;
  font-family: "SF Mono", Menlo, Consolas, monospace;
  font-size: 12px;
  color: var(--accent);
  transition: color 2s linear;   /* 停滞变色用 */
}
```

**一个定时器管两件事**：不要为 glyph 和计时各开一个 interval。合并成 120ms 单 tick：

```js
var FRAMES = ["·","✢","✳","✶","✻","✽","✽","✻","✶","✳","✢","·"];
var i = 0, t0 = performance.now();
var id = setInterval(function () {
  glyphEl.textContent = FRAMES[i++ % FRAMES.length];
  var s = (performance.now() - t0) / 1000;
  var txt = s.toFixed(1) + "s";
  if (timerEl.textContent !== txt) timerEl.textContent = txt;   // 只在变化时写
}, 120);
```

每秒 8.3 次唤醒，成本可忽略。

**微光随模式变速**：用 CSS 变量，不写第二套样式。

```css
.cc-status[data-mode="requesting"] .cc-verb { animation-duration: 0.9s; }
.cc-status[data-mode="thinking"]   .cc-verb { animation-duration: 3.2s; }
.cc-status[data-mode="responding"] .cc-verb { animation: none; }
```

**停滞只用一次 transition**，不做逐帧插值：

```css
.cc-status[data-stall="1"] .cc-glyph,
.cc-status[data-stall="1"] .cc-verb { color: rgb(171, 43, 63); }
```

**reduced motion**：

```css
@media (prefers-reduced-motion: reduce) {
  .cc-glyph { animation: none; }
  .cc-glyph::after { content: "●"; }
  .cc-glyph { animation: cc-breathe 2s steps(1) infinite; }
}
@keyframes cc-breathe { 0%,50% { opacity: 1; } 50.01%,100% { opacity: .45; } }
```

### 4.5 性能预算

| 项 | 开销 |
|---|---|
| 单 120ms tick（glyph + 计时） | 8.3 次/秒，可忽略 |
| 微光 | 纯 CSS，走合成器 |
| 停滞变色 | 一次 transition，2s |
| 新增 DOM | 每轮 5 个节点 |

对比现状：现在的 `chat-thinking-dots` 用了 3 个 `i` + 3 个 `span` + orbit 变换，**新方案节点更少**。

---

## 5. 中文动词表（草案）

不要直译 `Beboppin'` 那种俏皮感，中文用户会觉得出戏。用"专业动作"：

```
推敲 · 梳理 · 推演 · 对焦 · 校验 · 比对
检索 · 归纳 · 串联 · 收敛 · 掂量 · 溯源
```

12 个够用。每轮随机取一个，整轮不变——**"整轮不变"比"每 3 秒换一个"高级得多**，因为换词会让用户以为任务在变。

按模式还能细分：
| 模式 | 动词池 |
|---|---|
| 等响应 | 连接 · 握手 · 取回 |
| 思考 | 推敲 · 推演 · 掂量 · 收敛 |
| 输出 | 组织 · 落笔 · 铺陈 |

---

## 6. 分阶段实施

### P0 · 状态层替换（半天，不动后端）
- 用 `cc-status` 替换现有 `chat-thinking-label` + `chat-thinking-dots` + `chat-thinking-orbit`
- 接入 `requesting` / `responding` 两个真实模式
- 星形 ping-pong + 中文动词 + 用时
- reduced motion 降级
- 删除旧的三点 orbit 代码（约 60 行 CSS + 12 行 JS）

**交付即可看**：发一句话，能看到"✻ 推敲… (0.4s)" → 星形停 → 逐字输出。

### P1 · 思考过程块（1 天，需要决策）
- 可折叠的思考块，标题行复用 `cc-status`
- 完成后 2 秒切成 `✻ 思考了 4.2 秒`，再自动收起
- 需要先定"真思考 / 前端编排"，见第 8 节

### P2 · 细节补全（半天）
- 停滞变色（3s 无进展 → 2s 变红）
- `⏺` 消息前缀
- 工具/检索行（如果 P1 走真思考）
- 对比度与暗色校验

---

## 7. 具体接入点

| 位置 | 现状 | 改法 |
|---|---|---|
| [digital-twin.js:327-351](assets/js/digital-twin.js#L327-L351) | 构建 `chat-thinking-label` + dots + orbit | 换成 `cc-status` 结构 |
| [digital-twin.js:241](assets/js/digital-twin.js#L241) | `fetch` 入口 | 调用前 `setMode("requesting")` |
| [digital-twin.js:641](assets/js/digital-twin.js#L641) | `typeChunk` 开始 | `setMode("responding")`，停表 |
| [digital-twin.js:745](assets/js/digital-twin.js#L745) | 输出收尾 | `setMode("done")`，写"思考了 X 秒" |
| [styles.css:2852-2874](assets/css/styles.css#L2852-L2874) | 微光样式 | 改成随 `data-mode` 变速 |
| [styles.css:2876-2915](assets/css/styles.css#L2876-L2915) | dots / orbit | 删除 |
| [styles.css:2959-2966](assets/css/styles.css#L2959-L2966) | reduced motion | 改成 `●` + 呼吸 |

---

## 8. 待你决策

1. **思考过程要不要真做？**
   - A：前端编排（0 成本，步骤写死）
   - B：后端返回 thinking（要改 prompt + Edge Function）
   - 我的建议：P0 先不碰，P1 再定。P0 的视觉已经能立住。

2. **元信息留多少？**
   - `(1.2s)` 最克制
   - `(1.2s · 深度思考)` 信息更全
   - 我倾向后者，字少但不空。

3. **要不要 `⏺` 消息前缀？**
   加上立刻有 Claude 的骨相，但也可能和你的极简头部冲突。我建议先只加在 AI 这一侧，小一号、灰色。

4. **动词表定稿**
   上面 12 个够不够？要不要更"人"一点（比如"琢磨"）或更"机器"一点（比如"检索"）？

---

## 9. 验收清单

- [ ] 星形旋转无横向抖动（不同字形等宽容器）
- [ ] 一轮内动词不变
- [ ] 用时从 0 起算，结束停在最终值
- [ ] 快速回答（<1s）不会闪一下就没
- [ ] `prefers-reduced-motion` 下只剩静态 ● 和明暗呼吸
- [ ] 深色模式对比度 ≥ 4.5:1
- [ ] 一轮对话结束后无残留 interval（必须 `clearInterval`）
- [ ] 连续 10 轮问答，节点数不增长
