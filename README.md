# PromptPilot V6 — WebApp foundation

A mobile-first prompt-building web app. It converts a user's natural-language goal into a ready-to-copy prompt. It does not execute the underlying task or generate images itself.

## Requirements
- Node.js 20.9 or newer
- An OpenAI API key for live AI responses (configured only on the server)

## Run locally
1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env.local`
3. Put your API key in `.env.local` as `OPENAI_API_KEY=...` (never commit this file and never put the key in browser code)
4. Optional: set `OPENAI_MODEL` to a model enabled for your API account
5. Run `npm run dev` and open the local URL shown in the terminal.

Without an API key, the app intentionally displays a setup error instead of pretending to be AI-powered.

## Tests
Run `npm test`. The built-in Node test suite covers request validation, malformed model output, score bounds, and basic completeness scoring.

## Deployment
Deploy the project to a Node-compatible host such as Vercel. Add `OPENAI_API_KEY` and optional `OPENAI_MODEL` in the host's server-side environment variable settings. Do not use a `NEXT_PUBLIC_` prefix for secrets.

## Current scope and limitations
- Live AI chat and adaptive one-question-at-a-time flow are implemented through the server API route.
- The system prompt separates task type, context, and output format; it also handles correction feedback as context.
- The clarity score is a model-estimated completeness score, not an accuracy score.
- This starter does not yet include accounts, saved history, a persistent database, analytics, payment processing, or production-grade rate limiting/abuse controls.
- Before public launch, add provider-side spend limits, robust rate limiting, monitoring, privacy/terms pages, and security review. Do not collect sensitive personal information.
