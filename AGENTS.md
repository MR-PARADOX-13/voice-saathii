# AGENTS.md: rules for every coding agent in this repo

VoiceSaathi AI: voice-first bookkeeping web app for Indian kirana shopkeepers. Hindi/Hinglish/English voice → text → FastAPI parses → Postgres → spoken reply.

## Hackathon judging rules (never break)
- Fresh clone → `docker compose up --build` → http://localhost:3000 shows the app's main screen. Never a default page, JSON or 404.
- NO external keys/services: no OpenAI, Google APIs, Baseten, Supabase, Firebase, analytics, hosted auth.
- Starts without `.env`. Compose uses `${VAR:-default}`, never `env_file`.
- Nothing downloaded at container start or at runtime: no CDN scripts, Google Fonts, or remote Lottie/Rive URLs.
- Own code, no starter templates. Copied components are restyled and adapted.

## Layout and ownership
- `backend/` FastAPI + Postgres (spec: `BUILD_PROMPT.md`), Member 3; `backend/app/nlp/`, Member 2.
- `frontend/` React + Vite + TS web app (spec: `FRONTEND_PROMPT.md`), Member 1.
- Docker stage 1 builds `frontend/` → `dist` → copied to `backend/app/static/`, served at `/` by FastAPI on port 3000.
- Don't edit another member's folder; change shared contracts (API JSON) only by agreement.

## Frontend rules
- Stack: React 18, TS strict, Vite, Tailwind, React Router, shadcn/ui on Radix, `motion` (Framer Motion), Recharts.
- API: same origin, relative `/api/...` only. Dev: Vite proxies `/api`, `/health`, `/docs` → `http://localhost:3000`.
- Component sources: shadcn/ui + Radix (base) · 21st.dev (discovery) · Magic UI, Aceternity UI, React Bits, Motion Primitives (effects) · Kokonut UI, SmoothUI, Unlumen UI, Animmaster Lib (alternatives) · GSAP + ScrollTrigger and Lenis (Welcome page only, lazy) · Rive/Lottie (files in `public/`) · Tailwind Plus only with a licence · Codrops/Framer inspiration only.
- Copy component source into `src/components/ui/`, restyle to `styles/tokens.css`, add a top comment `// Source: <library> <component>`, respect its licence.
- Fonts via `@fontsource`. Commit `package-lock.json`. The build must pass with `npm ci && npm run build`.
- Design: Wispr Flow-inspired (spirit only, no assets/copy/logos). Respect `prefers-reduced-motion`; WCAG AA; 48 px tap targets; works at 360 px.
- If you work in OpenCode instead of Claude Code: https://github.com/alvinunreal/oh-my-opencode-slim gives a lean multi-agent setup (auto-delegates tasks across models). Optional, your own environment only — not part of this repo's build.

## Before saying "done"
- `cd frontend && npm run build` passes, no TS errors.
- `docker compose up --build` → `/` shows the dashboard with demo data.
- No TODOs, placeholders or dead buttons.
