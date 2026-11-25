2. R2: enable it, or skip it for now

R2 stores the uploaded images, audio and video for the media library. Cloudflare makes you switch it on in each account, and it usually asks for a payment method even though the free allowance (10 GB storage, no download fees) covers a site like this.

To enable it: open the Cloudflare dashboard as davteay, go to Storage & databases → R2 object storage, click the enable or purchase button, and add a card or PayPal. Then run:
npx wrangler r2 bucket create abrahamadegoke-media


Option B: in the code. Add this to wrangler.jsonc and run npm run deploy:

jsonc
"routes": [
  { "pattern": "abrahamadegoke.com", "custom_domain": true },
  { "pattern": "www.abrahamadegoke.com", "custom_domain": true }
],

If it complains about an existing DNS record: open the domain's DNS → Records page and delete any old A, AAAA or CNAME record for @ or www that points elsewhere (for example a leftover from GoDaddy). Then add the domain again.

After it connects

Allow a few minutes, then open https://abrahamadegoke.com and https://abrahamadegoke.com/admin to check both load.
Pick one address as the main one and redirect the other to it, so search engines don't see two copies. In the domain's Rules → Redirect Rules, redirect www.abrahamadegoke.com to https://abrahamadegoke.com (the code assumes the plain address, with no www).
If you set up Resend for email, its DNS records go on the same domain under DNS → Records. Resend can add them for you.
Test https://abrahamadegoke.com/sitemap.xml. It should list your posts and projects once you've added some.

Optional: once the domain works, you can switch off the old *.workers.dev address by adding "workers_dev": false to wrangler.jsonc and deploying again.