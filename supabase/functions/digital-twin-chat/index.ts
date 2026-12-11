import { buildInstructions } from "../_shared/prompt.ts";
import { cleanLang, cleanSessionId, logDigitalTwinMessage } from "../_shared/chat-log.ts";

const ARK_ENDPOINT = "https://ark.cn-beijing.volces.com/api/v3/chat/completions";
const MAX_MESSAGE_LENGTH = 500;
const MAX_HISTORY_ITEMS = 8;
const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT = 12;
const requests = new Map<string, number[]>();

const defaultOrigins = [
  "https://leesir-s-personal-homepage.pages.dev",
  "https://leesirleesirlee-star.github.io",
  "http://localhost:8000",
  "http://127.0.0.1:8000",
];

function allowedOrigins(): string[] {
  const configured = (Deno.env.get("ALLOWED_ORIGINS") || "")
    .split(",").map((item) => item.trim()).filter(Boolean);
  return [...new Set([...defaultOrigins, ...configured])];
}

function corsHeaders(origin: string | null): HeadersInit {
  const allowed = origin && allowedOrigins().includes(origin) ? origin : "null";
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}

function json(data: unknown, status: number, origin: string | null): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders(origin), "Content-Type": "application/json" },
  });
}

function withinRateLimit(req: Request): boolean {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  const now = Date.now();
  const recent = (requests.get(ip) || []).filter((time) => now - time < RATE_WINDOW_MS);
  if (recent.length >= RATE_LIMIT) return false;
  recent.push(now);
  requests.set(ip, recent);
  if (requests.size > 1000) {
    for (const [key, times] of requests) {
      if (!times.some((time) => now - time < RATE_WINDOW_MS)) requests.delete(key);
    }
  }
  return true;
}

type HistoryItem = { role: "user" | "assistant"; content: string };
type ModelMessage = { content?: string; reasoning_content?: string; reasoning?: string };

/**
 * 把模型返回的 reasoning 原文切成适合逐条展示的短句。
 * 先按换行/编号切，再按句末标点切；单句过长时按逗号再切一刀。
 * 目标：每步 18—54 字，最多 5 步。
 */
function toThinkingSteps(text: string): string[] {
  if (!text) return [];
  const cleaned = text.replace(/\r/g, "").replace(/[ \t]+\n/g, "\n").trim();
  if (!cleaned) return [];

  const lines = cleaned
    .split(/\n+/)
    .map((line) => line.replace(/^\s*(?:[-*•]\s+|\d{1,2}[.)、]\s*)/, "").trim())
    .filter((line) => line.length > 0);

  // 按句末标点再切
  const sentences: string[] = [];
  for (const line of lines) {
    const parts = line.split(/(?<=[。！？；.!?;])\s*/u).map((p) => p.trim()).filter(Boolean);
    for (const part of parts) sentences.push(part);
  }

  // 过长的句子按逗号切成两段，避免一条塞满
  const fine: string[] = [];
  for (const sentence of sentences) {
    if (sentence.length <= 54) {
      fine.push(sentence);
      continue;
    }
    const pieces = sentence.split(/(?<=[，、,])\s*/u).filter(Boolean);
    let buffer = "";
    for (const piece of pieces) {
      if (buffer && (buffer + piece).length > 54) {
        fine.push(buffer);
        buffer = piece;
      } else {
        buffer += piece;
      }
    }
    if (buffer) fine.push(buffer);
  }

  const META_ONLY = /^(?:最终回答|经再次核验|综上|我会结合|接下来我|下面我|我明确了)/;
  const ASK_PREFIX = /^(?:用户|访客)(?:现在)?问的是[^，,。]{0,40}[，,]\s*/;
  const TOPIC_PREFIX = /^针对(?:这个|该)问题[，,]\s*/;

  const seen = new Set<string>();
  const steps: string[] = [];
  for (const part of fine) {
    let trimmed = part.trim().replace(ASK_PREFIX, "").replace(TOPIC_PREFIX, "").replace(SELF_PREFIX, "").trim();
    if (trimmed.length < 4) continue;
    if (META_ONLY.test(trimmed)) continue;
    const key = trimmed.slice(0, 24);
    if (seen.has(key)) continue;
    seen.add(key);
    if (trimmed.length > 60) trimmed = `${trimmed.slice(0, 58).trimEnd()}…`;
    steps.push(trimmed);
    if (steps.length >= 4) break;
  }
  return steps;
}

function readThinking(message: ModelMessage | undefined): string[] {
  if (!message) return [];
  const raw = (message.reasoning_content || message.reasoning || "").toString().trim();
  return toThinkingSteps(raw);
}

