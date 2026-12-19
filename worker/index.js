import { Hono } from 'hono'
import { getCookie, setCookie, deleteCookie } from 'hono/cookie'
import { secureHeaders } from 'hono/secure-headers'
import { defaultLive, defaults } from '../shared/content.js'
import { makeZip } from './zip.js'
import { fetchRecentVideos, computeState } from './youtube.js'
import { emailConfigured, sendOne, sendEach, layout, esc, unsubToken, verifyUnsub } from './email.js'
import { themeVars } from '../shared/theme.js'

const app = new Hono()
app.use('*', secureHeaders({ referrerPolicy: 'strict-origin-when-cross-origin' }))

const enc = new TextEncoder()
const WEEK = 60 * 60 * 24 * 7

// ---------- auth (signed cookie, secret = ADMIN_PASSWORD) ----------
async function sign(secret, msg) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(msg))
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('')
}
function safeEqual(a, b) {
  if (a.length !== b.length) return false
  let r = 0
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return r === 0
}
async function makeToken(env) {
  const exp = Math.floor(Date.now() / 1000) + WEEK
  return `${exp}.${await sign(env.ADMIN_PASSWORD, 'session:' + exp)}`
}
async function validToken(env, token) {
  if (!token || !env.ADMIN_PASSWORD) return false
  const [exp, sig] = token.split('.')
  if (!exp || !sig || Number(exp) < Date.now() / 1000) return false
  return safeEqual(sig, await sign(env.ADMIN_PASSWORD, 'session:' + exp))
}

// ---------- settings (JSON values in one table) ----------
const SETTING_KEYS = ['content', 'theme', 'live', 'announcement', 'brand', 'email', 'heroes', 'sections', 'features', 'giving', 'languages', 'content_i18n']
async function getSetting(env, key, fallback) {
  const row = await env.DB.prepare('SELECT value FROM settings WHERE key = ?').bind(key).first()
  if (!row) return fallback
  try { return JSON.parse(row.value) } catch { return fallback }
}
async function setSetting(env, key, val) {
  await env.DB.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
    .bind(key, JSON.stringify(val)).run()
}

// ---------- site address, email settings, automatic YouTube check ----------
const siteUrl = (env) => (env.SITE_URL || 'https://abrahamadegoke.com').replace(/\/$/, '')
const emailSettings = (env) => getSetting(env, 'email', { notifyOnLive: true, alertEmail: '' })

async function mailContext(env) {
  const [content, theme] = await Promise.all([getSetting(env, 'content', {}), getSetting(env, 'theme', { preset: 'sandstone', overrides: {} })])
  return { site: content['site.name'] || defaults['site.name'], color: themeVars(theme)['--primary'] }
}

async function subscriberMails(env, { subject, heading, paragraphs, buttonLabel, buttonPath }) {
  const ctx = await mailContext(env)
  const secret = env.MAIL_SECRET || env.ADMIN_PASSWORD
  const { results } = await env.DB.prepare('SELECT email FROM subscribers').all()
  const base = siteUrl(env)
  return Promise.all(results.map(async (r) => {
    const unsub = `${base}/api/unsubscribe?e=${encodeURIComponent(r.email)}&t=${await unsubToken(secret, r.email)}`
    return {
      to: r.email, subject,
      html: layout({ site: ctx.site, color: ctx.color, heading, paragraphs, button: { label: buttonLabel, url: base + buttonPath },
        footer: `You are receiving this because you asked to be notified. <a href="${esc(unsub)}" style="color:#8a8077">Unsubscribe</a>` }),
      text: `${heading}\n\n${paragraphs.join('\n\n')}\n\n${buttonLabel}: ${base + buttonPath}\n\nUnsubscribe: ${unsub}`,
      headers: { 'List-Unsubscribe': `<${unsub}>` },
    }
  }))
}

async function notifyLive(env, title) {
  const ctx = await mailContext(env)
  const mails = await subscriberMails(env, {
    subject: `${ctx.site} is live now`, heading: 'We are live now',
    paragraphs: [title ? `Join the live teaching: ${title}` : 'Join the live teaching.'], buttonLabel: 'Watch live', buttonPath: '/live',
  })
  if (mails.length) await sendEach(env, mails)
  return mails.length
}

const isChannelId = (v = '') => /^UC[\w-]{22}$/.test(String(v).trim())

