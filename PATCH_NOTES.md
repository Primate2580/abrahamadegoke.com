# Patch 9: short share links

Extract over your project folder (replace files). No database changes.

## One edit in wrangler.jsonc
Add "/s/*" and "/podcast/*" to run_worker_first, so it reads:
  "run_worker_first": ["/api/*", "/media/*", "/blog/*", "/portfolio/*", "/series/*", "/podcast/*", "/s/*", "/sitemap.xml"]
Then:  npm run deploy

## What's new
- Every article, portfolio item, series, podcast episode and replay has a short link, for example
  https://abrahamadegoke.com/s/b1f  (opens the page straight away).
- Admin > Blog / Portfolio / Podcast / Series: a "Copy link" button on every row.
- On each editing page, a "Share link" box at the top with: Copy link, Copy title and link, WhatsApp, Facebook.
  After you save, you stay on the page (a new item opens in its editor) so the link is right there.
- Admin > Replays: "Copy link" opens that replay on the Live page.
- Podcast episodes now have their own page (/podcast/<number>), and episode titles on the Podcast page link to it.
- The link code is built from the item's number, so it never changes if you rename the title or web address.
- Drafts: the link only works once the item is published (until then it opens the home page).
- Link previews on WhatsApp and Facebook show the title, summary and cover image for articles, portfolio items,
  series and episodes. Replay links show the general Live page preview.
