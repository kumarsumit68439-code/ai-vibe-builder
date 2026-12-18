# AI Vibe Builder

Open-source AI App Builder inspired by modern vibe-coding tools.

**Chat → Code → Preview** with backend connectors for Supabase, Neon, MongoDB and Firebase.

## Features

- Chat UI for describing apps in natural language
- Code panel with file tree + live editor
- Preview panel
- Backend connection panel (API keys / connection strings)
- Free AI models via Groq (or OpenRouter) — paste your own free key
- Local project persistence (localStorage)
- Ready for Vercel deploy + GitHub

## Quick Start

```bash
git clone https://github.com/kumarsumit68439-code/ai-vibe-builder.git
cd ai-vibe-builder
npm install
npm run dev
```

Open http://localhost:3000

### AI Setup (Free)

1. Go to [console.groq.com](https://console.groq.com) and create a free API key
2. In the app click **Settings** and paste the key
3. Start chatting — the model will generate and update real code files

## Backend Connectors

Click **Connect Backend** and choose:

- **Supabase** → Project URL + Anon key
- **Neon** → Connection string
- **MongoDB** → MongoDB URI
- **Firebase** → Config JSON

The AI receives the backend type so it generates the correct client code (never put service-role secrets in client code).

## Deploy on Vercel

1. Push this repo to your GitHub (already done if you forked)
2. Go to [vercel.com/new](https://vercel.com/new)
3. Import the repository
4. Deploy (no extra env vars required for the MVP)

## Tech Stack

- Next.js 15 (App Router)
- TypeScript
- Tailwind CSS
- Groq / OpenAI-compatible API for code generation

## Roadmap / Next Improvements

- Real Sandpack / WebContainers live preview
- Multi-project dashboard
- GitHub push from inside the app
- Proper MCP / OAuth flows for backends (advanced)
- Streaming responses
- Better multi-file agent planning

---

Built as an open alternative for learning and experimentation.
No payment required.