async function runYoutubeCheck(env) {
  const live = { ...defaultLive, ...(await getSetting(env, 'live', {})) }
  if (!live.autoStatus) return { skipped: 'Automatic status is switched off. Turn it on and save first.' }
  if (!env.YOUTUBE_API_KEY) return { error: 'YOUTUBE_API_KEY is not set on the server.' }
  if (!isChannelId(live.channelId)) return { error: 'Enter the YouTube channel ID (starts with UC) and save first.' }
  const prev = await getSetting(env, 'yt_state', {})
  try {
    const videos = await fetchRecentVideos(env.YOUTUBE_API_KEY, live.channelId.trim())
    const state = computeState(videos, Date.now(), Number(live.replayHours) || 72)

    // finished streams become replays automatically (each is added once, so deleting one keeps it deleted)
    const known = new Set(await getSetting(env, 'yt_known', []))
    for (const v of videos.filter((x) => x.isLive && x.end && !known.has(x.id))) {
      const have = await env.DB.prepare('SELECT id FROM replays WHERE youtube_id = ?').bind(v.id).first()
      if (!have) await env.DB.prepare('INSERT INTO replays (title, youtube_id, streamed_at) VALUES (?, ?, ?)').bind(v.title || 'Livestream', v.id, v.start || v.end).run()
      known.add(v.id)
    }

    // "we are live" email, once per broadcast
    let notifiedId = prev.notifiedId || ''
    let emailNote = ''
    if (state.status === 'live' && state.videoId !== notifiedId) {
      notifiedId = state.videoId
      const settings = await emailSettings(env)
      if (settings.notifyOnLive && emailConfigured(env)) {
        try { emailNote = `Notified ${await notifyLive(env, state.title)} subscribers.` } catch (e) { emailNote = `Email failed: ${String(e.message).slice(0, 150)}` }
      }
    }
    const next = { ...state, checkedAt: new Date().toISOString(), notifiedId, error: '', emailNote: emailNote || prev.emailNote || '' }
    await setSetting(env, 'yt_state', next)
    await setSetting(env, 'yt_known', [...known].slice(-300))
    return next
  } catch (e) {
    const next = { ...prev, checkedAt: new Date().toISOString(), error: String(e.message || e).slice(0, 300) }
    await setSetting(env, 'yt_state', next)
    return next
  }
}

// ---------- public API ----------
app.get('/api/public', async (c) => {
  const [content, theme, live, announcement, brand, heroes, sections, features, giving, languages, i18n] = await Promise.all([
    getSetting(c.env, 'content', {}),
    getSetting(c.env, 'theme', { preset: 'sandstone', overrides: {} }),
    getSetting(c.env, 'live', {}),
    getSetting(c.env, 'announcement', { on: false, text: '', label: '', link: '' }),
    getSetting(c.env, 'brand', { logoUrl: '' }),
    getSetting(c.env, 'heroes', {}),
    getSetting(c.env, 'sections', {}),
    getSetting(c.env, 'features', {}),
    getSetting(c.env, 'giving', { on: false, link: '', bank: '' }),
    getSetting(c.env, 'languages', ['en']),
    getSetting(c.env, 'content_i18n', {}),
  ])
  const merged = { ...defaultLive, ...live }
  if (merged.autoStatus) {
    const yt = await getSetting(c.env, 'yt_state', null)
    if (yt && yt.checkedAt) {
      merged.status = yt.status
      merged.nextStreamAt = yt.nextStreamAt || merged.nextStreamAt
      merged.nextTitle = yt.nextTitle || merged.nextTitle
      if ((yt.status === 'live' || yt.status === 'soon') && yt.videoId) {
        merged.mode = 'video'
        merged.videoUrl = `https://www.youtube.com/watch?v=${yt.videoId}`
        merged.chatVideoId = yt.videoId
      }
    }
  }
  return c.json({ content, theme, live: merged, announcement, brand, heroes, sections, giving, languages, i18n, features: { darkMode: true, miniPlayer: true, portfolioLayout: 'grid', ...features } })
})

app.get('/api/episodes', async (c) => {
  const { results } = await c.env.DB.prepare(
    'SELECT id, title, description, embed_url, published_at FROM episodes WHERE published = 1 ORDER BY published_at DESC'
  ).all()
  return c.json(results)
})

app.get('/api/episodes/:id', async (c) => {
  const row = await c.env.DB.prepare('SELECT id, title, description, embed_url, published_at FROM episodes WHERE id = ? AND published = 1').bind(c.req.param('id')).first()
  return row ? c.json(row) : c.json({ error: 'Not found' }, 404)
})

app.get('/api/replays', async (c) => {
  const { results } = await c.env.DB.prepare('SELECT id, title, youtube_id, streamed_at FROM replays ORDER BY streamed_at DESC').all()
  return c.json(results)
})

