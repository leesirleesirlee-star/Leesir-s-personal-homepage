/* Nick 数字分身：方舟文本问答 + 火山 ASR / TTS 半双工语音。密钥不进入浏览器。 */
(function () {
  "use strict";

  var config = null;
  var history = [];
  var chatSessionId = null;
  var sending = false;
  var voice = null;
  var activePlaybackStop = null;
  var activeTypewriter = null;
  var preferredApiBase = null;
  var languageRefreshers = [];

  function t(key) {
    if (!config || typeof config.text !== "function") return key || "";
    return config.text(key);
  }
  function byId(id) { return document.getElementById(id); }
  function scrollToLatest() {
    var scroll = byId("chat-scroll");
    if (scroll) scroll.scrollTop = scroll.scrollHeight;
  }

  function createSessionId() {
    var cryptoObj = window.crypto;
    if (cryptoObj && typeof cryptoObj.randomUUID === "function") return cryptoObj.randomUUID();
    var bytes = new Uint8Array(16);
    if (cryptoObj && typeof cryptoObj.getRandomValues === "function") {
      cryptoObj.getRandomValues(bytes);
    } else {
      for (var i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    var parts = [];
    for (var j = 0; j < bytes.length; j++) parts.push(("0" + bytes[j].toString(16)).slice(-2));
    return parts.join("");
  }

  function getChatSessionId() {
    if (chatSessionId) return chatSessionId;
    try {
      chatSessionId = window.sessionStorage.getItem("nick-digital-twin-session");
      if (!chatSessionId || !/^[A-Za-z0-9_-]{8,64}$/.test(chatSessionId)) {
        chatSessionId = createSessionId();
        window.sessionStorage.setItem("nick-digital-twin-session", chatSessionId);
      }
    } catch (error) {
      chatSessionId = createSessionId();
    }
    return chatSessionId;
  }

  function copyFallback(value) {
    var area = document.createElement("textarea");
    area.value = value;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "-9999px";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.focus();
    area.select();
    area.setSelectionRange(0, area.value.length);
    var copied = false;
    try { copied = document.execCommand("copy"); } catch (error) { copied = false; }
    document.body.removeChild(area);
    if (!copied) return Promise.reject(new Error("Copy unavailable"));
    return Promise.resolve();
  }

  function copyToClipboard(value) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(value).catch(function () {
        return copyFallback(value);
      });
    }
    return copyFallback(value);
  }

  function shareAnswer(value) {
    var shareUrl = window.location.href;
    try {
      var target = new URL(window.location.href);
      target.searchParams.set("view", "chat");
      shareUrl = target.toString();
    } catch (error) {
      /* 保留当前地址。 */
    }
    if (navigator.share) {
      return navigator.share({
        title: "Nick Lee — Digital Twin",
        text: value,
        url: shareUrl
      }).then(function () {
        return { shared: true };
      }).catch(function (error) {
        if (error && error.name === "AbortError") return { cancelled: true };
        return copyToClipboard(value).then(function () { return { copied: true }; });
      });
    }
    return copyToClipboard(value).then(function () { return { copied: true }; });
  }

  function answerHash(value) {
    var hash = 2166136261;
    var text = value || "";
    for (var i = 0; i < text.length; i++) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0).toString(36);
  }

  function readFeedbackState(value) {
    try {
      var stored = window.localStorage.getItem("nick-chat-feedback:" + answerHash(value));
      return stored ? JSON.parse(stored) : {};
    } catch (error) {
      return {};
    }
  }

  function writeFeedbackState(value, patch) {
    try {
      var state = readFeedbackState(value);
      for (var key in patch) {
        if (Object.prototype.hasOwnProperty.call(patch, key)) state[key] = patch[key];
      }
      window.localStorage.setItem("nick-chat-feedback:" + answerHash(value), JSON.stringify(state));
    } catch (error) {
      /* 隐私模式下 localStorage 可能不可用，不阻断界面反馈。 */
    }
  }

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

  function submitChatFeedback(kind, reason, answer) {
    if (/[?&]preview=/.test(window.location.search)) {
      return Promise.resolve();
    }
    if (!config || typeof config.loadSupabase !== "function") {
      return Promise.reject(new Error("Supabase unavailable"));
    }
    var prefix = kind === "love"
      ? "【数字分身回答评价】喜爱"
      : "【数字分身回答报告】原因：" + reason;
    var content = (prefix + "\n\n回答：\n" + (answer || "")).slice(0, 1900);
    return config.loadSupabase().then(function (sb) {
      return sb.from("feedback").insert({
        content: content,
        contact: null,
        relationship: "other",
        device_type: detectDeviceType(),
        device_info: collectDeviceInfo(),
        lang: config.getLang(),
        page: kind === "love" ? "chat-love" : "chat-report"
      });
    }).then(function (result) {
      if (!result || result.error) {
        throw new Error(result && result.error ? result.error.message : "Feedback failed");
      }
    });
  }

  function apiError(message, code, status, retryable) {
    var error = new Error(message || "API request failed");
    error.code = code || "API_ERROR";
    error.status = status || 0;
    error.retryable = !!retryable;
    return error;
  }

  function apiBases() {
    var bases = [];
    function add(base) {
      if (!base) return;
      var clean = String(base).replace(/\/+$/, "");
      if (bases.indexOf(clean) < 0) bases.push(clean);
    }
    add(preferredApiBase);
    add(config.apiBase);
    add(config.functionsUrl);
    add(config.supabaseUrl);
    return bases;
  }

  function functionEndpoint(base, name) {
    if (/\.functions\.supabase\.co$/i.test(base)) return base + "/" + name;
    return base + "/functions/v1/" + name;
  }

  /* 优先同源 Pages Function 反代，失败后回退 Supabase 直连；错误体保留业务 code。 */
  function callFunction(name, options) {
    options = options || {};
    var bases = apiBases();
    var lastError = null;
    var anonKey = config.supabaseAnonKey || "";

    function attempt(index) {
      if (index >= bases.length) {
        return Promise.reject(lastError || apiError("API unavailable", "NETWORK", 0, false));
      }
      var base = bases[index];
      var controller = new AbortController();
      var externalSignal = options.signal;
      var abortedByCaller = false;
      var timer = window.setTimeout(function () {
        controller.abort();
      }, options.timeout || 60000);
      function onExternalAbort() {
        abortedByCaller = true;
        controller.abort();
      }
      if (externalSignal) {
        if (externalSignal.aborted) onExternalAbort();
        else externalSignal.addEventListener("abort", onExternalAbort, { once: true });
      }

      var headers = {
        "apikey": anonKey,
        "Authorization": "Bearer " + anonKey
      };
      var body = options.body;
      if (!(body instanceof FormData)) {
        headers["Content-Type"] = "application/json";
        body = JSON.stringify(body || {});
      }

      return window.fetch(functionEndpoint(base, name), {
        method: "POST",
        headers: headers,
        body: body,
        signal: controller.signal
      }).then(function (response) {
        return response.text().then(function (text) {
          var data = null;
          try { data = JSON.parse(text); } catch (error) { data = null; }
          if (!data) {
            throw apiError("API relay unavailable", "RELAY_UNAVAILABLE", response.status, true);
          }
          if (!response.ok) {
            throw apiError(
              data.error || ("HTTP " + response.status),
              data.code || "HTTP_ERROR",
              response.status,
              response.status === 401 || response.status === 403 || response.status === 404 || response.status >= 500
            );
          }
          preferredApiBase = base;
          window.clearTimeout(timer);
          if (externalSignal) externalSignal.removeEventListener("abort", onExternalAbort);
          return data;
        });
      }).catch(function (error) {
        window.clearTimeout(timer);
        if (externalSignal) externalSignal.removeEventListener("abort", onExternalAbort);
        if (abortedByCaller) throw error;
        if (error && error.name === "AbortError") {
          error = apiError("API request timed out", "TIMEOUT", 0, true);
        }
        if (!error || !error.code) {
          error = apiError(error && error.message, "NETWORK", 0, true);
        }
        lastError = error;
        if (error.retryable && index + 1 < bases.length) return attempt(index + 1);
        throw error;
      });
    }

    return attempt(0);
  }

  function stopActivePlayback() {
    if (!activePlaybackStop) return;
    var stop = activePlaybackStop;
    activePlaybackStop = null;
    stop();
  }

  function closeAllActionMenus(except) {
    var open = document.querySelectorAll(".chat-actions.is-menu-open");
    for (var i = 0; i < open.length; i++) {
      if (except && open[i] === except) continue;
      open[i].classList.remove("is-menu-open");
      var menu = open[i].querySelector(".chat-actions__menu");
      var more = open[i].querySelector('[data-action="more"]');
      var restoreFocus = open[i].contains(document.activeElement);
      if (menu) menu.hidden = true;
      if (more) {
        more.setAttribute("aria-expanded", "false");
        if (restoreFocus) more.focus({ preventScroll: true });
      }
    }
  }

  /* ---------- 状态层：Claude Code 骨架 + 三点轨道 ---------- */
  var CC_FRAMES = ["·", "✢", "✳", "✶", "✻", "✽", "✽", "✻", "✶", "✳", "✢", "·"];
  var CC_VERBS = {
    requesting: ["连接", "取回", "握手", "等待"],
    thinking: ["推敲", "推演", "掂量", "收敛", "检索", "梳理", "对焦", "溯源"],
    responding: ["组织", "落笔", "铺陈"]
  };
  var CC_STALL_MS = 20000;
  var activeCcStatus = null;

  function ccIsZh() {
    var lang = config && config.getLang ? String(config.getLang()).toLowerCase() : "zh";
    return lang.indexOf("zh") === 0;
  }

  function setDeepThinking(on) {
    var btn = byId("chat-deep");
    if (!btn) return;
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    var hint = byId("chat-deep-hint");
    if (hint) hint.textContent = t(on ? "chat.deepOn" : "chat.deepOff");
    try {
      window.localStorage.setItem("nick:deep-thinking", on ? "1" : "0");
    } catch (error) {}
  }

  function isDeepThinking() {
    var btn = byId("chat-deep");
    return !!btn && btn.getAttribute("aria-pressed") === "true";
  }

  function pickThinkingVerb(mode) {
    if (!ccIsZh()) {
      return mode === "thinking" ? "Reasoning" : mode === "responding" ? "Writing" : "Thinking";
    }
    var pool = CC_VERBS[mode] || CC_VERBS.thinking;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function createChevron() {
    var ns = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(ns, "svg");
    svg.setAttribute("class", "cc-chev");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.8");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    svg.hidden = true;
    var path = document.createElementNS(ns, "path");
    path.setAttribute("d", "m6 9 6 6 6-6");
    svg.appendChild(path);
    return svg;
  }

  function startCcStatus(el, mode) {
    var glyph = el.querySelector(".cc-glyph");
    var dots = el.querySelector(".cc-dots");
    var verb = el.querySelector(".cc-verb");
    var timer = el.querySelector(".cc-timer");
    var reduced = window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    var current = mode;
    var startedAt = performance.now();
    var lastProgress = startedAt;
    var frame = 0;
    var alive = true;

    el.dataset.mode = mode;
    el.dataset.stall = "0";
    verb.textContent = pickThinkingVerb(mode);
    if (reduced) glyph.textContent = "●";
    paint();

    function paint() {
      glyph.hidden = current !== "requesting";
      dots.hidden = current !== "thinking";
    }

    function applyMode(next) {
      if (next === current) return;
      current = next;
      el.dataset.mode = next;
      el.dataset.stall = "0";
      if (next === "thinking" || next === "responding") {
        verb.textContent = pickThinkingVerb(next);
      }
      paint();
    }

    var tick = window.setInterval(function () {
      if (!alive) return;
      var seconds = (performance.now() - startedAt) / 1000;

      // 等待超过 2.5 秒自动切到"思考"语气，避免长时间停在"连接"
      if (current === "requesting" && seconds > 2.5) applyMode("thinking");

      if (current === "requesting" && !reduced) {
        glyph.textContent = CC_FRAMES[frame++ % CC_FRAMES.length];
      }
      var text = seconds.toFixed(1) + "s";
      if (timer.textContent !== text) timer.textContent = text;
      if (current !== "done" && performance.now() - lastProgress > CC_STALL_MS) {
        el.dataset.stall = "1";
      }
    }, 120);

    return {
      el: el,
      setMode: applyMode,
      touch: function () {
        lastProgress = performance.now();
        el.dataset.stall = "0";
      },
      elapsed: function () {
        return (performance.now() - startedAt) / 1000;
      },
      stop: function () {
        if (!alive) return;
        alive = false;
        window.clearInterval(tick);
      }
    };
  }

  function playThinkingSteps(status, steps) {
    var el = status.el;
    var chev = el.querySelector(".cc-chev");
    var host = el.querySelector(".cc-steps");
    el.classList.add("cc-has-steps");
    if (chev) chev.hidden = false;
    host.textContent = "";
    for (var i = 0; i < steps.length; i++) {
      var row = document.createElement("div");
      row.className = "cc-step";
      row.style.animationDelay = (i * 90) + "ms";
      var dot = document.createElement("span");
      dot.className = "cc-step-dot";
      dot.setAttribute("aria-hidden", "true");
      var text = document.createElement("span");
      text.className = "cc-step-text";
      text.textContent = steps[i];
      row.appendChild(dot);
      row.appendChild(text);
      host.appendChild(row);
    }
    status.setMode("thinking");
    status.touch();
    el.classList.add("is-open");
    var head = el.querySelector(".cc-head");
    if (head) head.setAttribute("aria-expanded", "true");
    return 180 + steps.length * 90;
  }

  function finishThinking(status, hasSteps, secondsOverride) {
    var el = status.el;
    var seconds = typeof secondsOverride === "number" && secondsOverride >= 0
      ? secondsOverride
      : status.elapsed();
    status.stop();
    el.dataset.mode = "done";
    el.dataset.stall = "0";

    var glyph = el.querySelector(".cc-glyph");
    var dots = el.querySelector(".cc-dots");
    var verb = el.querySelector(".cc-verb");
    var ellipsis = el.querySelector(".cc-ellipsis");
    var meta = el.querySelector(".cc-meta");
    if (!glyph || !verb) return;
    if (glyph) { glyph.hidden = false; glyph.textContent = "✻"; }
    if (dots) dots.hidden = true;
    if (ellipsis) ellipsis.hidden = true;
    if (meta) meta.hidden = true;
    verb.hidden = false;
    if (hasSteps) {
      var template = t("chat.thoughtFor");
      if (!template || template === "chat.thoughtFor") {
        template = ccIsZh() ? "思考了 {seconds} 秒" : "Thought for {seconds}s";
      }
      verb.textContent = template.replace("{seconds}", seconds.toFixed(1));
    } else {
      verb.textContent = ccIsZh() ? "组织回答" : "Writing";
    }
  }

  function dropCcHead(el) {
    var head = el.querySelector(".cc-head");
    var body = el.querySelector(".cc-body");
    if (head) head.remove();
    if (body) body.remove();
    el.classList.remove("cc", "chat-loading", "cc-has-steps", "is-open");
  }

  function markCcNote(el, text) {
    var glyph = el.querySelector(".cc-glyph");
    var dots = el.querySelector(".cc-dots");
    var verb = el.querySelector(".cc-verb");
    var ellipsis = el.querySelector(".cc-ellipsis");
    var meta = el.querySelector(".cc-meta");
    if (glyph) { glyph.hidden = false; glyph.textContent = "✻"; }
    if (dots) dots.hidden = true;
    if (ellipsis) ellipsis.hidden = true;
    if (meta) meta.hidden = true;
    if (verb) { verb.hidden = false; verb.textContent = text; }
  }

  function collapseThinking(el) {
    if (!el.classList.contains("cc-has-steps")) return;
    el.classList.remove("is-open");
    var head = el.querySelector(".cc-head");
    if (head) head.setAttribute("aria-expanded", "false");
  }

  function addMessage(role, text, loading) {
    var row = document.createElement("div");
    row.className = "chat-msg chat-msg--" + (role === "user" ? "user" : "ai");
    if (role !== "user") {
      var avatar = document.createElement("span");
      avatar.className = "chat-avatar";
      avatar.setAttribute("aria-hidden", "true");
      var img = document.createElement("img");
      img.src = "assets/img/avatar-112.jpg";
      img.alt = "";
      img.width = 28;
      img.height = 28;
      avatar.appendChild(img);
      row.appendChild(avatar);
    }
    var bubble = document.createElement("div");
    bubble.className = role === "user" ? "chat-bubble-user" : "chat-bubble-ai";
    var paragraph = document.createElement(role === "user" ? "p" : "div");
    if (role !== "user") paragraph.className = "chat-answer";
    if (loading) {
      paragraph.className = "chat-answer chat-loading";
      paragraph.setAttribute("aria-label", t("chat.thinking"));
      if (role !== "user") {
        paragraph.classList.add("cc");

        var head = document.createElement("div");
        head.className = "cc-head";
        head.setAttribute("role", "button");
        head.setAttribute("tabindex", "0");
        head.setAttribute("aria-expanded", "false");

        var glyph = document.createElement("span");
        glyph.className = "cc-glyph";
        glyph.setAttribute("aria-hidden", "true");
        glyph.textContent = "·";

        var dots = document.createElement("span");
        dots.className = "cc-dots chat-thinking-dots";
        dots.setAttribute("aria-hidden", "true");
        dots.hidden = true;
        var orbit = document.createElement("span");
        orbit.className = "chat-thinking-orbit";
        for (var d = 0; d < 3; d++) {
          var dot = document.createElement("i");
          var core = document.createElement("span");
          dot.appendChild(core);
          orbit.appendChild(dot);
        }
        dots.appendChild(orbit);

        var verb = document.createElement("span");
        verb.className = "cc-verb";
        verb.textContent = pickThinkingVerb("requesting");

        var ellipsis = document.createElement("span");
        ellipsis.className = "cc-ellipsis";
        ellipsis.textContent = "…";

        var meta = document.createElement("span");
        meta.className = "cc-meta";
        var timer = document.createElement("span");
        timer.className = "cc-timer";
        timer.textContent = "0.0s";
        meta.appendChild(document.createTextNode("("));
        meta.appendChild(timer);
        meta.appendChild(document.createTextNode(")"));

        head.appendChild(glyph);
        head.appendChild(dots);
        head.appendChild(verb);
        head.appendChild(ellipsis);
        head.appendChild(meta);
        head.appendChild(createChevron());

        var thinkBody = document.createElement("div");
        thinkBody.className = "cc-body";
        var thinkInner = document.createElement("div");
        thinkInner.className = "cc-inner";
        var thinkSteps = document.createElement("div");
        thinkSteps.className = "cc-steps";
        thinkInner.appendChild(thinkSteps);
        thinkBody.appendChild(thinkInner);

        var answerBody = document.createElement("div");
        answerBody.className = "cc-answer-body";

        paragraph.appendChild(head);
        paragraph.appendChild(thinkBody);
        paragraph.appendChild(answerBody);

        head.addEventListener("click", function () {
          if (!paragraph.classList.contains("cc-has-steps")) return;
          var open = paragraph.classList.toggle("is-open");
          head.setAttribute("aria-expanded", open ? "true" : "false");
        });
        head.addEventListener("keydown", function (event) {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            head.click();
          }
        });
      } else {
        paragraph.textContent = text || "";
      }
    } else {
      paragraph.textContent = text || "";
    }
    bubble.appendChild(paragraph);
    row.appendChild(bubble);
    byId("chat-thread").appendChild(row);
    if (loading && role !== "user") {
      if (activeCcStatus) activeCcStatus.stop();
      activeCcStatus = startCcStatus(paragraph, "requesting");
      paragraph.ccStatus = activeCcStatus;
    }
    scrollToLatest();
    return paragraph;
  }

  function finishActiveTypewriter() {
    if (activeTypewriter) activeTypewriter.finish();
  }

  /* Markdown 会把矩阵行分隔 \\ 当作 Markdown 转义；先把它替换成占位符。 */
  function protectMath(text) {
    var source = String(text || "");
    var store = [];
    var out = "";
    var i = 0;
    while (i < source.length) {
      if (source.substr(i, 3) === "```") {
        var fenceEnd = source.indexOf("```", i + 3);
        if (fenceEnd === -1) { out += source.slice(i); break; }
        out += source.slice(i, fenceEnd + 3);
        i = fenceEnd + 3;
        continue;
      }
      if (source[i] === "`") {
        var codeEnd = source.indexOf("`", i + 1);
        if (codeEnd === -1) { out += source.slice(i); break; }
        out += source.slice(i, codeEnd + 1);
        i = codeEnd + 1;
        continue;
      }
      if (source[i] === "\\" && source[i + 1] === "$") {
        out += source.slice(i, i + 2);
        i += 2;
        continue;
      }
      if (source[i] === "\\") {
        out += source[i++];
        continue;
      }
      if (source.substr(i, 2) === "$$") {
        var displayEnd = source.indexOf("$$", i + 2);
        if (displayEnd !== -1) {
          store.push(source.slice(i, displayEnd + 2));
          out += "@@MATH" + (store.length - 1) + "@@";
          i = displayEnd + 2;
          continue;
        }
      }
      if (source[i] === "$") {
        var inlineEnd = i + 1;
        while (inlineEnd < source.length && source[inlineEnd] !== "$" && source[inlineEnd] !== "\n") inlineEnd++;
        if (inlineEnd < source.length && source[inlineEnd] === "$" && inlineEnd > i + 1) {
          store.push(source.slice(i, inlineEnd + 1));
          out += "@@MATH" + (store.length - 1) + "@@";
          i = inlineEnd + 1;
          continue;
        }
      }
      out += source[i++];
    }
    return { text: out, store: store };
  }

  function restoreMath(html, store) {
    var out = html;
    for (var i = 0; i < store.length; i++) {
      var safe = store[i]
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
      out = out.split("@@MATH" + i + "@@").join(safe);
    }
    return out;
  }

  function renderRichText(paragraph, text) {
    var raw = String(text || "");
    if (!window.marked || !window.DOMPurify) {
      paragraph.textContent = raw;
      return;
    }
    try {
      var protectedText = protectMath(raw);
      var html = window.marked.parse(protectedText.text, { gfm: true, breaks: false });
      var clean = window.DOMPurify.sanitize(html, {
        USE_PROFILES: { html: true },
        FORBID_TAGS: ["img", "iframe", "object", "embed", "form", "input", "button", "video", "audio", "source"],
        FORBID_ATTR: ["style", "onerror", "onload"]
      });
      if (!clean) throw new Error("Empty sanitized HTML");
      paragraph.innerHTML = restoreMath(clean, protectedText.store);
      var links = paragraph.querySelectorAll("a");
      for (var i = 0; i < links.length; i++) {
        links[i].setAttribute("target", "_blank");
        links[i].setAttribute("rel", "noopener noreferrer");
      }
      if (window.renderMathInElement && window.katex) {
        window.renderMathInElement(paragraph, {
          delimiters: [
            { left: "$$", right: "$$", display: true },
            { left: "$", right: "$", display: false }
          ],
          throwOnError: false,
          strict: "ignore",
          ignoredTags: ["script", "noscript", "style", "textarea", "pre", "code"]
        });
        var mathErrors = paragraph.querySelectorAll(".katex-error");
        for (var j = 0; j < mathErrors.length; j++) {
          var fallback = document.createElement("code");
          fallback.textContent = mathErrors[j].textContent || "";
          mathErrors[j].parentNode.replaceChild(fallback, mathErrors[j]);
        }
      }
    } catch (error) {
      console.warn("Digital twin rich text render failed:", error);
      paragraph.textContent = raw;
    }
  }

  function stripForSpeech(text) {
    return String(text || "")
      .replace(/```[\s\S]*?```/g, " 代码片段。")
      .replace(/`([^`]+)`/g, "$1")
      .replace(/\$\$[\s\S]*?\$\$/g, " 公式。")
      .replace(/\$[^$\n]+\$/g, " 公式。")
      .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/^\s{0,3}#{1,6}\s+/gm, "")
      .replace(/^\s{0,3}[-*+]\s+/gm, "")
      .replace(/^\s{0,3}\d+\.\s+/gm, "")
      .replace(/^\s*\|.*\|\s*$/gm, " ")
      .replace(/\*\*|__/g, "")
      .replace(/[*_~]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  /* 富文本识别：仅用于判断某一块是否必须整体渲染。 */
  function containsDisplayMath(text) {
    return /\$\$[\s\S]*?\$\$/.test(String(text || ""));
  }

  /* 把回答切成「可打字文本块」和「必须直接渲染的富文本块」。 */
  function splitAnswerBlocks(source) {
    var text = String(source || "").replace(/\r\n/g, "\n");
    var lines = text.split("\n");
    var blocks = [];
    var buffer = [];
    var i = 0;

    function flushText() {
      if (!buffer.length) return;
      var raw = buffer.join("\n").replace(/^\n+/, "").replace(/\n+$/, "");
      buffer = [];
      if (raw.trim()) blocks.push({ type: "text", raw: raw });
    }

    function isTableSeparator(line) {
      return /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?\s*$/.test(line);
    }

    while (i < lines.length) {
      var line = lines[i];
      var trimmed = line.trim();

      if (/^\s*```/.test(line)) {
        flushText();
        var fence = [line];
        i++;
        while (i < lines.length) {
          fence.push(lines[i]);
          if (/^\s*```/.test(lines[i])) { i++; break; }
          i++;
        }
        blocks.push({ type: "rich", raw: fence.join("\n") });
        continue;
      }

      if (trimmed.indexOf("$$") === 0) {
        flushText();
        var math = [line];
        var closed = trimmed.slice(2).indexOf("$$") >= 0;
        i++;
        while (!closed && i < lines.length) {
          math.push(lines[i]);
          if (lines[i].indexOf("$$") >= 0) closed = true;
          i++;
        }
        blocks.push({ type: "rich", raw: math.join("\n") });
        continue;
      }

      if (line.indexOf("|") >= 0 && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
        flushText();
        var table = [line, lines[i + 1]];
        i += 2;
        while (i < lines.length && lines[i].trim().indexOf("|") === 0) {
          table.push(lines[i]);
          i++;
        }
        blocks.push({ type: "rich", raw: table.join("\n") });
        continue;
      }

      if (!trimmed) {
        flushText();
        i++;
        continue;
      }

      buffer.push(line);
      i++;
    }

    flushText();
    return blocks;
  }

  /* 逐字可见文本：去掉 Markdown 标记，避免打字时闪出 #、**、[]() 等源码。 */
  function markdownToPlain(text) {
    return String(text || "")
      .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/`([^`]+)`/g, "$1")
      .replace(/^\s{0,3}#{1,6}\s+/gm, "")
      .replace(/^\s{0,3}>\s?/gm, "")
      .replace(/^\s{0,3}[-*+]\s+/gm, "• ")
      .replace(/\*\*|__/g, "")
      .replace(/(^|[^\w])\*([^*\n]+)\*/g, "$1$2")
      .replace(/(^|[^\w])_([^_\n]+)_/g, "$1$2")
      .replace(/~~([^~]+)~~/g, "$1")
      .replace(/^\s*([-*_])\1{2,}\s*$/gm, "");
  }

  /* 把一段文本拆成「文字 / 行内公式」：文字继续打字，公式立即交给 KaTeX。 */
  function splitInlineMath(source) {
    var text = String(source || "");
    var parts = [];
    var start = 0;
    var i = 0;

    while (i < text.length) {
      if (text[i] === "\\") { i += 2; continue; }
      if (text[i] === "`") {
        var codeEnd = text.indexOf("`", i + 1);
        i = codeEnd === -1 ? text.length : codeEnd + 1;
        continue;
      }
      if (text.substr(i, 2) === "$$") {
        var displayEnd = text.indexOf("$$", i + 2);
        i = displayEnd === -1 ? text.length : displayEnd + 2;
        continue;
      }
      if (text[i] === "$") {
        var end = i + 1;
        while (end < text.length && text[end] !== "$" && text[end] !== "\n") end++;
        if (end < text.length && text[end] === "$" && end > i + 1) {
          if (i > start) parts.push({ type: "text", value: text.slice(start, i) });
          parts.push({ type: "math", value: text.slice(i, end + 1) });
          i = end + 1;
          start = i;
          continue;
        }
      }
      i++;
    }

    if (start < text.length) parts.push({ type: "text", value: text.slice(start) });
    return parts;
  }

  function renderInlineMath(node) {
    if (!window.renderMathInElement || !window.katex) return;
    try {
      window.renderMathInElement(node, {
        delimiters: [{ left: "$", right: "$", display: false }],
        throwOnError: false,
        strict: "ignore"
      });
    } catch (error) {
      /* 渲染失败时保留公式原文 */
    }
  }

  function typeChunk(container, raw, onDone) {
    var chunk = document.createElement("div");
    chunk.className = "chat-chunk is-typing";
    container.appendChild(chunk);

    var segments = splitInlineMath(raw);
    var segmentIndex = 0;
    var textNode = null;
    var plainText = "";
    var startedAt = null;
    var duration = 0;
    var frameId = null;
    var finished = false;
    var lastScrollAt = 0;
    var raf = window.requestAnimationFrame || function (callback) {
      return window.setTimeout(function () { callback(Date.now()); }, 16);
    };

    function finalize() {
      if (finished) return;
      finished = true;
      if (frameId && window.cancelAnimationFrame) window.cancelAnimationFrame(frameId);
      frameId = null;
      chunk.classList.remove("is-typing");
      renderRichText(chunk, raw);
      onDone();
    }

    function nextSegment() {
      if (finished) return;
      if (segmentIndex >= segments.length) {
        finalize();
        return;
      }
      var segment = segments[segmentIndex++];
      if (segment.type === "math") {
        var math = document.createElement("span");
        math.className = "chat-inline-math";
        math.textContent = segment.value;
        chunk.appendChild(math);
        renderInlineMath(math);
        scrollToLatest();
        window.setTimeout(nextSegment, 60);
        return;
      }
      plainText = markdownToPlain(segment.value);
      if (!plainText.length) {
        window.setTimeout(nextSegment, 0);
        return;
      }
      textNode = document.createTextNode("");
      chunk.appendChild(textNode);
      startedAt = null;
      duration = Math.max(220, Math.min(1600, plainText.length * 7));
      lastScrollAt = 0;
      frameId = raf(step);
    }

    function step(now) {
      if (finished) return;
      if (startedAt === null) startedAt = now;
      var progress = Math.min(1, (now - startedAt) / duration);
      var count = Math.max(1, Math.floor(plainText.length * progress));
      textNode.nodeValue = plainText.substring(0, count);
      if (progress < 1) {
        if (now - lastScrollAt > 120) {
          scrollToLatest();
          lastScrollAt = now;
        }
        frameId = raf(step);
      } else {
        textNode = null;
        plainText = "";
        nextSegment();
      }
    }

    nextSegment();
    return {
      finish: function () {
        if (finished) return;
        if (frameId && window.cancelAnimationFrame) window.cancelAnimationFrame(frameId);
        frameId = null;
        finalize();
      }
    };
  }

  /* 逐字显示回答：普通文字打字；公式 / 表格 / 代码块直接渲染，然后继续往后打。 */
  function typeAnswer(container, answer, onDone) {
    finishActiveTypewriter();
    var text = String(answer || "");
    var reducedMotion = window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    container.dataset.rawAnswer = text;
    var target = container.querySelector ? (container.querySelector(".cc-answer-body") || container) : container;
    var blocks = splitAnswerBlocks(text);
    var blockIndex = 0;
    var activeChunk = null;
    var stopped = false;
    var finished = false;

    function complete() {
      if (finished) return;
      finished = true;
      container.classList.remove("is-typing", "chat-loading");
      container.removeAttribute("aria-busy");
      container.removeAttribute("aria-label");
      activeTypewriter = null;
      if (onDone) onDone();
    }

    function renderBlock(block) {
      var node = document.createElement("div");
      node.className = "chat-chunk chat-chunk--rich";
      target.appendChild(node);
      renderRichText(node, block.raw);
    }

    function renderRemaining() {
      while (blockIndex < blocks.length) renderBlock(blocks[blockIndex++]);
      complete();
    }

    function runNext() {
      if (finished) return;
      if (stopped) {
        renderRemaining();
        return;
      }
      if (blockIndex >= blocks.length) {
        complete();
        return;
      }
      var block = blocks[blockIndex++];
      if (block.type === "rich" || containsDisplayMath(block.raw)) {
        renderBlock(block);
        scrollToLatest();
        window.setTimeout(runNext, 70);
        return;
      }
      activeChunk = typeChunk(target, block.raw, function () {
        activeChunk = null;
        runNext();
      });
    }

    function finishAll() {
      if (finished) return;
      stopped = true;
      if (activeChunk) {
        var chunk = activeChunk;
        activeChunk = null;
        chunk.finish();
        return;
      }
      renderRemaining();
    }

    target.innerHTML = "";
    container.removeAttribute("aria-label");
    container.setAttribute("aria-busy", "true");
    activeTypewriter = { finish: finishAll };

    if (!blocks.length) {
      finishAll();
      return null;
    }
    if (reducedMotion) {
      renderRemaining();
      return null;
    }

    scrollToLatest();
    runNext();
    return activeTypewriter;
  }

  function removeMessage(paragraph) {
    if (paragraph && paragraph.ccStatus) paragraph.ccStatus.stop();
    var bubble = paragraph && paragraph.parentElement;
    var row = bubble && bubble.parentElement;
    if (row) row.remove();
  }

  function hideChips() {
    var chips = byId("chat-chips");
    if (chips) chips.hidden = true;
  }

  function setStatus(key) {
    byId("chat-status").textContent = key ? t(key) : "";
  }

  function setVoiceState(state) {
    var button = byId("chat-voice");
    button.classList.toggle("is-recording", state === "recording");
    button.classList.toggle("is-busy", state !== "idle" && state !== "recording");
    button.setAttribute("aria-label", state === "recording" ? t("chat.voiceStop") : t("chat.voiceStart"));
    button.setAttribute("aria-pressed", state === "recording" ? "true" : "false");
  }

  function setSending(value) {
    sending = value;
    var input = byId("chat-input");
    byId("chat-send").disabled = value || !input.value.trim();
    input.disabled = value;
  }

  function remember(message, answer) {
    history.push({ role: "user", content: message }, { role: "assistant", content: answer });
    history = history.slice(-8);
  }

  function splitReasoning(text) {
    var raw = String(text || "");
    var chunks = [];
    var buf = "";
    for (var i = 0; i < raw.length; i++) {
      var ch = raw.charAt(i);
      buf += ch;
      if ("。！？；\n".indexOf(ch) >= 0) {
        if (buf.trim().length >= 4) chunks.push(buf.trim());
        buf = "";
      }
    }
    if (buf.trim().length >= 4) chunks.push(buf.trim());
    var out = [];
    for (var j = 0; j < chunks.length && out.length < 4; j++) {
      var line = chunks[j].replace(/\s+/g, " ").trim();
      if (!line) continue;
      if (line.length > 62) line = line.slice(0, 60).trim() + "…";
      out.push(line);
    }
    return out;
  }

  function callStreamingFunction(name, options) {
    var bases = apiBases();
    var anonKey = config.supabaseAnonKey || "";
    var controller = new AbortController();
    var gotFirstByte = false;
    var ttfbFired = false;
    // 上游排队时可能一分钟都不吐第一个字：22 秒没有首字节就放弃，前端转快速模式
    var firstByteTimer = window.setTimeout(function () {
      ttfbFired = true;
      controller.abort();
    }, 22000);
    var timer = window.setTimeout(function () { controller.abort(); }, 90000);
    var reasoning = "";
    var answer = "";
    var onReasoning = options.onReasoning;

    return window.fetch(functionEndpoint(bases[0], name), {
      method: "POST",
      headers: {
        "apikey": anonKey,
        "Authorization": "Bearer " + anonKey,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(options.body),
      signal: controller.signal
    }).then(function (response) {
      if (!response.ok) {
        return response.text().then(function (text) {
          var parsed = null;
          try { parsed = JSON.parse(text); } catch (error) {}
          if (parsed && parsed.error) throw apiError(parsed.error, parsed.code || "HTTP", response.status, false);
          throw apiError("Stream request failed", "HTTP", response.status, false);
        });
      }
      if (!response.body) throw apiError("Stream unavailable", "NETWORK", 0, false);

      var reader = response.body.getReader();
      var decoder = new TextDecoder();
      var buffer = "";

      function pump() {
        return reader.read().then(function (result) {
          if (result.done) return;
          buffer += decoder.decode(result.value, { stream: true });
          var lines = buffer.split("\n");
          buffer = lines.pop() || "";
          for (var i = 0; i < lines.length; i++) {
            var line = lines[i].trim();
            if (line.indexOf("data:") !== 0) continue;
            var chunk = line.slice(5).trim();
            if (!chunk || chunk === "[DONE]") continue;
            var parsed = null;
            try { parsed = JSON.parse(chunk); } catch (error) { continue; }
            var delta = (parsed.choices && parsed.choices[0] && parsed.choices[0].delta) || {};
            if (!gotFirstByte && (delta.reasoning_content || delta.content)) {
              gotFirstByte = true;
              window.clearTimeout(firstByteTimer);
            }
            if (delta.reasoning_content) {
              reasoning += delta.reasoning_content;
              if (onReasoning) onReasoning(reasoning);
            }
            if (delta.content) answer += delta.content;
          }
          return pump();
        });
      }

      return pump().then(function () {
        return {
          answer: answer.trim(),
          thinking: splitReasoning(reasoning),
          thinkingMs: 0,
          streamed: true
        };
      });
    }).catch(function (error) {
      if (ttfbFired && !gotFirstByte) {
        throw apiError("Thinking timed out before first token", "TTFB", 0, false);
      }
      throw error;
    }).finally(function () {
      window.clearTimeout(timer);
      window.clearTimeout(firstByteTimer);
    });
  }

  function sendText() {
    var input = byId("chat-input");
    var message = input.value.trim();
    if (!message || sending || voice) return;
    finishActiveTypewriter();
    hideChips();
    var priorHistory = history.slice();
    addMessage("user", message);
    input.value = "";
    setSending(true);
    var loading = addMessage("ai", "…", true);

    var deep = isDeepThinking();
    var liveEl = null;
    var request;

    if (deep) {
      // 深度模式：SSE 边想边推，思考文字实时可见
      request = callStreamingFunction("digital-twin-chat", {
        body: {
          message: message,
          history: priorHistory,
          lang: config.getLang(),
          sessionId: getChatSessionId(),
          thinking: true,
          stream: true
        },
        onReasoning: function (text) {
          var liveStatus = loading.ccStatus;
          if (liveStatus) liveStatus.setMode("thinking");
          if (!liveEl) {
            liveEl = document.createElement("p");
            liveEl.className = "cc-live";
            var head = loading.querySelector(".cc-head");
            if (head && head.parentNode) head.parentNode.insertBefore(liveEl, head.nextSibling);
            else loading.appendChild(liveEl);
          }
          var tail = text.replace(/\s+/g, " ").trim();
          if (tail.length > 46) tail = "…" + tail.slice(-46);
          liveEl.textContent = tail;
        }
      });
    } else {
      request = callFunction("digital-twin-chat", {
        body: {
          message: message,
          history: priorHistory,
          lang: config.getLang(),
          sessionId: getChatSessionId(),
          thinking: false
        },
        timeout: 60000
      });
    }

    function applyAnswer(data) {
      if (!data || !data.answer) throw new Error("Empty response");
      var answer = data.answer;
      var steps = Array.isArray(data.thinking) ? data.thinking.filter(function (step) {
        return typeof step === "string" && step.trim();
      }) : [];
      var status = loading.ccStatus || null;
      var thinkSeconds = status ? status.elapsed() : 0;
      if (typeof data.thinkingMs === "number" && data.thinkingMs > 0) {
        thinkSeconds = data.thinkingMs / 1000;
      }
      remember(message, answer);
      setStatus("");
      loading.classList.remove("chat-loading");
      if (liveEl && liveEl.parentNode) liveEl.parentNode.removeChild(liveEl);
      var delay = 0;
      if (status && steps.length) delay = playThinkingSteps(status, steps);
      window.setTimeout(function () {
        if (status) {
          if (steps.length) {
            finishThinking(status, true, thinkSeconds);
            window.setTimeout(function () { collapseThinking(loading); }, 1200);
          } else if (data.degraded) {
            status.stop();
            markCcNote(loading, ccIsZh() ? "思考超时，已直接作答" : "Thinking timed out, answered directly");
          } else {
            status.stop();
            dropCcHead(loading);
          }
        }
        typeAnswer(loading, answer, function () {
          attachActions(loading.parentElement, loading);
        });
      }, delay);
    }

    function showError(error) {
      console.error("Digital twin text request failed:", error);
      if (loading.ccStatus) loading.ccStatus.stop();
      if (liveEl && liveEl.parentNode) liveEl.parentNode.removeChild(liveEl);
      loading.classList.remove("chat-loading");
      loading.removeAttribute("aria-label");
      loading.textContent = t("chat.textError");
      loading.parentElement.classList.add("chat-bubble-error");
      setStatus("chat.voiceFallback");
    }

    request.then(applyAnswer).catch(function (error) {
      // 深度思考迟迟没有首字节 → 退回快速模式，保证一定有答案
      var shouldFallback = deep && error && (
        error.code === "TTFB" ||
        error.code === "NETWORK" ||
        error.name === "AbortError"
      );
      if (!shouldFallback) {
        showError(error);
        return;
      }
      if (liveEl) {
        liveEl.textContent = ccIsZh()
          ? "思考排队中，先切到快速作答…"
          : "Thinking is queued, switching to fast mode…";
      }
      return callFunction("digital-twin-chat", {
        body: {
          message: message,
          history: priorHistory,
          lang: config.getLang(),
          sessionId: getChatSessionId(),
          thinking: false
        },
        timeout: 60000
      }).then(function (data) {
        if (data) data.degraded = true;
        applyAnswer(data);
      }).catch(showError);
        }).finally(function () {
      setSending(false);
      byId("chat-input").focus();
      scrollToLatest();
    });
  }

  function bytesFromBase64(value) {
    var binary = atob(value);
    var bytes = new Uint8Array(binary.length);
    for (var i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  }

  function encodeWav(audioBuffer) {
    var outputRate = 16000;
    var ratio = audioBuffer.sampleRate / outputRate;
    var length = Math.max(1, Math.floor(audioBuffer.length / ratio));
    var samples = new Float32Array(length);
    for (var i = 0; i < length; i++) {
      var position = i * ratio;
      var left = Math.floor(position);
      var right = Math.min(left + 1, audioBuffer.length - 1);
      var mix = position - left;
      var sum = 0;
      for (var channel = 0; channel < audioBuffer.numberOfChannels; channel++) {
        var data = audioBuffer.getChannelData(channel);
        sum += data[left] * (1 - mix) + data[right] * mix;
      }
      samples[i] = sum / audioBuffer.numberOfChannels;
    }

    var buffer = new ArrayBuffer(44 + samples.length * 2);
    var view = new DataView(buffer);
    function writeString(offset, value) {
      for (var j = 0; j < value.length; j++) view.setUint8(offset + j, value.charCodeAt(j));
    }
    writeString(0, "RIFF");
    view.setUint32(4, 36 + samples.length * 2, true);
    writeString(8, "WAVE");
    writeString(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, outputRate, true);
    view.setUint32(28, outputRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeString(36, "data");
    view.setUint32(40, samples.length * 2, true);
    for (var k = 0; k < samples.length; k++) {
      var sample = Math.max(-1, Math.min(1, samples[k]));
      view.setInt16(44 + k * 2, sample < 0 ? sample * 32768 : sample * 32767, true);
    }
    return new Blob([buffer], { type: "audio/wav" });
  }

  function normalizeRecording(blob, mimeType) {
    if (mimeType.indexOf("audio/ogg") === 0) return Promise.resolve(blob);
    var AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return Promise.reject(new Error("AudioContext unavailable"));
    var context = new AudioContextClass();
    return blob.arrayBuffer().then(function (data) {
      return context.decodeAudioData(data);
    }).then(function (decoded) {
      return encodeWav(decoded);
    }).finally(function () {
      if (context.state !== "closed") context.close();
    });
  }

  function stopMedia() {
    if (!voice) return;
    if (voice.maxTimer) clearTimeout(voice.maxTimer);
    if (voice.stream) voice.stream.getTracks().forEach(function (track) { track.stop(); });
    voice.stream = null;
  }

  function resetVoice() {
    stopMedia();
    voice = null;
    setVoiceState("idle");
    setSending(false);
  }

  function failVoice(key, loading, bubbleKey) {
    if (loading) {
      if (loading.ccStatus) loading.ccStatus.stop();
      loading.classList.remove("chat-loading");
      loading.textContent = t(bubbleKey || "chat.voiceError");
      loading.parentElement.classList.add("chat-bubble-error");
    }
    resetVoice();
    setStatus(key || "chat.voiceFallback");
  }

  function createAudio(audioBase64) {
    var bytes = bytesFromBase64(audioBase64);
    var objectUrl = URL.createObjectURL(new Blob([bytes], { type: "audio/mp3" }));
    var nextAudio = new Audio(objectUrl);
    nextAudio.preload = "metadata";
    return { audio: nextAudio, objectUrl: objectUrl };
  }

  function attachActions(bubble, paragraph, audioBase64) {
    if (!bubble || !paragraph || bubble.querySelector(".chat-actions")) return;

    var answerText = paragraph.dataset.rawAnswer || paragraph.textContent || "";
    var feedback = readFeedbackState(answerText);
    var audio = null;
    var objectUrl = null;
    var generationAbort = null;
    var generating = false;
    var hintTimer = null;
    var reporting = false;

    if (audioBase64) {
      try {
        var created = createAudio(audioBase64);
        audio = created.audio;
        objectUrl = created.objectUrl;
      } catch (error) {
        console.error("Digital twin audio setup failed:", error);
      }
    }

    var actions = document.createElement("div");
    actions.className = "chat-actions";
    actions.setAttribute("role", "group");
    actions.innerHTML = [
      '<button class="chat-action" type="button" data-action="copy">',
        '<svg class="chat-action__copy" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">',
          '<rect x="8.5" y="8.5" width="11.5" height="11.5" rx="3"></rect>',
          '<path d="M5.8 15.5H5A2.5 2.5 0 0 1 2.5 13V5A2.5 2.5 0 0 1 5 2.5h8A2.5 2.5 0 0 1 15.5 5v.8"></path>',
        '</svg>',
        '<svg class="chat-action__check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">',
          '<path d="m5 12.5 4.3 4.3L19 7"></path>',
        '</svg>',
      '</button>',
      '<div class="chat-actions__speak-wrap">',
        '<button class="chat-action" type="button" data-action="speak">',
          '<span class="chat-action__speaker" aria-hidden="true">',
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">',
              '<path d="M11.2 4.5 6.8 8.1H3.6v7.8h3.2l4.4 3.6V4.5Z"></path>',
              '<path d="M15.2 8.7a4.7 4.7 0 0 1 0 6.6"></path>',
              '<path d="M18.2 6a8.6 8.6 0 0 1 0 12"></path>',
            '</svg>',
          '</span>',
          '<span class="chat-action__wave" aria-hidden="true"><i></i><i></i><i></i><i></i></span>',
        '</button>',
        '<span class="chat-action__hint" role="status" aria-live="polite" hidden></span>',
      '</div>',
      '<button class="chat-action" type="button" data-action="share">',
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">',
          '<path d="M12 15V3.5"></path>',
          '<path d="m7.7 7.8 4.3-4.3 4.3 4.3"></path>',
          '<path d="M5 12.5v6A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5v-6"></path>',
        '</svg>',
      '</button>',
      '<div class="chat-actions__more-wrap">',
        '<button class="chat-action" type="button" data-action="more" aria-haspopup="menu" aria-expanded="false">',
          '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">',
            '<circle cx="5.5" cy="12" r="1.55"></circle>',
            '<circle cx="12" cy="12" r="1.55"></circle>',
            '<circle cx="18.5" cy="12" r="1.55"></circle>',
          '</svg>',
        '</button>',
        '<div class="chat-actions__menu" role="menu" hidden>',
          '<div class="chat-actions__main">',
            '<button class="chat-actions__item" type="button" role="menuitemcheckbox" data-action="love" aria-checked="false">',
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">',
                '<path d="M20.8 5.8a5.2 5.2 0 0 0-7.4 0L12 7.2l-1.4-1.4a5.2 5.2 0 1 0-7.4 7.4L12 22l8.8-8.8a5.2 5.2 0 0 0 0-7.4Z"></path>',
              '</svg>',
              '<span class="chat-actions__label"></span>',
            '</button>',
            '<button class="chat-actions__item" type="button" role="menuitem" data-action="report">',
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">',
                '<path d="M5 21V4"></path>',
                '<path d="M5 5.5c4-2.5 7-2.5 11 0s5.5 1.5 5.5 1.5v8c-3.5 0-6.5-2-10.5 0S5 17 5 17"></path>',
              '</svg>',
              '<span class="chat-actions__label"></span>',
              '<svg class="chat-actions__chevron" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">',
                '<path d="m6 3.5 4.5 4.5L6 12.5"></path>',
              '</svg>',
            '</button>',
          '</div>',
          '<div class="chat-actions__report" hidden>',
            '<button class="chat-actions__back" type="button" data-action="back">',
              '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">',
                '<path d="M10 3.5 5.5 8l4.5 4.5"></path>',
              '</svg>',
              '<span></span>',
            '</button>',
            '<p class="chat-actions__menu-title chat-actions__menu-title--report"></p>',
            '<button class="chat-actions__reason" type="button" data-reason="inaccurate"></button>',
            '<button class="chat-actions__reason" type="button" data-reason="offtopic"></button>',
            '<button class="chat-actions__reason" type="button" data-reason="inappropriate"></button>',
          '</div>',
          '<p class="chat-actions__note" role="status" aria-live="polite"></p>',
        '</div>',
      '</div>'
    ].join("");
    bubble.appendChild(actions);

    var copyBtn = actions.querySelector('[data-action="copy"]');
    var speakBtn = actions.querySelector('[data-action="speak"]');
    var speakHint = actions.querySelector(".chat-action__hint");
    var shareBtn = actions.querySelector('[data-action="share"]');
    var moreBtn = actions.querySelector('[data-action="more"]');
    var menu = actions.querySelector(".chat-actions__menu");
    var mainPanel = actions.querySelector(".chat-actions__main");
    var reportPanel = actions.querySelector(".chat-actions__report");
    var reportTitle = actions.querySelector(".chat-actions__menu-title--report");
    var backBtn = actions.querySelector('[data-action="back"]');
    var loveBtn = actions.querySelector('[data-action="love"]');
    var loveLabel = loveBtn.querySelector(".chat-actions__label");
    var reportBtn = actions.querySelector('[data-action="report"]');
    var note = actions.querySelector(".chat-actions__note");
    var reasons = actions.querySelectorAll(".chat-actions__reason");

    function refreshLanguage() {
      actions.setAttribute("aria-label", t("chat.actionsLabel"));
      copyBtn.setAttribute("aria-label", t("chat.copy"));
      copyBtn.title = t("chat.copy");
      shareBtn.setAttribute("aria-label", t("chat.share"));
      shareBtn.title = t("chat.share");
      moreBtn.setAttribute("aria-label", t("chat.more"));
      moreBtn.title = t("chat.more");
      menu.setAttribute("aria-label", t("chat.more"));
      loveLabel.textContent = feedback.loved ? t("chat.loved") : t("chat.love");
      reportBtn.querySelector(".chat-actions__label").textContent = t("chat.report");
      backBtn.querySelector("span").textContent = t("chat.reportBack");
      reportTitle.textContent = t("chat.reportTitle");
      actions.querySelector('[data-reason="inaccurate"]').textContent = t("chat.reportInaccurate");
      actions.querySelector('[data-reason="offtopic"]').textContent = t("chat.reportOffTopic");
      actions.querySelector('[data-reason="inappropriate"]').textContent = t("chat.reportInappropriate");
      renderSpeaking(speakBtn.classList.contains("is-playing"));
    }
    languageRefreshers.push(refreshLanguage);
    refreshLanguage();

    function currentAnswer() {
      return paragraph.dataset.rawAnswer || paragraph.textContent || "";
    }

    function speechText() {
      var plain = stripForSpeech(currentAnswer());
      if (plain) return plain;
      return config.getLang() === "en"
        ? "This answer is mainly a formula; please read it in the chat."
        : "这条回答主要包含公式，建议直接查看文字。";
    }

    function hideHint() {
      if (hintTimer) {
        window.clearTimeout(hintTimer);
        hintTimer = null;
      }
      speakHint.hidden = true;
      speakHint.textContent = "";
      speakHint.className = "chat-action__hint";
    }

    function showHint(key, options) {
      options = options || {};
      if (hintTimer) {
        window.clearTimeout(hintTimer);
        hintTimer = null;
      }
      speakHint.hidden = false;
      speakHint.textContent = t(key);
      speakHint.className = "chat-action__hint" + (options.error ? " is-error" : "");
      if (options.timeout) {
        hintTimer = window.setTimeout(hideHint, options.timeout);
      }
    }

    function renderSpeaking(playing) {
      speakBtn.classList.toggle("is-playing", playing);
      speakBtn.classList.toggle("is-generating", generating);
      actions.classList.toggle("is-speech-generating", generating);
      speakBtn.setAttribute("aria-pressed", playing ? "true" : "false");
      speakBtn.setAttribute("aria-busy", generating ? "true" : "false");
      var label = generating
        ? t("chat.audioGenerating")
        : (playing ? t("chat.audioPause") : t(audio ? "chat.audioPlay" : "chat.audioGenerate"));
      speakBtn.setAttribute("aria-label", label);
      speakBtn.title = label;
    }

    function stopGeneration() {
      if (generationAbort) {
        var controller = generationAbort;
        generationAbort = null;
        controller.abort();
      }
      if (generating) {
        generating = false;
        renderSpeaking(false);
        hideHint();
      }
    }

    function stopOwnPlayback() {
      stopGeneration();
      if (audio && !audio.paused) audio.pause();
      renderSpeaking(false);
      if (activePlaybackStop === stopOwnPlayback) activePlaybackStop = null;
    }

    function bindAudioEvents() {
      if (!audio || audio.getAttribute("data-bound") === "true") return;
      audio.setAttribute("data-bound", "true");
      audio.addEventListener("play", function () {
        hideHint();
        renderSpeaking(true);
      });
      audio.addEventListener("pause", function () {
        if (audio.ended) return;
        renderSpeaking(false);
      });
      audio.addEventListener("ended", function () {
        if (activePlaybackStop === stopOwnPlayback) activePlaybackStop = null;
        renderSpeaking(false);
      });
      audio.addEventListener("error", function () {
        if (activePlaybackStop === stopOwnPlayback) activePlaybackStop = null;
        renderSpeaking(false);
        showHint("chat.audioFailed", { error: true, timeout: 2600 });
      });
    }

    function startAudio() {
      if (!audio) return;
      try { audio.currentTime = 0; } catch (error) { /* metadata 尚未就绪时忽略。 */ }
      audio.play().catch(function (error) {
        console.error("Digital twin audio playback failed:", error);
        renderSpeaking(false);
        showHint("chat.audioFailed", { error: true, timeout: 2600 });
      });
    }

    function generateAudio() {
      if (generating) return;
      stopActivePlayback();
      activePlaybackStop = stopOwnPlayback;
      generating = true;
      generationAbort = new AbortController();
      var controller = generationAbort;
      renderSpeaking(false);
      showHint("chat.audioGenerating");

      callFunction("digital-twin-tts", {
        body: { text: speechText(), lang: config.getLang() },
        timeout: 60000,
        signal: controller.signal
      }).then(function (data) {
        if (generationAbort !== controller) return;
        if (!data || !data.audioBase64) throw apiError("No audio returned", "TTS_EMPTY", 0, false);
        var created = createAudio(data.audioBase64);
        audio = created.audio;
        objectUrl = created.objectUrl;
        bindAudioEvents();
        generationAbort = null;
        generating = false;
        renderSpeaking(false);
        startAudio();
      }).catch(function (error) {
        if (generationAbort !== controller) return;
        generationAbort = null;
        generating = false;
        if (activePlaybackStop === stopOwnPlayback) activePlaybackStop = null;
        renderSpeaking(false);
        if (error && error.name === "AbortError") return;
        console.error("Digital twin voice generation failed:", error);
        showHint("chat.audioGenerateFailed", { error: true, timeout: 3000 });
      });
    }

    copyBtn.addEventListener("click", function () {
      copyToClipboard(currentAnswer()).then(function () {
        copyBtn.classList.add("is-success");
        window.setTimeout(function () { copyBtn.classList.remove("is-success"); }, 1500);
        setStatus("chat.copied");
      }).catch(function (error) {
        console.error("Digital twin copy failed:", error);
        setStatus("chat.copyFailed");
      });
    });

    speakBtn.addEventListener("click", function () {
      if (generating) {
        stopOwnPlayback();
        return;
      }
      if (audio) {
        if (!audio.paused) {
          stopOwnPlayback();
          return;
        }
        stopActivePlayback();
        activePlaybackStop = stopOwnPlayback;
        startAudio();
        return;
      }
      generateAudio();
    });

    shareBtn.addEventListener("click", function () {
      shareAnswer(currentAnswer()).then(function (result) {
        if (!result || result.cancelled) return;
        setStatus(result.copied ? "chat.shareCopied" : "chat.shared");
      }).catch(function (error) {
        console.error("Digital twin share failed:", error);
        setStatus("chat.copyFailed");
      });
    });

    function setMenuOpen(open) {
      if (open) {
        closeAllActionMenus(actions);
        actions.classList.add("is-menu-open");
      } else {
        actions.classList.remove("is-menu-open");
      }
      menu.hidden = !open;
      moreBtn.setAttribute("aria-expanded", open ? "true" : "false");
      if (open) {
        mainPanel.hidden = false;
        reportPanel.hidden = true;
        note.className = "chat-actions__note";
        note.textContent = feedback.reported ? t("chat.alreadyReported") : "";
        menu.classList.remove("chat-actions__menu--below");
        var scroll = byId("chat-scroll");
        if (scroll) {
          var menuRect = menu.getBoundingClientRect();
          var scrollRect = scroll.getBoundingClientRect();
          if (menuRect.top < scrollRect.top + 8) menu.classList.add("chat-actions__menu--below");
        }
        return;
      }
      if (actions.contains(document.activeElement)) {
        moreBtn.focus({ preventScroll: true });
      }
    }

    moreBtn.addEventListener("click", function (event) {
      event.stopPropagation();
      var open = menu.hidden;
      setMenuOpen(open);
      if (open) {
        var first = mainPanel.querySelector("button");
        if (first) first.focus({ preventScroll: true });
      }
    });

    reportBtn.addEventListener("click", function () {
      if (feedback.reported) {
        note.className = "chat-actions__note";
        note.textContent = t("chat.alreadyReported");
        return;
      }
      mainPanel.hidden = true;
      reportPanel.hidden = false;
      note.className = "chat-actions__note";
      note.textContent = "";
      setStatus("");
      if (reasons.length) reasons[0].focus();
    });

    backBtn.addEventListener("click", function () {
      reportPanel.hidden = true;
      mainPanel.hidden = false;
      note.className = "chat-actions__note";
      note.textContent = "";
      reportBtn.focus();
    });

    loveBtn.addEventListener("click", function () {
      if (feedback.loved) {
        setMenuOpen(false);
        setStatus("chat.loved");
        return;
      }
      feedback.loved = true;
      writeFeedbackState(answerText, { loved: true });
      loveBtn.classList.add("is-loved");
      loveBtn.setAttribute("aria-checked", "true");
      loveLabel.textContent = t("chat.loved");
      setMenuOpen(false);
      setStatus("chat.loveThanks");
      submitChatFeedback("love", "", currentAnswer()).catch(function (error) {
        console.error("Digital twin love feedback failed:", error);
        setStatus("chat.feedbackFailed");
      });
    });

    for (var r = 0; r < reasons.length; r++) {
      reasons[r].addEventListener("click", function () {
        if (reporting || feedback.reported) return;
        var reasonKey = this.getAttribute("data-reason");
        var reasonLabels = {
          inaccurate: "chat.reportInaccurate",
          offtopic: "chat.reportOffTopic",
          inappropriate: "chat.reportInappropriate"
        };
        reporting = true;
        for (var j = 0; j < reasons.length; j++) reasons[j].disabled = true;
        note.className = "chat-actions__note";
        note.textContent = t("chat.reportSending");
        submitChatFeedback("report", t(reasonLabels[reasonKey]), currentAnswer()).then(function () {
          feedback.reported = true;
          writeFeedbackState(answerText, { reported: true });
          note.className = "chat-actions__note is-success";
          note.textContent = t("chat.reportThanks");
          setStatus("chat.reportThanks");
          window.setTimeout(function () { setMenuOpen(false); }, 1600);
        }).catch(function (error) {
          console.error("Digital twin report failed:", error);
          reporting = false;
          for (var k = 0; k < reasons.length; k++) reasons[k].disabled = false;
          note.className = "chat-actions__note is-error";
          note.textContent = t("chat.feedbackFailed");
          setStatus("chat.feedbackFailed");
        });
      });
    }

    bindAudioEvents();

    if (feedback.loved) {
      loveBtn.classList.add("is-loved");
      loveBtn.setAttribute("aria-checked", "true");
      loveLabel.textContent = t("chat.loved");
    }

    window.addEventListener("pagehide", function () {
      stopOwnPlayback();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    }, { once: true });

    renderSpeaking(false);
  }

  function processRecording(blob, mimeType) {
    if (!voice) return;
    finishActiveTypewriter();
    var current = voice;
    if (Date.now() - current.startedAt < 350 || blob.size === 0) {
      failVoice("chat.voiceTooShort");
      return;
    }
    setVoiceState("processing");
    setStatus("chat.processing");
    var question = addMessage("user", t("chat.transcribing"), true);
    var loading = addMessage("ai", "…", true);
    normalizeRecording(blob, mimeType).then(function (audioBlob) {
      if (audioBlob.size > 8 * 1024 * 1024) throw new Error("Audio too large");
      var form = new FormData();
      form.append("audio", audioBlob, audioBlob.type.indexOf("ogg") >= 0 ? "question.ogg" : "question.wav");
      form.append("history", JSON.stringify(history.slice(-6)));
      form.append("lang", config.getLang());
      form.append("sessionId", getChatSessionId());
      return callFunction("digital-twin-voice", { body: form, timeout: 90000 });
    }).then(function (data) {
      if (!data || !data.answer) throw apiError("Incomplete voice response", "EMPTY_RESPONSE", 502, false);
      question.classList.remove("chat-loading");
      question.textContent = data.transcript || t("chat.noTranscript");
      loading.classList.remove("chat-loading");
      if (loading.ccStatus) loading.ccStatus.stop();
      dropCcHead(loading);
      if (data.transcript) remember(data.transcript, data.answer);
      resetVoice();
      typeAnswer(loading, data.answer, function () {
        attachActions(loading.parentElement, loading, data.audioBase64 || null);
        setStatus(data.audioBase64 ? "chat.voiceReady" : "chat.audioOnDemand");
        scrollToLatest();
      });
    }).catch(function (error) {
      console.error("Digital twin voice request failed:", error);
      removeMessage(question);
      var code = error && error.code;
      if (code === "ASR_EMPTY") {
        failVoice("chat.voiceNotRecognized", loading, "chat.voiceNotRecognized");
        return;
      }
      if (code === "NETWORK" || code === "TIMEOUT" || code === "RELAY_UNAVAILABLE") {
        failVoice("chat.voiceNetworkError", loading, "chat.voiceNetworkError");
        return;
      }
      failVoice("chat.voiceError", loading, "chat.voiceError");
    });
  }

  function startVoice() {
    if (voice) {
      if (voice.recorder && voice.recorder.state === "recording") {
        voice.recorder.stop();
        setVoiceState("processing");
        setStatus("chat.processing");
      }
      return;
    }
    if (sending) return;
    if (!navigator.mediaDevices || !window.MediaRecorder || !window.FormData) {
      setStatus("chat.voiceUnsupported");
      return;
    }
    finishActiveTypewriter();
    stopActivePlayback();
    hideChips();
    setSending(true);
    setVoiceState("processing");
    setStatus("chat.voiceConnecting");
    navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true }
    }).then(function (stream) {
      var preferred = "audio/ogg;codecs=opus";
      var mimeType = MediaRecorder.isTypeSupported(preferred) ? preferred : "";
      var recorder = new MediaRecorder(stream, mimeType ? { mimeType: preferred } : undefined);
      voice = { recorder: recorder, stream: stream, chunks: [], mimeType: mimeType, startedAt: Date.now(), maxTimer: null };
      var session = voice;
      recorder.addEventListener("dataavailable", function (event) {
        if (event.data && event.data.size) session.chunks.push(event.data);
      });
      recorder.addEventListener("stop", function () {
        var current = voice;
        if (!current) return;
        var actualType = recorder.mimeType || current.mimeType || "audio/webm";
        var blob = new Blob(current.chunks, { type: actualType });
        stopMedia();
        processRecording(blob, actualType);
      });
      recorder.addEventListener("error", function () { failVoice("chat.voiceError"); });
      recorder.start(250);
      voice.maxTimer = setTimeout(function () {
        if (voice && voice.recorder.state === "recording") voice.recorder.stop();
      }, 30000);
      setVoiceState("recording");
      setStatus("chat.listening");
    }).catch(function () {
      failVoice("chat.micError");
    });
  }

  function init(options) {
    config = options;
    var input = byId("chat-input");
    if (!input) return;
    byId("chat-send").addEventListener("click", sendText);
    byId("chat-voice").addEventListener("click", startVoice);
    var deepBtn = byId("chat-deep");
    if (deepBtn) {
      var storedDeep = null;
      try { storedDeep = window.localStorage.getItem("nick:deep-thinking"); } catch (error) {}
      setDeepThinking(storedDeep === "1");
      deepBtn.addEventListener("click", function () {
        setDeepThinking(deepBtn.getAttribute("aria-pressed") !== "true");
      });
    }
    input.addEventListener("input", function () {
      byId("chat-send").disabled = sending || !input.value.trim();
    });
    input.addEventListener("keydown", function (event) {
      if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
        event.preventDefault();
        sendText();
      }
    });
    var chips = document.querySelectorAll(".chat-chip");
    for (var i = 0; i < chips.length; i++) {
      chips[i].addEventListener("click", function () {
        if (sending || voice) return;
        input.value = this.textContent;
        byId("chat-send").disabled = false;
        input.focus();
      });
    }
    var greeting = document.querySelector("#chat-thread .chat-bubble-ai");
    if (greeting) {
      var greetingText = greeting.querySelector("p");
      if (greetingText) attachActions(greeting, greetingText);
    }
    document.addEventListener("click", function (event) {
      if (!event.target.closest(".chat-actions__more-wrap")) closeAllActionMenus();
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeAllActionMenus();
    });
    document.addEventListener("visibilitychange", function () {
      if (document.hidden && voice && voice.recorder && voice.recorder.state === "recording") {
        voice.recorder.stop();
      }
    });
  }

  window.NickDigitalTwin = {
    init: init,
    refreshLanguage: function () {
      if (!config) return;
      for (var i = 0; i < languageRefreshers.length; i++) languageRefreshers[i]();
      setDeepThinking(isDeepThinking());
    }
  };
})();
