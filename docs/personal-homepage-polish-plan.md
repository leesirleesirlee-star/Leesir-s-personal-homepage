# 个人主页细节调整规划

> 目标：优化数字分身文字发光效果、提升页面过渡平滑度、清理冗余代码，不引入新的动效。

---

## 一、现状诊断

### 1.1 技术栈
- 原生 HTML + CSS + JavaScript 单页站点
- 无构建工具，无前端框架
- 核心文件：
  - `index.html`
  - `assets/css/styles.css`（3672 行）
  - `assets/js/main.js`（1782 行）
  - `assets/js/digital-twin.js`（1574 行）

### 1.2 当前发光效果实现
数字分身的"思考中"文字使用 **mask 遮罩扫光**：

```css
.chat-thinking-label::after {
  content: attr(data-text);
  color: var(--accent);
  -webkit-mask-image: linear-gradient(90deg, transparent 0%, transparent 32%, #000 50%, transparent 68%, transparent 100%);
  -webkit-mask-size: 240% 100%;
  animation: chat-thinking-sweep 1.9s linear infinite;
}
@keyframes chat-thinking-sweep {
  from { mask-position: 170% 0; }
  to   { mask-position: -70% 0; }
}
```

**问题**：
- 使用 `mask-image` 实现，遮罩层与文字层叠加，合成成本较高。
- 扫光方向固定为从右到左（`170% → -70%`），与用户期望的"从左到右发光"相反。
- 高光带较窄，且只有单一 accent 色，视觉层次不足。
- 动画曲线为 `linear`，缺少自然的加速/减速感。
- `chat-thinking` keyframes 是死代码，未被引用。

### 1.3 当前页面过渡
- 视图切换：`main.js` 中通过类名切换 + CSS transition。
- 消息进入：`chat-message-in` 0.24s。
- 模态框：透明度 + 位移。
- 返回顶部、导航指示器等均有基础过渡。

**问题**：
- 部分过渡的 `transition-property` 写得过宽（如 `all`），容易触发不必要的重排。
- 缺少统一的 easing 曲线规范，不同组件节奏不一致。
- 滚动监听、ResizeObserver 回调中有强制同步回流。

### 1.4 代码异味（屎山代码）
| 位置 | 问题 |
|---|---|
| `styles.css` | 深色模式下 `.chat-avatar` 被重复定义并覆盖 |
| `styles.css:2959` | `@keyframes chat-thinking` 未被使用 |
| `digital-twin.js` | 每条回答新增 `languageRefreshers` 闭包和 `pagehide` 监听器，无清理 |
| `digital-twin.js` | 操作栏使用超长 HTML 字符串拼接 |
| `main.js` / `coverflow.js` | 多处 `void el.offsetWidth` 强制回流 |
| `styles.css` | 多处永久 `will-change` |
| `index.html` | 首屏加载全部回答渲染库（marked、DOMPurify、KaTeX 等） |

---

## 二、发光效果优化方案

### 2.1 参考案例

调研了 Codex、Nuxt UI、AI Native UI 等实现：

- **Codex TUI**： shimmer 激活时，对可见行做渐变扫光；标题切换时配合淡入淡出，每 3.5s 采样最新可用标题。
- **Nuxt UI ChatShimmer**：使用 `background-clip: text` + 双层渐变背景，通过 `background-position` 动画实现高光扫过；支持 `duration`、`spread` 参数；`prefers-reduced-motion` 下回退为静态文字。
- **AI Native UI 通用方案**：`linear-gradient(90deg, #aaa, #333, #aaa)` + `background-size: 200% auto` + `background-clip: text` + `shine` 动画。

### 2.2 推荐方案：background-clip: text 替代 mask

用 **渐变文字背景** 替代 **mask 遮罩**，理由：
- 少一层伪元素叠加，减少合成层数量。
- `background-position` 动画在多数浏览器可走合成器，性能优于 `mask-position`。
- 更容易做出"从左到右"的柔和流光。
- 天然支持多色高光，视觉层次更丰富。

#### 具体改造