app.post('/api/subscribe', async (c) => {
  const body = await c.req.json().catch(() => ({}))
  const email = String(body.email || '').trim().toLowerCase()
  if (email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return c.json({ error: 'Enter a valid email address.' }, 400)
  await c.env.DB.prepare('INSERT OR IGNORE INTO subscribers (email) VALUES (?)').bind(email).run()
  return c.json({ ok: true })
})

// ---------- public: blog, portfolio, contact ----------
app.get('/api/posts', async (c) => {
  const { results } = await c.env.DB.prepare('SELECT id, slug, title, excerpt, cover, tags, published_at FROM posts WHERE published = 1 ORDER BY published_at DESC').all()
  return c.json(results)
})
app.get('/api/posts/:slug', async (c) => {
  const row = await c.env.DB.prepare('SELECT * FROM posts WHERE slug = ? AND published = 1').bind(c.req.param('slug')).first()
  return row ? c.json(row) : c.json({ error: 'Not found' }, 404)
})
app.get('/api/projects', async (c) => {
  const { results } = await c.env.DB.prepare('SELECT id, slug, title, summary, cover, tags, published_at FROM projects WHERE published = 1 ORDER BY published_at DESC').all()
  return c.json(results)
})
app.get('/api/projects/:slug', async (c) => {
  const row = await c.env.DB.prepare('SELECT * FROM projects WHERE slug = ? AND published = 1').bind(c.req.param('slug')).first()
  return row ? c.json(row) : c.json({ error: 'Not found' }, 404)
})

app.post('/api/contact', async (c) => {
  const b = await c.req.json().catch(() => ({}))
  if (b.website) return c.json({ ok: true }) // honeypot: bots fill this hidden field
  const name = String(b.name || '').trim()
  const email = String(b.email || '').trim().toLowerCase()
  const message = String(b.message || '').trim()
  if (!name || name.length > 120) return c.json({ error: 'Enter your name.' }, 400)
  if (email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return c.json({ error: 'Enter a valid email address.' }, 400)
  if (message.length < 5 || message.length > 4000) return c.json({ error: 'Write a message between 5 and 4000 characters.' }, 400)
  await c.env.DB.prepare('INSERT INTO messages (name, email, message, created_at) VALUES (?, ?, ?, ?)').bind(name, email, message, new Date().toISOString()).run()
  try {
    const settings = await emailSettings(c.env)
    if (settings.alertEmail && emailConfigured(c.env)) {
      const ctx = await mailContext(c.env)
      const job = sendOne(c.env, {
        to: settings.alertEmail, subject: `New message from ${name}`,
        html: layout({ site: ctx.site, color: ctx.color, heading: 'New contact message', paragraphs: [`From: ${name} <${email}>`, message], button: { label: 'Open messages', url: siteUrl(c.env) + '/admin/messages' } }),
        text: `From: ${name} <${email}>

${message}`,
      }).catch(() => {})
      c.executionCtx.waitUntil(job)
    }
  } catch { /* the message is saved either way */ }
  return c.json({ ok: true })
})

// ---------- public: testimonials, series, booking ----------
app.get('/api/testimonials', async (c) => {
  const { results } = await c.env.DB.prepare('SELECT id, name, role, quote, photo FROM testimonials WHERE published = 1 ORDER BY published_at DESC LIMIT 30').all()
  return c.json(results)
})

app.get('/api/series', async (c) => {
  const { results } = await c.env.DB.prepare(
    'SELECT s.id, s.slug, s.title, s.description, s.cover, (SELECT COUNT(*) FROM series_items i WHERE i.series_id = s.id) AS count FROM series s WHERE s.published = 1 ORDER BY s.published_at DESC'
  ).all()
  return c.json(results)
})

async function seriesItems(env, id) {
  const { results: rows } = await env.DB.prepare('SELECT kind, ref_id FROM series_items WHERE series_id = ? ORDER BY sort, id').bind(id).all()
  const load = async (table, cols, kind, extra = '') => {
    const ids = rows.filter((r) => r.kind === kind).map((r) => r.ref_id)
    if (!ids.length) return {}
    const { results } = await env.DB.prepare(`SELECT ${cols} FROM ${table} WHERE id IN (${ids.map(() => '?').join(',')}) ${extra}`).bind(...ids).all()
    return Object.fromEntries(results.map((r) => [r.id, r]))
  }
  const [post, episode, replay] = await Promise.all([
    load('posts', 'id, slug, title, excerpt, cover, published_at', 'post', 'AND published = 1'),
    load('episodes', 'id, title, description, embed_url, published_at', 'episode', 'AND published = 1'),
    load('replays', 'id, title, youtube_id, streamed_at', 'replay'),
  ])
  const by = { post, episode, replay }
  return rows.map((r) => (by[r.kind]?.[r.ref_id] ? { kind: r.kind, ...by[r.kind][r.ref_id] } : null)).filter(Boolean)
}
app.get('/api/series/:slug', async (c) => {
  const row = await c.env.DB.prepare('SELECT id, slug, title, description, cover FROM series WHERE slug = ? AND published = 1').bind(c.req.param('slug')).first()
  if (!row) return c.json({ error: 'Not found' }, 404)
  return c.json({ series: row, items: await seriesItems(c.env, row.id) })
})

app.post('/api/booking', async (c) => {
  const b = await c.req.json().catch(() => ({}))
  if (b.website) return c.json({ ok: true }) // honeypot
  const cut = (v, n) => String(v || '').trim().slice(0, n)
  const name = cut(b.name, 120)
  const email = cut(b.email, 200).toLowerCase()
  const message = cut(b.message, 4000)
  if (!name) return c.json({ error: 'Enter your name.' }, 400)
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return c.json({ error: 'Enter a valid email address.' }, 400)
  if (message.length < 5) return c.json({ error: 'Tell us a little about the event.' }, 400)
  await c.env.DB.prepare('INSERT INTO bookings (name, email, phone, org, event_type, event_date, location, audience, message, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(name, email, cut(b.phone, 40), cut(b.org, 150), cut(b.event_type, 80), cut(b.event_date, 100), cut(b.location, 200), cut(b.audience, 60), message, new Date().toISOString()).run()
  try {
    const settings = await emailSettings(c.env)
    if (settings.alertEmail && emailConfigured(c.env)) {
      const ctx = await mailContext(c.env)
      c.executionCtx.waitUntil(sendOne(c.env, {
        to: settings.alertEmail, subject: `New invitation from ${name}`,
        html: layout({ site: ctx.site, color: ctx.color, heading: 'New speaking invitation', paragraphs: [`From: ${name} <${email}>`, `Event: ${cut(b.event_type, 80)} ${cut(b.event_date, 100)} ${cut(b.location, 200)}`.trim(), message], button: { label: 'Open bookings', url: siteUrl(c.env) + '/admin/bookings' } }),
        text: `From: ${name} <${email}>\n\n${message}`,
      }).catch(() => {}))
    }
  } catch { /* the booking is saved either way */ }
  return c.json({ ok: true })
})

// ---------- public: share previews + sitemap ----------
// Link previews (WhatsApp, Facebook, X) do not run JavaScript, so the Worker writes the page's
// title, description and image into the HTML before sending it.
async function pageWithMeta(c, row, kind) {
  const url = new URL(c.req.url)
  const res = await c.env.ASSETS.fetch(new Request(new URL('/', url)))
  if (!row) return res
  const content = await getSetting(c.env, 'content', {})
  const site = content['site.name'] || defaults['site.name']
  const title = `${row.title} · ${site}`
  const desc = (row.excerpt || row.summary || '').slice(0, 200)
  const img = row.cover ? (row.cover.startsWith('/') ? url.origin + row.cover : row.cover) : ''
  const out = new HTMLRewriter()
    .on('title', { element(e) { e.setInnerContent(title) } })
    .on('meta[name="description"]', { element(e) { e.setAttribute('content', desc) } })
    .on('meta[property="og:title"]', { element(e) { e.setAttribute('content', title) } })
    .on('meta[property="og:description"]', { element(e) { e.setAttribute('content', desc) } })
    .on('meta[property="og:url"]', { element(e) { e.setAttribute('content', `${url.origin}/${kind}/${row.slug}`) } })
    .on('meta[property="og:type"]', { element(e) { e.setAttribute('content', 'article') } })
    .on('head', {
      element(e) {
        if (!img) return
        const esc = (v) => v.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
        e.append(`<meta property="og:image" content="${esc(img)}"><meta name="twitter:card" content="summary_large_image">`, { html: true })
      },
    })
    .transform(res)
  return new Response(out.body, out)
}
app.get('/blog/:slug', async (c) => {
  const row = await c.env.DB.prepare('SELECT slug, title, excerpt, cover FROM posts WHERE slug = ? AND published = 1').bind(c.req.param('slug')).first()
  return pageWithMeta(c, row, 'blog')
})
app.get('/podcast/:id', async (c) => {
  const row = await c.env.DB.prepare('SELECT id AS slug, title, description AS excerpt FROM episodes WHERE id = ? AND published = 1').bind(c.req.param('id')).first()
  return pageWithMeta(c, row, 'podcast')
})

// Short share links: /s/<letter><number>. b = blog post, p = portfolio item, s = series, e = podcast episode, r = replay.
// The code is built from the item's id, so it never changes, even if the title or web address is edited later.
const SHORT = {
  b: ['posts', (r) => `/blog/${r.slug}`, 'published = 1'],
  p: ['projects', (r) => `/portfolio/${r.slug}`, 'published = 1'],
  s: ['series', (r) => `/series/${r.slug}`, 'published = 1'],
  e: ['episodes', (r) => `/podcast/${r.id}`, 'published = 1'],
  r: ['replays', (r) => `/live?replay=${r.id}`, '1 = 1'],
}
app.get('/s/:code', async (c) => {
  const origin = new URL(c.req.url).origin
  const m = /^([bpser])([0-9a-z]{1,6})$/.exec(String(c.req.param('code')).toLowerCase())
  if (!m) return c.redirect(origin + '/', 302)
  const [table, path, where] = SHORT[m[1]]
  const row = await c.env.DB.prepare(`SELECT * FROM ${table} WHERE id = ? AND ${where}`).bind(parseInt(m[2], 36)).first()
  return c.redirect(origin + (row ? path(row) : '/'), 302)
})

app.get('/series/:slug', async (c) => {
  const row = await c.env.DB.prepare('SELECT slug, title, description AS excerpt, cover FROM series WHERE slug = ? AND published = 1').bind(c.req.param('slug')).first()
  return pageWithMeta(c, row, 'series')
})
app.get('/portfolio/:slug', async (c) => {
  const row = await c.env.DB.prepare('SELECT slug, title, summary, cover FROM projects WHERE slug = ? AND published = 1').bind(c.req.param('slug')).first()
  return pageWithMeta(c, row, 'portfolio')
})

app.get('/api/unsubscribe', async (c) => {
  const email = String(c.req.query('e') || '').toLowerCase()
  const token = String(c.req.query('t') || '')
  const ok = email && token && (await verifyUnsub(c.env.MAIL_SECRET || c.env.ADMIN_PASSWORD || '', email, token))
  if (ok) await c.env.DB.prepare('DELETE FROM subscribers WHERE email = ?').bind(email).run()
  const msg = ok ? 'You have been unsubscribed. You will not get more emails from us.' : 'This unsubscribe link is not valid.'
  return c.html(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Unsubscribe</title><body style="font-family:Georgia,serif;display:grid;place-items:center;min-height:100vh;margin:0;background:#f7f1e6;color:#24211f"><p style="font-size:1.4rem;max-width:30ch;text-align:center;padding:1rem">${esc(msg)}</p></body>`)
})

app.get('/sitemap.xml', async (c) => {
  const origin = new URL(c.req.url).origin
  const [posts, projects, series] = await Promise.all([
    c.env.DB.prepare('SELECT slug, published_at FROM posts WHERE published = 1').all(),
    c.env.DB.prepare('SELECT slug, published_at FROM projects WHERE published = 1').all(),
    c.env.DB.prepare('SELECT slug, published_at FROM series WHERE published = 1').all(),
  ])
  const urls = ['', '/about', '/portfolio', '/blog', '/series', '/live', '/podcast', '/give', '/book', '/contact'].map((p) => `<url><loc>${origin}${p}</loc></url>`)
  for (const r of series.results) urls.push(`<url><loc>${origin}/series/${r.slug}</loc><lastmod>${String(r.published_at).slice(0, 10)}</lastmod></url>`)
  for (const r of posts.results) urls.push(`<url><loc>${origin}/blog/${r.slug}</loc><lastmod>${String(r.published_at).slice(0, 10)}</lastmod></url>`)
  for (const r of projects.results) urls.push(`<url><loc>${origin}/portfolio/${r.slug}</loc><lastmod>${String(r.published_at).slice(0, 10)}</lastmod></url>`)
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`, { headers: { 'Content-Type': 'application/xml' } })
})

// ---------- public: serve uploaded media from R2 ----------
app.get('/media/:key', async (c) => {
  const key = c.req.param('key')
  if (!/^[A-Za-z0-9._-]{1,200}$/.test(key) || !c.env.MEDIA) return c.notFound()
  const range = c.req.header('range')
  const obj = await c.env.MEDIA.get(key, range ? { range: c.req.raw.headers } : undefined)
  if (!obj) return c.notFound()
  const h = new Headers()
  obj.writeHttpMetadata(h)
  h.set('etag', obj.httpEtag)
  h.set('Cache-Control', 'public, max-age=31536000, immutable')
  h.set('Accept-Ranges', 'bytes')
  h.set('X-Content-Type-Options', 'nosniff')
  let status = 200
  if (range && obj.range && obj.range.offset !== undefined) {
    const { offset, length } = obj.range
    h.set('Content-Range', `bytes ${offset}-${offset + length - 1}/${obj.size}`)
    h.set('Content-Length', String(length))
    status = 206
  }
  return new Response(obj.body, { status, headers: h })
})

// ---------- admin auth ----------
app.get('/api/admin/me', async (c) => c.json({ ok: await validToken(c.env, getCookie(c, 'adm')) }))

app.post('/api/admin/login', async (c) => {
  if (!c.env.ADMIN_PASSWORD) return c.json({ error: 'ADMIN_PASSWORD is not set on the server.' }, 500)
  const body = await c.req.json().catch(() => ({}))
  const [a, b] = await Promise.all([sign('login', String(body.password || '')), sign('login', c.env.ADMIN_PASSWORD)])
  if (!safeEqual(a, b)) return c.json({ error: 'Wrong password.' }, 401)
  setCookie(c, 'adm', await makeToken(c.env), {
    httpOnly: true, secure: new URL(c.req.url).protocol === 'https:', sameSite: 'Strict', path: '/', maxAge: WEEK,
  })
  return c.json({ ok: true })
})

app.post('/api/admin/logout', (c) => {
  deleteCookie(c, 'adm', { path: '/' })
  return c.json({ ok: true })
})

app.use('/api/admin/*', async (c, next) => {
  const p = new URL(c.req.url).pathname
  if (p === '/api/admin/login' || p === '/api/admin/me') return next()
  if (!(await validToken(c.env, getCookie(c, 'adm')))) return c.json({ error: 'Unauthorized' }, 401)
  return next()
})

// ---------- admin: settings ----------
app.put('/api/admin/settings/:key', async (c) => {
  const key = c.req.param('key')
  if (!SETTING_KEYS.includes(key)) return c.json({ error: 'Unknown setting' }, 400)
  const body = await c.req.json().catch(() => null)
  if (body === null || typeof body !== 'object') return c.json({ error: 'Invalid body' }, 400)
  await setSetting(c.env, key, body)
  return c.json({ ok: true })
})

// ---------- admin: generic CRUD for simple tables ----------
function crud(path, table, cols, required, order, prep, after) {
  const now = () => new Date().toISOString()
  const fill = (b) => ({
    description: '', published: 1, published_at: now(), streamed_at: now(),
    ...Object.fromEntries(Object.entries(b).filter(([, v]) => v !== undefined && v !== null && v !== '')),
  })
  app.get(`/api/admin/${path}`, async (c) => {
    const { results } = await c.env.DB.prepare(`SELECT * FROM ${table} ORDER BY ${order}`).all()
    return c.json(results)
  })
  app.get(`/api/admin/${path}/:id`, async (c) => {
    const row = await c.env.DB.prepare(`SELECT * FROM ${table} WHERE id = ?`).bind(c.req.param('id')).first()
    return row ? c.json(row) : c.json({ error: 'Not found' }, 404)
  })
  app.post(`/api/admin/${path}`, async (c) => {
    const b = fill(await c.req.json().catch(() => ({})))
    if (prep) await prep(c, b, c.req.param('id'))
    for (const k of required) if (!String(b[k] ?? '').trim()) return c.json({ error: `${k} is required` }, 400)
    const r = await c.env.DB.prepare(`INSERT INTO ${table} (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`)
      .bind(...cols.map((k) => b[k] ?? '')).run()
    return c.json({ id: r.meta.last_row_id })
  })
  app.put(`/api/admin/${path}/:id`, async (c) => {
    const b = fill(await c.req.json().catch(() => ({})))
    if (prep) await prep(c, b, c.req.param('id'))
    for (const k of required) if (!String(b[k] ?? '').trim()) return c.json({ error: `${k} is required` }, 400)
    await c.env.DB.prepare(`UPDATE ${table} SET ${cols.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`)
      .bind(...cols.map((k) => b[k] ?? ''), c.req.param('id')).run()
    return c.json({ ok: true })
  })
  app.delete(`/api/admin/${path}/:id`, async (c) => {
    await c.env.DB.prepare(`DELETE FROM ${table} WHERE id = ?`).bind(c.req.param('id')).run()
    return c.json({ ok: true })
  })
  // Duplicate: the copy is saved as an unpublished draft called "Copy of …", with a fresh web address
  app.post(`/api/admin/${path}/:id/duplicate`, async (c) => {
    const row = await c.env.DB.prepare(`SELECT * FROM ${table} WHERE id = ?`).bind(c.req.param('id')).first()
    if (!row) return c.json({ error: 'Not found' }, 404)
    const b = { ...row }
    delete b.id
    if ('title' in b) b.title = `Copy of ${row.title}`.slice(0, 200)
    if ('published' in b) b.published = 0
    if ('published_at' in b) b.published_at = now()
    if ('streamed_at' in b) b.streamed_at = now()
    if ('slug' in b) b.slug = ''
    if (prep) await prep(c, b, null)
    const r = await c.env.DB.prepare(`INSERT INTO ${table} (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`)
      .bind(...cols.map((k) => b[k] ?? '')).run()
    if (after) await after(c, c.req.param('id'), r.meta.last_row_id)
    return c.json({ id: r.meta.last_row_id })
  })
}
crud('episodes', 'episodes', ['title', 'description', 'embed_url', 'published_at', 'published'], ['title', 'embed_url'], 'published_at DESC')
crud('replays', 'replays', ['title', 'youtube_id', 'streamed_at'], ['title', 'youtube_id'], 'streamed_at DESC')

const slugify = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80)
const slugPrep = (table) => async (c, b, id) => {
  const base = slugify(b.slug || b.title) || 'item'
  let slug = base
  for (let n = 2; ; n++) {
    const taken = await c.env.DB.prepare(`SELECT id FROM ${table} WHERE slug = ? AND id != ?`).bind(slug, id ?? -1).first()
    if (!taken) break
    slug = `${base}-${n}`
  }
  b.slug = slug
}
crud('posts', 'posts', ['slug', 'title', 'excerpt', 'cover', 'body', 'video_url', 'audio_url', 'tags', 'published', 'published_at'], ['title'], 'published_at DESC', slugPrep('posts'))
crud('projects', 'projects', ['slug', 'title', 'summary', 'cover', 'gallery', 'body', 'video_url', 'tags', 'published', 'published_at'], ['title'], 'published_at DESC', slugPrep('projects'))

// ---------- admin: YouTube auto-status ----------
app.get('/api/admin/youtube', async (c) => c.json({ configured: !!c.env.YOUTUBE_API_KEY, state: await getSetting(c.env, 'yt_state', null) }))
app.post('/api/admin/youtube/check', async (c) => c.json(await runYoutubeCheck(c.env)))

// ---------- admin: email ----------
app.get('/api/admin/email', async (c) => {
  const n = await c.env.DB.prepare('SELECT COUNT(*) AS n FROM subscribers').first()
  return c.json({ resend: !!c.env.RESEND_API_KEY, from: !!c.env.MAIL_FROM, subscribers: n.n, settings: await emailSettings(c.env) })
})
app.post('/api/admin/email/test', async (c) => {
  if (!emailConfigured(c.env)) return c.json({ error: 'Email is not set up yet. Add RESEND_API_KEY and MAIL_FROM on the server.' }, 400)
  const b = await c.req.json().catch(() => ({}))
  const to = String(b.to || '').trim()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return c.json({ error: 'Enter a valid email address.' }, 400)
  const ctx = await mailContext(c.env)
  try {
    await sendOne(c.env, { to, subject: `Test email from ${ctx.site}`, html: layout({ site: ctx.site, color: ctx.color, heading: 'It works', paragraphs: ['This is a test email from your website.'] }), text: 'This is a test email from your website.' })
  } catch (e) { return c.json({ error: String(e.message).slice(0, 200) }, 502) }
  return c.json({ ok: true })
})
app.post('/api/admin/email/send', async (c) => {
  if (!emailConfigured(c.env)) return c.json({ error: 'Email is not set up yet. Add RESEND_API_KEY and MAIL_FROM on the server.' }, 400)
  const b = await c.req.json().catch(() => ({}))
  const subject = String(b.subject || '').trim().slice(0, 150)
  const message = String(b.message || '').trim().slice(0, 4000)
  if (!subject || !message) return c.json({ error: 'Write a subject and a message.' }, 400)
  const mails = await subscriberMails(c.env, { subject, heading: subject, paragraphs: message.split(/\n\s*\n/), buttonLabel: String(b.buttonLabel || 'Open the website'), buttonPath: String(b.buttonPath || '/live').startsWith('/') ? String(b.buttonPath || '/live') : '/live' })
  try { if (mails.length) await sendEach(c.env, mails) } catch (e) { return c.json({ error: String(e.message).slice(0, 200) }, 502) }
  return c.json({ sent: mails.length })
})

crud('testimonials', 'testimonials', ['name', 'role', 'quote', 'photo', 'published', 'published_at'], ['name', 'quote'], 'published_at DESC')
crud('series', 'series', ['slug', 'title', 'description', 'cover', 'published', 'published_at'], ['title'], 'published_at DESC', slugPrep('series'),
  // a duplicated series keeps the same list of teachings
  (c, oldId, newId) => c.env.DB.prepare('INSERT INTO series_items (series_id, kind, ref_id, sort) SELECT ?, kind, ref_id, sort FROM series_items WHERE series_id = ?').bind(newId, oldId).run())

// teaching series: which posts, episodes and replays belong to a series, in order
app.get('/api/admin/series/:id/items', async (c) => {
  const { results } = await c.env.DB.prepare('SELECT kind, ref_id FROM series_items WHERE series_id = ? ORDER BY sort, id').bind(c.req.param('id')).all()
  return c.json(results)
})
app.put('/api/admin/series/:id/items', async (c) => {
  const b = await c.req.json().catch(() => ({}))
  const id = c.req.param('id')
  const items = Array.isArray(b.items) ? b.items.slice(0, 200) : []
  const stmts = [c.env.DB.prepare('DELETE FROM series_items WHERE series_id = ?').bind(id)]
  items.forEach((it, i) => {
    if (!['post', 'episode', 'replay'].includes(it.kind) || !Number.isInteger(it.ref_id)) return
    stmts.push(c.env.DB.prepare('INSERT INTO series_items (series_id, kind, ref_id, sort) VALUES (?, ?, ?, ?)').bind(id, it.kind, it.ref_id, i))
  })
  await c.env.DB.batch(stmts)
  return c.json({ ok: true })
})

// bookings (speaking invitations)
app.get('/api/admin/bookings', async (c) => {
  const { results } = await c.env.DB.prepare('SELECT * FROM bookings ORDER BY id DESC').all()
  return c.json(results)
})
app.get('/api/admin/bookings.csv', async (c) => {
  const { results } = await c.env.DB.prepare('SELECT * FROM bookings ORDER BY id DESC').all()
  const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const cols = ['name', 'email', 'phone', 'org', 'event_type', 'event_date', 'location', 'audience', 'message', 'status', 'created_at']
  const csv = [cols.join(','), ...results.map((r) => cols.map((k) => q(r[k])).join(','))].join('\n')
  return new Response(csv, { headers: { 'Content-Type': 'text/csv', 'Content-Disposition': 'attachment; filename="bookings.csv"' } })
})
app.put('/api/admin/bookings/:id/status', async (c) => {
  const b = await c.req.json().catch(() => ({}))
  if (!['new', 'confirmed', 'declined'].includes(b.status)) return c.json({ error: 'Invalid status' }, 400)
  await c.env.DB.prepare('UPDATE bookings SET status = ? WHERE id = ?').bind(b.status, c.req.param('id')).run()
  return c.json({ ok: true })
})
app.delete('/api/admin/bookings/:id', async (c) => {
  await c.env.DB.prepare('DELETE FROM bookings WHERE id = ?').bind(c.req.param('id')).run()
  return c.json({ ok: true })
})

// ---------- admin: contact messages ----------
app.get('/api/admin/messages', async (c) => {
  const { results } = await c.env.DB.prepare('SELECT * FROM messages ORDER BY id DESC').all()
  return c.json(results)
})
app.get('/api/admin/messages.csv', async (c) => {
  const { results } = await c.env.DB.prepare('SELECT name, email, message, created_at FROM messages ORDER BY id DESC').all()
  const q = (v) => `"${String(v).replace(/"/g, '""')}"`
  const csv = ['name,email,message,received_at', ...results.map((r) => [q(r.name), q(r.email), q(r.message), r.created_at].join(','))].join('\n')
  return new Response(csv, { headers: { 'Content-Type': 'text/csv', 'Content-Disposition': 'attachment; filename="messages.csv"' } })
})
app.delete('/api/admin/messages/:id', async (c) => {
  await c.env.DB.prepare('DELETE FROM messages WHERE id = ?').bind(c.req.param('id')).run()
  return c.json({ ok: true })
})

// ---------- admin: media library (R2) ----------
const MAX_UPLOAD = 50 * 1024 * 1024
const MIME_TYPES = {
  'image/jpeg': 'image', 'image/png': 'image', 'image/webp': 'image', 'image/gif': 'image', 'image/avif': 'image',
  'audio/mpeg': 'audio', 'audio/mp4': 'audio', 'audio/x-m4a': 'audio', 'audio/aac': 'audio', 'audio/wav': 'audio', 'audio/ogg': 'audio',
  'video/mp4': 'video', 'video/webm': 'video', 'video/quicktime': 'video',
}
const mediaRow = (r) => ({ ...r, url: `/media/${r.key}` })

app.get('/api/admin/media', async (c) => {
  const q = (c.req.query('q') || '').trim().toLowerCase()
  const type = c.req.query('type') || ''
  const { results } = await c.env.DB.prepare('SELECT * FROM media ORDER BY id DESC').all()
  return c.json(results.filter((r) => (!type || r.type === type) && (!q || r.name.toLowerCase().includes(q))).map(mediaRow))
})

app.post('/api/admin/media', async (c) => {
  if (!c.env.MEDIA) return c.json({ error: 'Media storage is not set up yet (R2 bucket binding MEDIA).' }, 500)
  const form = await c.req.formData().catch(() => null)
  const file = form && form.get('file')
  if (!file || typeof file === 'string') return c.json({ error: 'Choose a file to upload.' }, 400)
  const type = MIME_TYPES[file.type]
  if (!type) return c.json({ error: 'Unsupported file type. Use JPG, PNG, WebP, GIF, AVIF, MP3, M4A, WAV, OGG, MP4 or WebM.' }, 400)
  if (file.size > MAX_UPLOAD) return c.json({ error: 'File is larger than 50 MB. Upload long videos to YouTube instead.' }, 400)
  const base = file.name.replace(/\.[^.]*$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'file'
  const ext = (file.name.match(/\.([A-Za-z0-9]{1,5})$/) || [, ''])[1].toLowerCase()
  const key = `${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}-${base}${ext ? '.' + ext : ''}`
  await c.env.MEDIA.put(key, await file.arrayBuffer(), { httpMetadata: { contentType: file.type } })
  const created_at = new Date().toISOString()
  const r = await c.env.DB.prepare('INSERT INTO media (key, name, type, mime, size, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(key, file.name, type, file.type, file.size, created_at).run()
  return c.json(mediaRow({ id: r.meta.last_row_id, key, name: file.name, type, mime: file.type, size: file.size, created_at }))
})

app.delete('/api/admin/media/:id', async (c) => {
  const row = await c.env.DB.prepare('SELECT key FROM media WHERE id = ?').bind(c.req.param('id')).first()
  if (!row) return c.json({ error: 'Not found' }, 404)
  if (c.env.MEDIA) await c.env.MEDIA.delete(row.key)
  await c.env.DB.prepare('DELETE FROM media WHERE id = ?').bind(c.req.param('id')).run()
  return c.json({ ok: true })
})

// ---------- admin: backup (zip of database export + uploads) ----------
const BACKUP_FILE_BUDGET = 60 * 1024 * 1024 // Workers have ~128 MB of memory
app.get('/api/admin/backup', async (c) => {
  const db = {}
  for (const t of ['settings', 'episodes', 'replays', 'subscribers', 'media', 'posts', 'projects', 'messages', 'testimonials', 'series', 'series_items', 'bookings']) {
    db[t] = (await c.env.DB.prepare(`SELECT * FROM ${t}`).all()).results
  }
  const enc = new TextEncoder()
  const entries = [{ name: 'database.json', data: enc.encode(JSON.stringify(db, null, 2)) }]
  const skipped = []
  let used = 0
  for (const m of db.media) {
    if (!c.env.MEDIA || used + m.size > BACKUP_FILE_BUDGET) { skipped.push(m.key); continue }
    const obj = await c.env.MEDIA.get(m.key)
    if (!obj) { skipped.push(m.key); continue }
    entries.push({ name: `uploads/${m.key}`, data: new Uint8Array(await obj.arrayBuffer()) })
    used += m.size
  }
  if (skipped.length) {
    entries.push({ name: 'NOT_INCLUDED.txt', data: enc.encode('These uploads were too large to fit in this backup. Download them from the R2 bucket (abrahamadegoke-media) with Wrangler or the Cloudflare dashboard:\n' + skipped.join('\n') + '\n') })
  }
  const date = new Date().toISOString().slice(0, 10)
  return new Response(makeZip(entries), {
    headers: { 'Content-Type': 'application/zip', 'Content-Disposition': `attachment; filename="abrahamadegoke-backup-${date}.zip"` },
  })
})

// ---------- admin: subscribers + stats ----------
app.get('/api/admin/subscribers', async (c) => {
  const { results } = await c.env.DB.prepare('SELECT id, email, created_at FROM subscribers ORDER BY id DESC').all()
  return c.json(results)
})
app.get('/api/admin/subscribers.csv', async (c) => {
  const { results } = await c.env.DB.prepare('SELECT email, created_at FROM subscribers ORDER BY id DESC').all()
  const csv = ['email,subscribed_at', ...results.map((r) => `"${r.email.replace(/"/g, '""')}",${r.created_at}`)].join('\n')
  return new Response(csv, { headers: { 'Content-Type': 'text/csv', 'Content-Disposition': 'attachment; filename="subscribers.csv"' } })
})
app.delete('/api/admin/subscribers/:id', async (c) => {
  await c.env.DB.prepare('DELETE FROM subscribers WHERE id = ?').bind(c.req.param('id')).run()
  return c.json({ ok: true })
})
app.get('/api/admin/stats', async (c) => {
  const n = async (t) => (await c.env.DB.prepare(`SELECT COUNT(*) AS n FROM ${t}`).first()).n
  return c.json({ episodes: await n('episodes'), replays: await n('replays'), subscribers: await n('subscribers'), media: await n('media'), posts: await n('posts'), projects: await n('projects'), messages: await n('messages'), series: await n('series'), testimonials: await n('testimonials'), bookings: await n('bookings') })
})

app.notFound((c) => c.json({ error: 'Not found' }, 404))
app.onError((e, c) => {
  console.error(e)
  return c.json({ error: 'Server error' }, 500)
})

export default {
  fetch: app.fetch,
  // Cron Trigger (wrangler.jsonc "triggers"): checks YouTube every few minutes while automatic status is on
  async scheduled(event, env, ctx) {
    ctx.waitUntil(runYoutubeCheck(env))
  },
}
