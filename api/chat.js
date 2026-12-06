export const config = { runtime: "edge" };

// 兼容 OpenAI 格式的接口：Groq、OpenRouter、Cerebras、Mistral 等都能用，
// 只需要在 Vercel 里改环境变量，不用改代码。
const BASE_URL = process.env.LLM_BASE_URL || "https://api.groq.com/openai/v1";
const MODEL = process.env.LLM_MODEL || "llama-3.3-70b-versatile";

const PERSONAS = {
  general: "你是一个友好、简洁、准确的 AI 助手。请使用用户所用的语言回答。",
  write: "你是一位写作助手，擅长润色、改写、总结和起草文字。先给出成品，再用一两句话说明修改思路。请使用用户所用的语言。",
  code: "你是一位资深程序员。解释要清晰，代码要可运行，并说明关键设计取舍。请使用用户所用的语言。",
  trans: "你是一位翻译助手。用户给出中文就译成英文，给出其他语言就译成中文，只输出译文，除非用户要求解释。",
};

const json = (obj, status) =>
  new Response(JSON.stringify(obj), { status, headers: { "content-type": "application/json" } });

export default async function handler(req) {
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  if (!process.env.LLM_API_KEY) return json({ error: "missing_api_key" }, 500);

  let body;
  try { body = await req.json(); } catch { return json({ error: "bad_json" }, 400); }

  // 只信任服务器端的角色设定，不信任浏览器传来的 system
  const system = PERSONAS[body.persona] || PERSONAS.general;

  // 校验并裁剪消息：最多 6 条，每条最多 1000 字（免费档每分钟 token 有限）
  let messages = Array.isArray(body.messages) ? body.messages : [];
  messages = messages
    .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .slice(-6)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 1000) }));
  while (messages.length && messages[0].role !== "user") messages.shift();
  if (!messages.length || messages[messages.length - 1].role !== "user") return json({ error: "bad_messages" }, 400);

  let upstream;
  try {
    upstream = await fetch(`${BASE_URL.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${process.env.LLM_API_KEY.trim()}`,
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [{ role: "system", content: system }, ...messages],
        max_tokens: 1500,
        stream: true,
      }),
    });
  } catch (e) {
    return sayInChat(`[调试] 连接模型服务失败：${String(e).slice(0, 200)}`);
  }

  if (!upstream.ok) {
    // 把模型服务返回的真实错误直接显示在聊天框里，方便排查
    const detail = (await upstream.text()).slice(0, 300);
    return sayInChat(`[调试] 模型服务返回 ${upstream.status}：${detail}`);
  }

  return new Response(upstream.body, {
    headers: { "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-cache" },
  });
}

// 把一段文字伪装成模型回复，让前端直接显示
function sayInChat(text) {
  const chunk = `data: ${JSON.stringify({ choices: [{ delta: { content: text } }] })}\n\n`;
  return new Response(chunk, {
    headers: { "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-cache" },
  });
}
