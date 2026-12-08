# Decodify — Deploy Notes

Everything about building and hosting lives here.

## Prerequisites
- Node **>= 22.12.0** (`node -v`), npm.
- On Windows PowerShell use `npm.cmd run <script>` if script execution policy blocks `npm`.
- This workspace currently has no `node`/`npm` on PATH; Bun 1.4.4 is available and runs the same package scripts (`bun run <script>`). Production hosting should still use Node 22.

## Local dev
```bash
npm install
npm run dev
```
Open the printed URL (default `http://localhost:5173`).

## Production build
```bash
npm run build        # tsc --noEmit && vite build -> dist/
npm run preview      # serve dist/ locally
```

## Pre-deploy gate
1. `npm run check` exits **0**.
2. One full playthrough of the **preview** build (not just dev): death, `R`, pause, level complete, phase shift.

## Verification status (this workspace)
- `validate` PASS (6 levels) · `typecheck` PASS · unit tests PASS (55) · `build` PASS.
- Playwright E2E **4/4 PASS** against the production preview using the installed Chrome channel
  (`smoke.spec.ts` ×2 + `world2.spec.ts` ×2). Zero console errors.
- `npm run check` and `npm run test:e2e` with Playwright-installed Chromium were **not** runnable here
  because `node`/`npm` and Playwright browsers are absent; run both on a Node 22 machine before submitting.

## Hosting (`vite.config.ts` already sets `base: './'`)
- **Vercel (recommended):** import repo → framework *Vite* → build `npm run build` → output `dist` → Node 22.
- **Netlify:** build `npm run build`, publish `dist`, env `NODE_VERSION=22`.
- **GitHub Pages:** Actions workflow with `actions/setup-node@v4` (node 22) → `npm ci` → `npm run build` → `actions/upload-pages-artifact` path `dist` → `actions/deploy-pages`.

## AI on deploy
The deployed build has **no** `/llm` dev proxy, so it runs in offline mode:
- AI probing is **opt-in** via `VITE_AI_BASE_URL` / `VITE_AI_API_KEY`. With neither set, the game makes **no network request**, so the browser console stays clean.
- ORACLE uses authored fallback lines.
- Daily Cipher uses the seeded procedural generator.
- The HUD badge shows `◇ AI OFFLINE · local mode`.

Optional: host a serverless proxy that holds the provider key **server-side**. Never put a real key in a `VITE_*` variable.

## AI in local dev
- Run FreeLLMAPI (or any OpenAI-compatible `/v1`) on `:3001`.
- `cp .env.example .env.local` and fill in values; restart `npm run dev`.
- Verify in the browser console: `await fetch('/llm/v1/models').then(r => r.status)`.

## Live URL
- Not deployed yet: `<add URL>`
- Deployed commit: `<add hash>`
- Date: `<add date>`

## Troubleshooting
- Blank page: check the browser console; confirm `base` and that assets resolve.
- 404 assets on a subpath: keep `base: './'`.
- Wrong Node version: `node -v` must be >= 22.12.
- AI badge shows offline in production: expected (no proxy/key).

## Deploy log
| Time | Commit | URL | Result |
| :--- | :--- | :--- | :--- |
| — | — | — | not deployed yet |