```css
.chat-thinking-label {
  position: relative;
  display: inline-block;
  font-size: 14px;
  letter-spacing: 0.02em;
  /* 底层：柔和次要文字色 */
  color: var(--text-secondary);
  /* 渐变层：accent 高光 */
  background: linear-gradient(
    90deg,
    var(--text-secondary) 0%,
    var(--text-secondary) 35%,
    var(--accent) 50%,
    var(--text-secondary) 65%,
    var(--text-secondary) 100%
  );
  background-size: 220% 100%;
  background-clip: text;
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  animation: chat-thinking-shine 2.4s ease-in-out infinite;
}

@keyframes chat-thinking-shine {
  0%   { background-position: 180% 0; }
  100% { background-position: -80% 0; }
}
```

> 说明：`background-position` 从 `180%` 到 `-80%` 表示高光从右侧进入、左侧离开；若你希望"从左到右发光"，则反转为 `-80% → 180%`。

### 2.3 两种视觉方向供选择

| 方案 | 效果 | 适用场景 |
|---|---|---|
| **A. 柔和流光** | 高光带宽、低饱和、慢速扫过，类似 Nuxt UI | 阅读友好，不分散注意力 |
| **B. 呼吸微光** | 高光带窄、accent 色更亮，配合轻微 opacity 呼吸 | 强调"AI 正在生成"的状态感 |

建议默认采用 **方案 A**，并保留 CSS 变量便于你后续微调：

```css
:root {
  --chat-shimmer-duration: 2.4s;
  --chat-shimmer-spread: 35%; /* 高光带宽度 */
  --chat-shimmer-easing: ease-in-out;
}
```

### 2.4 需要同步调整的地方

1. **删除旧 mask 相关代码**（`chat-thinking-label::after` + `chat-thinking-sweep`）。
2. **删除死代码** `@keyframes chat-thinking`。
3. **打字光标** `.chat-chunk.is-typing::after` 保持现有 caret，不新增效果。
4. **reduced-motion 降级**：`prefers-reduced-motion: reduce` 时关闭动画，回退为静态 `var(--text-secondary)`。

---

## 三、页面过渡优化方案

原则：**只优化现有过渡，不新增动效；统一节奏，减少重排。**

### 3.1 统一 easing 曲线

在 `:root` 中定义全局 motion tokens：

```css
:root {
  --ease-out-quart: cubic-bezier(0.25, 1, 0.5, 1);
  --ease-in-out-quart: cubic-bezier(0.76, 0, 0.24, 1);
  --duration-fast: 160ms;
  --duration-base: 240ms;
  --duration-slow: 400ms;
}
```

将关键过渡统一到这组变量：
- 视图切换：`--duration-base` + `--ease-out-quart`
- 模态框：`--duration-base` + `--ease-out-quart`
- 消息进入：`--duration-fast` + `--ease-out-quart`
- 导航指示器：`--duration-base` + `--ease-in-out-quart`

### 3.2 收窄 transition-property

避免 `transition: all ...`，改为明确属性：

| 元素 | 优化前 | 优化后 |
|---|---|---|
| 按钮 | `transition: all 0.2s ease` | `transition: color 0.16s, background 0.16s, transform 0.16s` |
| 卡片 | `transition: all 0.3s ease` | `transition: transform 0.24s var(--ease-out-quart), box-shadow 0.24s` |
| 输入框 | `transition: all 0.3s ease` | `transition: border-color 0.2s, box-shadow 0.2s` |

### 3.3 视图切换平滑化

当前切换依赖类名替换。建议：
- 使用 `opacity` + `translateY(4px)` 的短暂淡出/淡入。
- 不增加额外动画，仅把现有硬切改为 160-240ms 的交叉淡化。
- 通过 `requestAnimationFrame` 确保两帧之间完成状态切换，避免布局抖动。

### 3.4 滚动相关过渡

- 返回顶部按钮：缓存 `show` 状态，只在状态变化时写 DOM。
- 导航栏滚动状态：用 `IntersectionObserver` 替代或合并到 `requestAnimationFrame` 节流中。

---

## 四、性能优化与代码清理清单

### 4.1 高优先级（建议本次完成）

