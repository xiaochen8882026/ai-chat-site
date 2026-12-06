# AI 聊天网站

结构：
- public/index.html  前端页面
- api/chat.js        后端（Vercel Edge Function），调用 Anthropic API
- package.json

部署到 Vercel 后，需要在项目的 Environment Variables 里添加：
- ANTHROPIC_API_KEY  你的 API Key（必填，不要写进代码）
- MODEL              可选，默认 claude-sonnet-5-5