function cleanHistory(value: unknown): HistoryItem[] {
  if (!Array.isArray(value)) return [];
  return value.slice(-MAX_HISTORY_ITEMS).flatMap((item): HistoryItem[] => {
    if (!item || typeof item !== "object") return [];
    const candidate = item as Record<string, unknown>;
    if (candidate.role !== "user" && candidate.role !== "assistant") return [];
    if (typeof candidate.content !== "string" || !candidate.content.trim()) return [];
    return [{ role: candidate.role, content: candidate.content.trim().slice(0, 1200) }];
  });
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(origin) });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405, origin);
  if (origin && !allowedOrigins().includes(origin)) {
    return json({ error: "Origin not allowed", code: "ORIGIN_DENIED" }, 403, origin);
  }
  if (!withinRateLimit(req)) {
    return json({ error: "Too many requests", code: "RATE_LIMIT" }, 429, origin);
  }

  const apiKey = Deno.env.get("ARK_API_KEY");
  const model = Deno.env.get("ARK_MODEL");
  if (!apiKey || !model) {
    return json({ error: "Text service is not configured", code: "NOT_CONFIGURED" }, 503, origin);
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json() as Record<string, unknown>;
  } catch {
    return json({ error: "Invalid JSON", code: "BAD_REQUEST" }, 400, origin);
  }

  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message || message.length > MAX_MESSAGE_LENGTH) {
    return json({ error: "Message is empty or too long", code: "BAD_MESSAGE" }, 400, origin);
  }

  const history = cleanHistory(body.history);
  const requestId = crypto.randomUUID();
  const sessionId = cleanSessionId(body.sessionId, requestId);
  const lang = cleanLang(body.lang);
  const controller = new AbortController();
  const wantsThinking = body.thinking === true;
  const timeout = setTimeout(() => controller.abort(), wantsThinking ? 25_000 : 45_000);
  // 深度思考已下线：默认关闭，即使旧版前端仍传 thinking:true 也直接走快速模式
  const thinkingAllowed = (Deno.env.get("ARK_THINKING") || "off").toLowerCase() === "on";
  // 深度思考可以单独指定一个更快的推理模型；未配置时沿用主模型
  const thinkingModel = Deno.env.get("ARK_THINKING_MODEL") || model;
  // 思考强度：low 明显更快，且思考 token 计入 max_tokens，双重约束可避免 60s+ 长思考
  const thinkingEffort = Deno.env.get("ARK_THINKING_EFFORT") || "low";
  const thinkingMaxTokens = Number(Deno.env.get("ARK_THINKING_MAX_TOKENS") || "1400");
  const thinkingEnabled = thinkingAllowed && wantsThinking;
  const startedAt = Date.now();

  const payload = {
    model,
    messages: [
      { role: "system", content: buildInstructions() },
      ...history,
      { role: "user", content: message },
    ],
    temperature: 0.4,
    max_tokens: 2400,
    stream: false,
  };

  const requestModel = (mode: "think" | "fast", withEffort = true) => {
    const thinking = mode === "think";
    return fetch(ARK_ENDPOINT, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ...payload,
        model: thinking ? thinkingModel : payload.model,
        // 思考 token 与回答共用 max_tokens，深度模式单独收窄，避免无界长思考
        max_tokens: thinking ? thinkingMaxTokens : payload.max_tokens,
        thinking: { type: thinking ? "enabled" : "disabled" },
        // Chat API 用顶层 reasoning_effort（reasoning.effort 属于 Responses API，在这里会被忽略）
        ...(thinking && withEffort ? { reasoning_effort: thinkingEffort } : {}),
      }),
      signal: controller.signal,
    });
  };

  // 深度模式走 SSE：思考与回答边生成边推送，前端不必空等 30 秒
  if (thinkingEnabled && body.stream === true) {
    // 流式路径单独计时：长思考靠 SSE 保活，不能被非流式的 25s 掐断
    clearTimeout(timeout);
    const streamController = new AbortController();
    const streamTimeout = setTimeout(() => streamController.abort(), 70_000);
    const streamUpstream = await fetch(ARK_ENDPOINT, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ...payload,
        model: thinkingModel,
        max_tokens: thinkingMaxTokens,
        thinking: { type: "enabled" },
        reasoning_effort: thinkingEffort,
        stream: true,
      }),
      signal: streamController.signal,
    });

    if (!streamUpstream.ok || !streamUpstream.body) {
      const detail = await streamUpstream.text().catch(() => "");
      console.error(JSON.stringify({
        requestId,
        note: "stream upstream failed",
        status: streamUpstream.status,
        detail: detail.slice(0, 600),
      }));
      return json({ error: "Model request failed", code: "UPSTREAM_ERROR", requestId }, 502, origin);
    }

    const [toClient, toLogger] = streamUpstream.body.tee();

    // 旁路：累积回答文本用于日志与审计，不阻塞推送
    (async () => {
      const reader = toLogger.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let answer = "";
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() || "";
          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith("data:")) continue;
            const chunk = trimmed.slice(5).trim();
            if (!chunk || chunk === "[DONE]") continue;
            try {
              const parsed = JSON.parse(chunk) as {
                choices?: Array<{ delta?: { content?: string } }>;
              };
              const piece = parsed.choices?.[0]?.delta?.content;
              if (piece) answer += piece;
            } catch (_) { /* 忽略半包 */ }
          }
        }
      } catch (_) { /* 流被中断时忽略 */ }
      if (answer.trim()) {
        await logDigitalTwinMessage({
          sessionId,
          requestId,
          question: message,
          answer: answer.trim().slice(0, 3000),
          lang,
          source: "text",
        });
      }
      console.log(JSON.stringify({ requestId, stream: true, answerLength: answer.length }));
    })();

    return new Response(toClient, {
      status: 200,
      headers: {
        ...corsHeaders(origin),
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        "X-Accel-Buffering": "no",
        "X-Request-Id": requestId,
      },
    });
  }

  try {
    let upstream = await requestModel(thinkingEnabled ? "think" : "fast");

    // 兼容不同模型：effort 不被接受 → 去掉 effort 但保留 thinking；thinking 都不支持 → 退回快速模式
    if (!upstream.ok && thinkingEnabled && upstream.status === 400) {
      const detail = await upstream.text();
      if (/reasoning|effort/i.test(detail)) {
        console.warn(JSON.stringify({ requestId, note: "reasoning.effort unsupported, retrying without it" }));
        upstream = await requestModel("think", false);
        if (!upstream.ok && upstream.status === 400) {
          const second = await upstream.text();
          if (/thinking|reasoning|effort/i.test(second)) {
            upstream = await requestModel("fast");
          }
        }
      } else if (/thinking/i.test(detail)) {
        console.warn(JSON.stringify({ requestId, note: "thinking unsupported, retrying without it" }));
        upstream = await requestModel("fast");
      } else {
        console.error(JSON.stringify({ requestId, upstreamStatus: 400, detail: detail.slice(0, 1200) }));
        return json({ error: "Model request failed", code: "UPSTREAM_ERROR", requestId }, 502, origin);
      }
    }

    if (!upstream.ok) {
      const detail = await upstream.text();
      console.error(JSON.stringify({ requestId, upstreamStatus: upstream.status, detail: detail.slice(0, 1200) }));
      return json({ error: "Model request failed", code: "UPSTREAM_ERROR", requestId }, 502, origin);
    }

    const result = await upstream.json() as {
      choices?: Array<{ message?: ModelMessage; finish_reason?: string }>;
      usage?: {
        completion_tokens?: number;
        completion_tokens_details?: { reasoning_tokens?: number };
      };
    };
    const message_ = result.choices?.[0]?.message;
    const answer = message_?.content?.trim();
    if (!answer) {
      console.error(JSON.stringify({ requestId, error: "Empty model response" }));
      return json({ error: "Empty model response", code: "EMPTY_RESPONSE", requestId }, 502, origin);
    }

    const thinking = readThinking(message_);
    const thinkingMs = thinking.length ? Date.now() - startedAt : 0;
    const responseAnswer = answer.slice(0, 3000);

    await logDigitalTwinMessage({
      sessionId,
      requestId,
      question: message,
      answer: responseAnswer,
      lang,
      source: "text",
    });

    const usage = {
      reasoningTokens: result.usage?.completion_tokens_details?.reasoning_tokens ?? 0,
      completionTokens: result.usage?.completion_tokens ?? 0,
      finishReason: result.choices?.[0]?.finish_reason || "",
    };

    console.log(JSON.stringify({
      requestId,
      thinkingSteps: thinking.length,
      thinkingMs,
      answerLength: responseAnswer.length,
      ...usage,
    }));

    return json({ answer: responseAnswer, thinking, thinkingMs, requestId, usage }, 200, origin);
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "AbortError";
    console.error(JSON.stringify({
      requestId,
      error: error instanceof Error ? error.message : String(error),
      thinking: thinkingEnabled,
    }));

    // 深度思考超时或断连时，回退到快速模式，保证访客一定拿到答案
    if (thinkingEnabled) {
      try {
        const retryController = new AbortController();
        const retryTimeout = setTimeout(() => retryController.abort(), 35_000);
        const retry = await fetch(ARK_ENDPOINT, {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ ...payload, thinking: { type: "disabled" } }),
          signal: retryController.signal,
        });
        clearTimeout(retryTimeout);
        if (retry.ok) {
          const retryResult = await retry.json() as {
            choices?: Array<{ message?: ModelMessage }>;
          };
          const retryAnswer = retryResult.choices?.[0]?.message?.content?.trim();
          if (retryAnswer) {
            const responseAnswer = retryAnswer.slice(0, 3000);
            await logDigitalTwinMessage({
              sessionId,
              requestId,
              question: message,
              answer: responseAnswer,
              lang,
              source: "text",
            });
            console.warn(JSON.stringify({ requestId, note: "deep thinking degraded to fast mode" }));
            return json({
              answer: responseAnswer,
              thinking: [],
              thinkingMs: 0,
              degraded: true,
              requestId,
            }, 200, origin);
          }
        }
      } catch (retryError) {
        console.error(JSON.stringify({
          requestId,
          retryError: retryError instanceof Error ? retryError.message : String(retryError),
        }));
      }
    }

    return json({
      error: timedOut ? "Model request timed out" : "Service unavailable",
      code: timedOut ? "TIMEOUT" : "SERVICE_ERROR",
      requestId,
    }, timedOut ? 504 : 500, origin);
  } finally {
    clearTimeout(timeout);
  }
});
