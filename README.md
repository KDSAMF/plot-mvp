# PLOT.

An original, mobile-first interactive-story web app inspired by chat-driven fiction. React + TypeScript frontend, with a small Node server for OpenAI-compatible AI chat.

## Features

- Four original stories with branching scenes and multiple endings
- Live AI character replies through an OpenAI-compatible Chat Completions API
- Scripted fallback when AI is not configured or unavailable
- Search by title, logline, or character
- Genre filtering
- Suggested choices and free-text replies
- Local progress persistence and a Library for continuing stories
- Responsive mobile/desktop layouts and reduced-motion support

## Run with AI

```bash
npm install
cp .env.example .env
```

Edit `.env` and set your own credentials:

```dotenv
AI_API_KEY=your_server_side_key
AI_BASE_URL=https://integrate.api.nvidia.com/v1
AI_MODEL=moonshotai/kimi-k3.1-pro
PORT=8787
```

Then start the API server and Vite frontend:

```bash
npm run dev
```

Open the local URL printed by Vite. The chat header shows **AI connected** when the server is configured. `NVIDIA_API_KEY` and `OPENAI_API_KEY` are also accepted as key aliases.

### Run without an API key

Run `npm install && npm run dev` without creating `.env`. The app uses its scripted story engine and shows **Scripted demo**. No account is required for demo mode.

## Production

```bash
npm run build
npm start
```

The Node server serves both `dist/` and `/api/*` on `PORT` (default `8787`).

## Verify

```bash
npm test
npm run build
npm audit
```

Tests use a mocked OpenAI-compatible provider, so they do not require or expose a live API key.

## AI behavior and privacy

- The AI generates the character's reply text; the local story engine still controls branch progression and endings.
- Only the selected story ID, the last 12 messages, and the current reply are sent to `/api/chat`.
- The server forwards those messages to the configured provider only when AI is enabled.
- API keys exist only in server environment variables and are never returned to the browser.
- Sessions are saved in browser `localStorage` under `plot.sessions.v1`.
- Story images and fonts load from Unsplash and Google Fonts.

For a public deployment, add authentication, persistent rate limiting, abuse monitoring, and provider-specific content controls.

## Main files

- `server/index.mjs` — validated AI proxy, health endpoint, and production static server
- `src/services/aiChat.ts` — frontend API client
- `src/App.tsx` — discovery, details, AI/demo chat, and Library flows
- `src/data/stories.ts` — original demo stories and branch content
- `src/domain/storyEngine.ts` — branching/session logic
- `src/styles.css` — responsive visual system
- `src/App.test.tsx` — end-to-end React behavior tests
- `server/index.test.mjs` — API/proxy contract tests
