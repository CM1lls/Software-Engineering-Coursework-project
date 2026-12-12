# Qin Shi Huang project – merged build

## Merge decisions
- Jonas's combined `dialogueData.json` and `aiGeneratedData.json` schema is used.
- Jonas's Emperor question pipeline is included. The active question ID is sent with each answer, and the service evaluates the visitor's single submitted answer.
- Jonas's AI provider timeouts, cooldowns, failover and background warm-up are included.
- Jonas's larger trust penalties and question outcomes are retained in the dialogue/question data.
- The original project's frontend layout, modular components, bilingual presentation, background music, death sequence and maximum-trust achievement are retained.
- Trust updates are applied by the backend and returned to the frontend; `/api/chat/state` and `/api/chat/reset` are retained.

## Start the application

Terminal 1:
```bash
cd server
npm install
node server.js
```

Terminal 2:
```bash
cd client
npm install
npm run dev
```

Copy `server/.env.example` to `server/.env` and add the relevant `GEMINI_API_KEY` and/or `GROQ_API_KEY`. Without an AI key, curated dialogue still works, but new AI-generated dialogue and semantic matching are unavailable.

## Important
The original ZIPs are not modified. This merged folder is a new project copy. Dependencies are intentionally excluded from the ZIP; run `npm install` in both `server` and `client`.
