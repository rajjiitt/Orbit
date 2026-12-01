# ORBIT

**Create without limits.**

[**Live app →**](https://orbit-webportal.vercel.app/)

ORBIT is a premium, monochrome AI creative studio: one workspace for writing, content, slides, websites, video concepts and imagery — with projects, favourites, activity, sharing and saved outputs that persist properly.

Built with Next.js (App Router), TypeScript, Tailwind CSS and Supabase, with AI on a free tier (Gemini for text, Cloudflare Workers AI for images).

- **Live:** https://orbit-webportal.vercel.app/
- **Code:** https://github.com/rajjiitt/Orbit

> ORBIT also runs with zero configuration as a local demo workspace — no account, no keys.

---

## Stack

- **Next.js 15** (App Router, React 19, server routes)
- **TypeScript** (strict)
- **Tailwind CSS 3.4** with CSS-variable design tokens (`globals.css`)
- **Supabase** — Auth, Postgres, Row-Level Security, Storage
- **`@supabase/ssr`** — cookie-based sessions refreshed in middleware
- **lucide-react** icons, Poppins via `next/font`

## Quick start

```bash
npm install
cp .env.example .env.local   # fill in what you have — every value is optional
npm run dev
```

Open http://localhost:3000.

Out of the box, with no environment variables, ORBIT runs in **demo mode**: a fully
functional workspace stored in this browser (projects, outputs, favourites, activity,
sharing within the same browser). The UI labels this honestly on every screen.

## Connecting Supabase (accounts + cloud sync)

1. Create a project at [supabase.com](https://supabase.com).
2. Open the SQL editor and run [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql).
3. Copy **Project URL** and **anon key** into `.env.local`:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
   ```

4. In Supabase → Authentication → URL configuration:
   - Site URL: `http://localhost:3000` (and your production URL)
   - Redirect URLs: `http://localhost:3000/auth/callback`, plus the production equivalent
5. Restart the dev server.

The app switches to cloud mode automatically: real sign up / sign in, onboarding,
persisted projects and outputs, and RLS-protected data. No code changes needed.

> If email confirmation is enabled in Supabase, signup shows an honest "check your
> inbox" state and the `/auth/callback` route finishes the session.

## Connecting an AI provider

AI calls run **only** on the server (`/api/ai`), through an OpenAI-compatible API.
Keys never reach the browser.

**Text** — any OpenAI-compatible endpoint works, including free ones:

```env
AI_API_KEY=...                                              # provider key
AI_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai/
AI_CHAT_MODEL=gemini-3.5-flash-lite
```

**Images** — two routes:

```env
# a) OpenAI-compatible /images/generations (default when AI_IMAGE_PROVIDER is empty)
AI_IMAGE_MODEL=...

# b) Cloudflare Workers AI
AI_IMAGE_PROVIDER=cloudflare
CF_ACCOUNT_ID=...
CF_AI_TOKEN=...
AI_IMAGE_MODEL=@cf/black-forest-labs/flux-1-schnell
```

Until `AI_API_KEY` is present, every tool shows a setup state with these steps —
nothing is generated or faked. After configuring, the status chips (tool header and
Settings → Connections) turn green.

Supported behaviour: text tools call `/chat/completions`; the Image tool calls
`/images/generations` (or Workers AI when `AI_IMAGE_PROVIDER=cloudflare`) and stores
the result as an inline data URL.

## Environment reference

| Variable | Scope | Required | Purpose |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | browser + server | for cloud mode | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | browser + server | for cloud mode | public anon key (RLS enforced) |
| `AI_API_KEY` | server only | for AI tools | provider API key |
| `AI_BASE_URL` | server only | for AI tools | OpenAI-compatible base URL |
| `AI_CHAT_MODEL` | server only | optional | text model id |
| `AI_IMAGE_PROVIDER` | server only | optional | empty = OpenAI-compatible images; `cloudflare` = Workers AI |
| `AI_IMAGE_MODEL` | server only | optional | image model id |
| `CF_ACCOUNT_ID` | server only | for Cloudflare images | Workers AI account id |
| `CF_AI_TOKEN` | server only | for Cloudflare images | Workers AI API token |
| `SUPABASE_SERVICE_ROLE_KEY` | server only | for account deletion | used solely by `/api/account/delete` |

Never prefix server-only keys with `NEXT_PUBLIC_`.

## Scripts

```bash
npm run dev     # development
npm run build   # production build (type-checked)
npm run start   # serve the production build
npm run lint    # next lint
```

## Architecture

```
src/
  app/
    page.tsx                landing
    (auth)/                 login, signup, forgot-password, reset-password
    auth/callback           code exchange for email links
    auth/signout            server sign-out
    onboarding              profile setup (redirects to /app when done)
    app/                    authenticated workspace shell
      page.tsx              dashboard
      projects               list + [id] detail (autosave, outputs, export)
      tools/[tool]          AI workbench per tool
      outputs/[id]           output detail (rename, move, share, delete)
      favorites, activity, settings
    share/[token]           public read-only shared output
    api/ai                  generation (server-side provider calls)
    api/ai/status           which providers are configured
    api/account/delete      admin deletion of the auth user + data
  components/               app shell, dialogs, cards, UI primitives
  lib/                      tools registry, workspace store, supabase clients, utils
supabase/migrations/        schema, indexes, triggers, RLS
```

### Key decisions

- **Tool registry, not duplicated forms.** `src/lib/tools.ts` defines each tool's
  fields, prompts and output kind. The workbench UI and `/api/ai` validate against
  the same definition.
- **One workspace store.** `src/lib/workspace.tsx` exposes a typed context that
  writes to Supabase (cloud mode) or `localStorage` (demo mode) behind the same
  API, so every screen behaves identically in both modes.
- **Session refresh in middleware.** `/app` and `/onboarding` are protected; auth
  pages redirect signed-in users into the workspace.

## Data model & security

Tables: `profiles`, `projects`, `outputs`, `activities`.

- Every row carries `user_id`; RLS policies restrict all access to `auth.uid()`.
- Outputs are readable publicly **only** when a `share_token` exists — that is what
  powers `/share/[token]` read-only pages.
- Indexes cover the hot paths (user + updated/created, folder, tool, project).
- `updated_at` is maintained by trigger.
- Signup creates the profile row via an `auth.users` trigger.

## Honest states

- No Supabase → labelled demo workspace (banner, sidebar chip, settings).
- No AI key → setup instructions instead of a generate button.
- Provider errors → readable error with retry; empty responses are rejected.
- Saving failure → output is shown but clearly marked "Not saved to history".
- Demo share links resolve in the creating browser only, and say so.

## Account deletion

`/api/account/delete` removes the auth user (cascading to all data) using the
service-role key — server-side only. Without `SUPABASE_SERVICE_ROLE_KEY` the
endpoint returns an explicit setup message instead of pretending to work.

## Deployment

Deploy to Vercel, set the same environment variables there, and add the deployed
URL (and `/auth/callback`) to Supabase → Authentication → URL configuration.
