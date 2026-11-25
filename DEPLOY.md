# abrahamadegoke.com: Stage 1 setup and deploy (Cloudflare)

Stack: React + Vite frontend, one Cloudflare Worker (Hono) for the API and admin, D1 (SQLite) database.
Stage 1 includes: Home, Live (manual status, YouTube embed, chat, countdown, notify sign-up, replays), Podcast, and an admin for
livestream, replays, podcast episodes, subscribers (CSV), page content, and theme presets.
Not yet built (next stages): media library + R2, blog, portfolio, about, contact, hero photo editor, section manager,
backup download, YouTube API auto-status, email sending via Resend, and the 8 extra features.

## 1. Run it on your computer (Windows, Node 22+)

```bash
npm install
copy .dev.vars.example .dev.vars        # then edit ADMIN_PASSWORD inside .dev.vars
npx wrangler login
npm run db:init:local                    # creates the local database tables
npm run preview:worker                   # builds the site and serves everything at http://localhost:8787
```

Optional, for live-reload while editing React code: keep `npx wrangler dev` running in one terminal and run `npm run dev` in
another, then open http://localhost:5173 (it forwards /api to port 8787).

Admin: http://localhost:8787/admin

## 2. Deploy to Cloudflare

1. `npx wrangler d1 create abrahamadegoke-db`. Copy the `database_id` it prints into `wrangler.jsonc`.
2. `npm run db:init:remote`: creates the tables in the live database.
3. `npx wrangler secret put ADMIN_PASSWORD`: type a strong password when asked.
4. `npm run deploy`: builds and publishes the Worker. You get a `*.workers.dev` address to test on first.
5. Connect the domain: Cloudflare dashboard → Workers & Pages → `abrahamadegoke` → Settings → Domains & Routes → Add →
   Custom domain → `abrahamadegoke.com`. Repeat for `www.abrahamadegoke.com`. Because the domain is already on Cloudflare,
   DNS and SSL are set up for you.
6. Recommended: Security → WAF → Rate limiting rules → limit `/api/admin/login` to about 10 requests per minute per IP.

## 3. First things to do in the admin

- Admin → Theme: Sandstone is the default; Midnight Ember and Aurora are one click away.
- Admin → Livestream: set status, channel ID (or a video link), and the next scheduled stream.
- Admin → Podcast: add episodes with Spotify links.
- Admin → Page content: replace the placeholder hero photo link with the client's own photo.

## Notes

- The YouTube live chat only loads on the real domain (it checks the website address), not on localhost.
- Chat needs a video link. In Channel mode, paste the current live video link into the "chat" field.
- The hero photo is a placeholder from Unsplash. If the link is ever removed, the hero falls back to the gradient.