| 项目 | 文件 | 操作 |
|---|---|---|
| 删除死代码 `chat-thinking` | `styles.css:2959` | 删除未引用 keyframes |
| 修复深色模式 `.chat-avatar` 重复覆盖 | `styles.css` | 合并为单一规则，删除历史补丁 |
| 收窄 `transition: all` | `styles.css` | 全局替换为明确属性 |
| 优化发光效果 | `styles.css` | mask → background-clip: text |
| 清理永久 `will-change` | `styles.css` | 仅在动画前添加，结束后移除；或删除非必要项 |
| 返回顶部按钮 DOM 写入优化 | `main.js` | 缓存状态，变化时才写 |

### 4.2 中优先级（建议本次完成）

| 项目 | 文件 | 操作 |
|---|---|---|
| 打字动画减少字符串重建 | `digital-twin.js` | 用索引切片替代每帧 `slice().join()` |
| 降低自动滚动频率 | `digital-twin.js` | 当前每 6 字符滚动一次，可改为按时间节流或 rAF 末尾滚动 |
| 减少强制同步回流 | `main.js` / `coverflow.js` | 能删则删；必须保留时添加注释说明 |
| 画廊预加载去重 | `coverflow.js` | 用 `Set` 记录已加载 URL，避免重复创建 `Image` |

### 4.3 低优先级（可后续迭代）

| 项目 | 文件 | 操作 |
|---|---|---|
| 按需加载回答渲染库 | `index.html` | 首次打开聊天时再动态加载 marked / DOMPurify / KaTeX |
| `languageRefreshers` 闭包清理 | `digital-twin.js` | 引入 WeakRef 或消息销毁时注销 |
| 单文件拆分 | `main.js` / `digital-twin.js` | 按功能拆分为模块 |
| 服务端语音限流 Map 清理 | `supabase/functions/digital-twin-voice/index.ts` | 添加过期 key 清理 |

---

## 五、实施步骤

### 阶段 1：发光效果改造（预计 30-45 分钟）
1. 备份 `styles.css`。
2. 替换 `.chat-thinking-label` 相关样式。
3. 删除旧 mask 代码和死代码 keyframes。
4. 验证浅色/深色模式、reduced-motion 降级。
5. 微调高光颜色、速度、带宽。

### 阶段 2：页面过渡统一（预计 45-60 分钟）
1. 在 `:root` 定义 motion tokens。
2. 全局搜索 `transition: all`，替换为明确属性。
3. 统一视图切换、模态框、消息进入的时长和 easing。
4. 优化返回顶部按钮和导航栏的滚动状态写入。

### 阶段 3：代码清理与性能微调（预计 60-90 分钟）
1. 合并 `.chat-avatar` 深色模式重复规则。
2. 删除/收敛永久 `will-change`。
3. 优化打字动画字符串处理。
4. 清理 `coverflow.js` 预加载重复问题。
5. 运行现有测试用例，确认功能无回归。

### 阶段 4：验收（预计 30 分钟）
1. 桌面端 Chrome / Safari / Firefox 测试。
2. 移动端 Safari / Chrome 测试。
3. `prefers-reduced-motion` 开启测试。
4. 长会话压力测试（连续问答 20+ 条）。
5. 对比优化前后首屏加载、长会话内存、动画帧率。

---

## 六、预期效果

- **视觉**：思考中文字呈现从左到右的柔和流光，高光层次更自然，与 Codex / Nuxt UI 等现代 AI 产品一致。
- **体验**：页面过渡节奏统一，切换更平滑，无生硬跳变。
- **性能**：减少合成层和重绘，降低长会话内存增长，移动端更省电。
- **代码**：删除死代码和重复覆盖，CSS 更干净，后续维护成本更低。

---

## 七、需要你确认的点

1. **发光方向**：你希望高光是 **从左到右** 还是 **从右到左**？（当前实现为从右到左）
2. **视觉强度**：偏好 **柔和流光**（不抢眼）还是 **呼吸微光**（状态感更强）？
3. **改造范围**：是否接受本次只做前端 CSS/JS 优化，暂不改动 Supabase 后端？
4. **资源加载**：是否愿意把 marked/KaTeX 改为按需加载？这会让首屏更轻，但首次打开聊天会有极短加载延迟。

确认后我将按上述阶段开始实施。
