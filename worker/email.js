// Email module (Resend). Secrets: RESEND_API_KEY and MAIL_FROM (for example "Abraham Adegoke <live@abrahamadegoke.com>").
const enc = new TextEncoder()
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')

async function hmac(secret, msg) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return hex(await crypto.subtle.sign('HMAC', key, enc.encode(msg)))
}
export const unsubToken = (secret, email) => hmac(secret, 'unsub:' + email.toLowerCase())
export async function verifyUnsub(secret, email, token) {
  const good = await unsubToken(secret, email)
  if (good.length !== token.length) return false
  let r = 0
  for (let i = 0; i < good.length; i++) r |= good.charCodeAt(i) ^ token.charCodeAt(i)
  return r === 0
}

export const emailConfigured = (env) => !!(env.RESEND_API_KEY && env.MAIL_FROM)
export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

async function post(env, path, body) {
  const res = await fetch(`https://api.resend.com/${path}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new Error(data?.message || `Email service error ${res.status}`)
  }
}

export async function sendOne(env, { to, subject, html, text, headers }) {
  await post(env, 'emails', { from: env.MAIL_FROM, to: [to], subject, html, text, headers })
}

// One separate email per recipient (nobody sees other addresses). Resend batches up to 100 at a time.
export async function sendEach(env, items) {
  for (let i = 0; i < items.length; i += 100) {
    await post(env, 'emails/batch', items.slice(i, i + 100).map((m) => ({ from: env.MAIL_FROM, to: [m.to], subject: m.subject, html: m.html, text: m.text, headers: m.headers })))
  }
  return items.length
}

export function layout({ site, color = '#C65D3B', heading, paragraphs = [], button, footer = '' }) {
  const p = paragraphs.map((t) => `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#2b2623">${esc(t).replace(/\n/g, '<br>')}</p>`).join('')
  const b = button ? `<p style="margin:24px 0"><a href="${esc(button.url)}" style="background:${esc(color)};color:#ffffff;text-decoration:none;font-weight:700;padding:14px 28px;border-radius:999px;display:inline-block">${esc(button.label)}</a></p>` : ''
  return `<div style="background:#f7f1e6;padding:24px"><div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:16px;padding:32px;font-family:Georgia,'Times New Roman',serif">
<p style="margin:0 0 8px;font-size:14px;color:#6b625a;font-family:Arial,sans-serif">${esc(site)}</p>
<h1 style="margin:0 0 20px;font-size:26px;line-height:1.2;color:#24211f;font-style:italic">${esc(heading)}</h1>
<div style="font-family:Arial,sans-serif">${p}${b}</div>
<p style="margin:28px 0 0;font-size:12px;color:#8a8077;font-family:Arial,sans-serif">${footer}</p></div></div>`
}
