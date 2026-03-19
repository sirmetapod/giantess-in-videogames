# Giantess in VideoGames

## Project Status
The site is fully built but **Supabase is not yet configured**. The user needs to be walked through setup.

## Tech Stack
- Next.js 16 + TypeScript + Tailwind CSS
- Supabase (database, auth, storage) — NOT YET SET UP
- Deployment target: Vercel (free tier)

## What's Built
- **List page** (`/`) — game card grid, search bar, multi-tag filtering (AND logic), 8 sort options, loading skeletons
- **Detail page** (`/game/[id]`) — image gallery with lightbox, YouTube embeds, 0-5 star rating widget, tags, description
- **Admin panel** (`/admin`) — auth-protected login, add/edit/delete games, manage tags, image/video management
- **Light/dark mode** toggle (white modern default)
- **Responsive** design throughout

## Next Steps (in order)
1. **Set up Supabase** — user has no account yet. Follow `SUPABASE_SETUP.md` step by step (create account → get API keys → run SQL schema → create admin user)
2. **Create `.env.local`** with Supabase URL and anon key (see `.env.local.example`)
3. **Test full flow locally** — add tags, add a game, rate it, verify search/filtering works
4. **Deploy to Vercel** — connect GitHub repo, add env vars, deploy

## Notes
- Rating system is intentionally simple — no spam protection, user doesn't want to overthink it
- Site name "Giantess in VideoGames" is a working title
- Images are provided via URL (no file upload — user pastes image URLs in admin)
- The `next.config.ts` allows images from any remote host
