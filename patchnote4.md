# Patch 4: automatic YouTube status + email (Stage 4)

Extract over your project folder (replace files). wrangler.jsonc is NOT in this patch (keeps your database_id).
No new database tables, so there is nothing to run for the database.

## Files
New: worker/youtube.js, worker/email.js, src/pages/AdminEmail.jsx
Changed: worker/index.js, shared/content.js, src/pages/Admin.jsx, src/styles.css, .dev.vars.example

## 1. Edit wrangler.jsonc (adds the 5-minute check)
Add this line next to "name" (keep the rest as it is):

  "triggers": { "crons": ["*/5 * * * *"] },

## 2. Get the keys
YouTube (free):
- Channel ID: YouTube Studio, Settings, Channel, Advanced settings. Copy the ID that starts with UC.
- API key: console.cloud.google.com, create a project, enable "YouTube Data API v3", Credentials, Create credentials,
  API key. Restrict it to "YouTube Data API v3" only. Do NOT restrict by website address (the Worker calls it, not a browser).
Resend (email):
- resend.com, create an account, Domains, add abrahamadegoke.com (Cloudflare can set up the DNS records for you),
  wait until it shows Verified, then API Keys, Create.
- Free plan: about 100 emails a day. A paid plan removes that limit.

## 3. Add the secrets (live site)
  npx wrangler secret put YOUTUBE_API_KEY
  npx wrangler secret put RESEND_API_KEY
  npx wrangler secret put MAIL_FROM        (value like:  Abraham Adegoke <live@abrahamadegoke.com>)
Only if your site address is not https://abrahamadegoke.com:
  npx wrangler secret put SITE_URL
Then:  npm run deploy
For local testing put the same names in .dev.vars (see .dev.vars.example).

## 4. Turn it on
Admin, Livestream:
- Set Mode to Channel, paste the channel ID (UC...), tick "Let the website read YouTube...", Save.
- Click "Check YouTube now". You should see the current status.
Admin, Email: add an address for contact-form alerts, send yourself a test email.

## What it does
- Every 5 minutes: finds a live broadcast and sets the badge to Live now, embeds that exact video,
  and turns on its chat automatically (no more pasting the video link).
- A scheduled stream shows a countdown, and the badge changes to Starting soon 15 minutes before.
- When the broadcast ends, the player switches to the replay for the number of hours you choose (default 72),
  and the finished stream is added to Past teachings. Delete a replay and it stays deleted.
- Emails all subscribers once per broadcast when it goes live (can be turned off). Every email has an unsubscribe link.
- Emails you when someone sends a contact message (if you add an address).
- Admin, Email also lets you send a one-off announcement to all subscribers.

## Testing locally
  npx wrangler dev --test-scheduled
  then open http://localhost:8787/__scheduled   (runs the check once). Or use "Check YouTube now" in the admin.

## Good to know
- Status is never instant: up to about 5 minutes after the stream starts or ends. The manual status still works with
  automatic turned off.
- Scheduled streams only appear if YouTube lists them in the channel's uploads. If a countdown does not show up,
  use the manual "Next scheduled stream" field and tell me.
- Checking uses about 2 of the 10,000 free daily YouTube quota units, around 600 a day.
- The notify sign-up sends no confirmation email yet (people are added as soon as they submit). A confirm step can be added later.
