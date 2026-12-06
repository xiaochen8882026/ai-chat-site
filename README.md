# AI 聊天网站（免费模型版，默认 Groq）

结构：
- public/index.html  前端页面
- api/chat.js        后端（Vercel Edge Function），调用 OpenAI 兼容接口
- package.json

部署到 Vercel 后，在项目的 Environment Variables 里添加：
- LLM_API_KEY   在 console.groq.com/keys 创建的 Key（必填，不要写进代码）
- LLM_MODEL     可选，默认 llama-3.3-70b-versatile（以 Groq 控制台的模型列表为准）
- LLM_BASE_URL  可选，默认 https://api.groq.com/openai/v1（换成别家免费接口时才需要改）
