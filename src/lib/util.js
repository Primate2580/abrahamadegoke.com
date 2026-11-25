import { useEffect } from 'react'

export function ytId(v = '') {
  v = String(v).trim()
  if (/^[\w-]{11}$/.test(v)) return v
  try {
    const u = new URL(v)
    if (u.hostname === 'youtu.be') return u.pathname.slice(1, 12)
    const parts = u.pathname.split('/')
    if (['live', 'embed', 'shorts'].includes(parts[1])) return (parts[2] || '').slice(0, 11)
    return u.searchParams.get('v') || ''
  } catch { return '' }
}

export const isChannelId = (v = '') => /^UC[\w-]{22}$/.test(v.trim())

// Only these hosts may be placed in an <iframe> from admin-entered links.
const EMBED_HOSTS = ['open.spotify.com', 'www.youtube.com', 'w.soundcloud.com', 'anchor.fm', 'podcasters.spotify.com', 'creators.spotify.com']

export function podcastEmbed(url = '') {
  try {
    const u = new URL(url.trim())
    if (u.protocol !== 'https:' || !EMBED_HOSTS.includes(u.hostname)) return ''
    if (u.hostname === 'open.spotify.com' && !u.pathname.startsWith('/embed')) return `https://open.spotify.com/embed${u.pathname}`
    return u.toString()
  } catch { return '' }
}

export function fmtDate(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  return isNaN(d) ? '' : d.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })
}

export function usePageTitle(title, description) {
  useEffect(() => {
    if (title) document.title = title
    if (description) {
      let m = document.querySelector('meta[name="description"]')
      if (!m) { m = document.createElement('meta'); m.name = 'description'; document.head.appendChild(m) }
      m.content = description
    }
  }, [title, description])
}

// Adds .in once an element scrolls into view (used by <Reveal>)
export function useReveal(ref) {
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) { el.classList.add('in'); return }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.classList.add('in'); io.disconnect() } }, { threshold: 0.15 })
    io.observe(el)
    return () => io.disconnect()
  }, [ref])
}

// ---------- Stage 3 helpers ----------
export const splitTags = (v = '') => String(v).split(',').map((t) => t.trim()).filter(Boolean)

// Only these tags/attributes survive when rich text is shown on a page.
const ALLOWED = { P: [], BR: [], STRONG: [], B: [], EM: [], I: [], U: [], H2: [], H3: [], H4: [], UL: [], OL: [], LI: [], BLOCKQUOTE: [], DIV: [], HR: [], A: ['href'], IMG: ['src', 'alt'] }
const DROP = ['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'NOSCRIPT', 'FORM', 'INPUT', 'BUTTON', 'SVG']

export function cleanHtml(html = '') {
  if (typeof DOMParser === 'undefined') return ''
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html')
  const walk = (node) => {
    for (const el of [...node.childNodes]) {
      if (el.nodeType === 3) continue
      if (el.nodeType !== 1) { el.remove(); continue }
      const tag = el.tagName.toUpperCase()
      if (DROP.includes(tag)) { el.remove(); continue }
      if (!(tag in ALLOWED)) { walk(el); el.replaceWith(...el.childNodes); continue }
      for (const a of [...el.attributes]) if (!ALLOWED[tag].includes(a.name)) el.removeAttribute(a.name)
      if (tag === 'A') {
        const h = el.getAttribute('href') || ''
        if (!/^(https?:|mailto:|\/(?!\/)|#)/i.test(h)) el.removeAttribute('href')
        else if (/^https?:/i.test(h)) { el.setAttribute('target', '_blank'); el.setAttribute('rel', 'noopener noreferrer') }
      }
      if (tag === 'IMG') {
        if (!/^(https:\/\/|\/media\/)/i.test(el.getAttribute('src') || '')) { el.remove(); continue }
        el.setAttribute('loading', 'lazy')
      }
      walk(el)
    }
  }
  walk(doc.body)
  return doc.body.innerHTML
}

// A video link can be YouTube or an uploaded/hosted video file.
export function videoSource(url = '') {
  url = String(url).trim()
  if (!url) return null
  if (/^(https:\/\/|\/media\/)/i.test(url) && /\.(mp4|webm|mov)(\?.*)?$/i.test(url)) return { kind: 'file', src: url }
  try {
    const u = new URL(url)
    if (['www.youtube.com', 'youtube.com', 'm.youtube.com', 'youtu.be'].includes(u.hostname)) {
      const id = ytId(url)
      if (id) return { kind: 'youtube', src: `https://www.youtube.com/embed/${id}?rel=0&modestbranding=1` }
    }
  } catch { /* not a URL */ }
  return null
}

export function audioSource(url = '') {
  url = String(url).trim()
  if (!url) return null
  if (/^\/media\//i.test(url) || (/^https:\/\//i.test(url) && /\.(mp3|m4a|wav|ogg|aac)(\?.*)?$/i.test(url))) return { kind: 'file', src: url }
  const e = podcastEmbed(url)
  return e ? { kind: 'embed', src: e } : null
}
