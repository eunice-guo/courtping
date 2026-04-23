# Privacy

CourtPing only needs to know one thing: whether you're at Murray Park right now.

## What we use your location for

- Your browser computes the distance between your current position and Murray Park
  (40.7473657, -73.9494891) locally.
- If you are within 50 meters for 15 continuous minutes, the app creates a session
  record and adds you to the court's presence list (just a count — never your name).
- When you leave the 50-meter radius, the session ends and you're removed from presence.

## What we never store

- Raw coordinates. They are used in memory on your device and discarded.
- Your identity in the presence table is referenced only for row-level security;
  clients only ever read the aggregate count.

## What other players can see

- They can see how many people are currently on the court (e.g. "2/4 in use").
- They cannot see who. There is no friends list, leaderboard, or profile discovery.

## Your data

- Your sessions and profile are protected by Supabase Row Level Security. Only you
  can read them.
- You can delete your account by signing out and emailing support — the database
  cascades all of your records on user deletion.
