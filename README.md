# CourtPing

Mobile-first tennis court check-in for Murray Park, Long Island City. Auto check-in
via browser geolocation, anonymous realtime availability, Instagram-style session
feed, streak tracking.

Stack: Next.js 16 + React 19, Supabase (Auth + Postgres + Realtime + RLS), Leaflet +
OpenStreetMap, Tailwind v4. All on free tiers.

## Local setup (3 steps)

1. **Supabase project** — create at https://supabase.com, run `supabase/schema.sql` in the SQL editor, enable Google OAuth + email magic link under Authentication → Providers, set Site URL = `http://localhost:3000`.
2. **Environment** — copy `.env.local.example` → `.env.local` and fill in `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` from the Supabase project settings.
3. **Run** — `npm install && npm run dev`, open http://localhost:3000.

## Deploy to Vercel

1. Push this repo to GitHub.
2. Import the repo on vercel.com.
3. Add the same two env vars in the Vercel dashboard.
4. In Supabase → Authentication → URL Configuration, add the Vercel URL to "Redirect URLs".

HTTPS is automatic on Vercel (required for `navigator.geolocation`).

## Adding more courts

The schema supports multiple courts (see `supabase/schema.sql`), but the UI is
hardcoded to Murray Park via `lib/types.ts`. To add another:

1. `insert into public.courts (name, address, latitude, longitude) values (...);`
2. Generalize `MURRAY_PARK` in `lib/types.ts` to a fetched list and let users pick.

## Testing without travel

Append `?fast=1` to the URL — dwell time shortens to 30 seconds. Then use
Chrome DevTools → Sensors → Location to spoof coordinates to
`40.7473657, -73.9494891` (Murray Park).

## Privacy

See [`PRIVACY.md`](PRIVACY.md). Short version: we never store coordinates, and no
player ever sees who's on court — only the count.
