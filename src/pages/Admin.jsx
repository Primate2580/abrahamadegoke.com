import { useEffect, useState } from 'react'
import { Routes, Route, NavLink, Link, useNavigate, useParams, useLocation } from 'react-router-dom'
import { api } from '../lib/api'
import { useSite } from '../lib/site.jsx'
import { fields } from '../../shared/content.js'
import { presets, colorFields, themeVars, themeToCss } from '../../shared/theme.js'
import { fmtDate, ytId } from '../lib/util'
import { MediaLibrary, LibraryButton, BrandAdmin, AnnouncementAdmin } from './AdminMedia.jsx'
import { PostList, PostEdit, ProjectList, ProjectEdit, Messages } from './AdminPosts.jsx'
import { AutoStatusPanel, EmailAdmin } from './AdminEmail.jsx'
import { HeroEditor, SectionManager, FeaturesAdmin, GivingAdmin } from './AdminLayout.jsx'
import { TestimonialList, TestimonialEdit, SeriesList, SeriesEdit, BookingsAdmin } from './AdminMore.jsx'
import { languageNames } from '../../shared/languages.js'
import { CopyLink, SharePanel } from '../components/ShareLink.jsx'

/* ---------- small helpers ---------- */
function Msg({ ok, error }) {
  if (error) return <p className="error" role="alert">{error}</p>
  if (ok) return <p className="ok" role="status">{ok}</p>
  return null
}
const toLocal = (iso) => {
  if (!iso) return ''
  const d = new Date(iso)
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}

/* ---------- login + shell ---------- */
function Login({ onDone }) {
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const submit = async (e) => {
    e.preventDefault()
    try { await api('/api/admin/login', { method: 'POST', body: { password: pw } }); onDone() }
    catch (x) { setErr(x.message) }
  }
  return (
    <div className="adm-login">
      <form onSubmit={submit} className="adm-card">
        <h1>Admin sign in</h1>
        <label htmlFor="pw">Password</label>
        <input id="pw" type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus />
        <Msg error={err} />
        <button className="btn" type="submit">Sign in</button>
      </form>
    </div>
  )
}

function Shell({ onLogout, children }) {
  const nav = useNavigate()
  const { pathname } = useLocation()
  const wide = () => window.matchMedia('(min-width: 900px)').matches
  const [open, setOpen] = useState(() => {
    if (!wide()) return false
    try { return localStorage.getItem('adm-nav') !== '0' } catch { return true }
  })
  const toggle = () => {
    const next = !open
    setOpen(next)
    if (wide()) { try { localStorage.setItem('adm-nav', next ? '1' : '0') } catch { /* ignore */ } }
  }
  // on phones and tablets the menu slides over the page, so close it after choosing a page
  useEffect(() => { if (!wide()) setOpen(false) }, [pathname])
  useEffect(() => {
    const esc = (e) => { if (e.key === 'Escape' && !wide()) setOpen(false) }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [])

  const groups = [
    ['General', [['', 'Dashboard'], ['live', 'Livestream'], ['replays', 'Replays'], ['podcast', 'Podcast'], ['series', 'Series'], ['posts', 'Blog'], ['projects', 'Portfolio'], ['testimonials', 'Testimonials'], ['media', 'Media library'], ['announcement', 'Announcement'], ['brand', 'Logo and name'], ['giving', 'Giving'], ['bookings', 'Invitations'], ['messages', 'Messages'], ['email', 'Email'], ['subscribers', 'Subscribers']]],
    ['Developer', [['content', 'Page content'], ['heroes', 'Hero photos'], ['sections', 'Sections'], ['theme', 'Theme'], ['features', 'Features'], ['help', 'Help']]],
  ]
  return (
    <div className={`adm ${open ? 'nav-open' : ''}`}>
      <aside id="adm-side" className="adm-side" aria-label="Admin navigation">
        <div className="adm-side-head">
          <strong>Admin</strong>
          <button type="button" className="adm-side-close" onClick={toggle} aria-label="Close menu">×</button>
        </div>
        {groups.map(([name, items]) => (
          <div key={name} className="adm-side-group">
            <p className="adm-side-label">{name}</p>
            <ul>
              {items.map(([to, label]) => (
                <li key={to}><NavLink to={`/admin/${to}`} end={to === ''}>{label}</NavLink></li>
              ))}
            </ul>
          </div>
        ))}
      </aside>
      {open && <button type="button" className="adm-backdrop" aria-label="Close menu" onClick={toggle} />}
      <div className="adm-main">
        <header className="adm-top">
          <button type="button" className="adm-toggle" onClick={toggle} aria-expanded={open} aria-controls="adm-side" aria-label={open ? 'Close menu' : 'Open menu'}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
          </button>
          <div className="adm-arrows">
            <button onClick={() => nav(-1)} aria-label="Back">←</button>
            <button onClick={() => nav(1)} aria-label="Forward">→</button>
          </div>
          <span className="adm-spacer" />
          <Link to="/" className="adm-site">View site</Link>
          <button className="adm-out" onClick={onLogout}>Sign out</button>
        </header>
        <div className="adm-body">{children}</div>
      </div>
    </div>
  )
}

export default function Admin() {
  const [auth, setAuth] = useState(null)
  useEffect(() => { api('/api/admin/me').then((r) => setAuth(r.ok)).catch(() => setAuth(false)) }, [])
  if (auth === null) return <p className="adm-pad">Loading…</p>
  if (!auth) return <Login onDone={() => setAuth(true)} />
  const logout = async () => { await api('/api/admin/logout', { method: 'POST' }); setAuth(false) }
  return (
    <Shell onLogout={logout}>
      <Routes>
        <Route index element={<Dashboard />} />
        <Route path="live" element={<LiveAdmin />} />
        <Route path="replays" element={<ReplaysAdmin />} />
        <Route path="podcast" element={<EpisodeList />} />
        <Route path="podcast/:id" element={<EpisodeEdit />} />
        <Route path="email" element={<EmailAdmin />} />
        <Route path="series" element={<SeriesList />} />
        <Route path="series/:id" element={<SeriesEdit />} />
        <Route path="testimonials" element={<TestimonialList />} />
        <Route path="testimonials/:id" element={<TestimonialEdit />} />
        <Route path="bookings" element={<BookingsAdmin />} />
        <Route path="giving" element={<GivingAdmin />} />
        <Route path="heroes" element={<HeroEditor />} />
        <Route path="sections" element={<SectionManager />} />
        <Route path="features" element={<FeaturesAdmin />} />
        <Route path="posts" element={<PostList />} />
        <Route path="posts/:id" element={<PostEdit />} />
        <Route path="projects" element={<ProjectList />} />
        <Route path="projects/:id" element={<ProjectEdit />} />
        <Route path="messages" element={<Messages />} />
        <Route path="media" element={<MediaLibrary />} />
        <Route path="announcement" element={<AnnouncementAdmin />} />
        <Route path="brand" element={<BrandAdmin />} />
        <Route path="subscribers" element={<Subscribers />} />
        <Route path="content" element={<ContentAdmin />} />
        <Route path="theme" element={<ThemeAdmin />} />
        <Route path="help" element={<Help />} />
      </Routes>
    </Shell>
  )
}

/* ---------- dashboard ---------- */
function Dashboard() {
  const { live } = useSite()
  const [s, setS] = useState(null)
  useEffect(() => { api('/api/admin/stats').then(setS).catch(() => {}) }, [])
  const stat = (n, label, to) => <Link to={to} className="adm-stat"><strong>{s ? s[n] : '–'}</strong><span>{label}</span></Link>
  return (
    <>
      <h1>Dashboard</h1>
      <div className="adm-stats">
        {stat('episodes', 'Podcast episodes', '/admin/podcast')}
        {stat('replays', 'Replays', '/admin/replays')}
        {stat('series', 'Teaching series', '/admin/series')}
        {stat('posts', 'Blog posts', '/admin/posts')}
        {stat('testimonials', 'Testimonials', '/admin/testimonials')}
        {stat('bookings', 'Invitations', '/admin/bookings')}
        {stat('projects', 'Portfolio items', '/admin/projects')}
        {stat('messages', 'Messages', '/admin/messages')}
        {stat('media', 'Media files', '/admin/media')}
        {stat('subscribers', 'Subscribers', '/admin/subscribers')}
      </div>
      <p>Livestream status right now: <strong>{live.status}</strong>. <Link to="/admin/live">Change livestream settings</Link></p>
      <p><a className="btn" href="/api/admin/backup">Download backup</a></p>
      <p className="hint">The backup is a zip with the database and your uploaded files (uploads over about 60 MB in total are listed in a note instead).</p>
      
    </>
  )
}

/* ---------- livestream ---------- */
function LiveAdmin() {
  const site = useSite()
  const [f, setF] = useState(site.live)
  const [ok, setOk] = useState('')
  const [err, setErr] = useState('')
  useEffect(() => setF(site.live), [site.live])
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const save = async (e) => {
    e.preventDefault(); setOk(''); setErr('')
    try { await api('/api/admin/settings/live', { method: 'PUT', body: f }); await site.reload(); setOk('Livestream settings saved.') }
    catch (x) { setErr(x.message) }
  }
  return (
    <form onSubmit={save} className="adm-form">
      <h1>Livestream</h1>
      <AutoStatusPanel auto={f.autoStatus} hours={f.replayHours} onChange={(patch) => setF({ ...f, ...patch })} />
      <label htmlFor="status">Status badge</label>
      <select id="status" value={f.status} onChange={set('status')} disabled={!!f.autoStatus}>
        <option value="live">Live now</option>
        <option value="soon">Starting soon</option>
        <option value="offline">Offline</option>
        <option value="replay">Replay (show the latest replay)</option>
      </select>

      <fieldset>
        <legend>What the player shows</legend>
        <label><input type="radio" name="mode" checked={f.mode === 'channel'} onChange={() => setF({ ...f, mode: 'channel' })} /> Channel (plays whatever the channel is live with)</label>
        <label><input type="radio" name="mode" checked={f.mode === 'video'} onChange={() => setF({ ...f, mode: 'video' })} /> A specific video or live link</label>
      </fieldset>

      {f.mode === 'channel'
        ? <><label htmlFor="ch">YouTube channel ID (starts with UC)</label><input id="ch" value={f.channelId} onChange={set('channelId')} placeholder="UCxxxxxxxxxxxxxxxxxxxxxx" /></>
        : <><label htmlFor="vu">YouTube video or live URL</label><input id="vu" value={f.videoUrl} onChange={set('videoUrl')} placeholder="https://www.youtube.com/watch?v=…" /></>}

      <label className="check"><input type="checkbox" checked={f.chat} onChange={set('chat')} /> Show live chat beside the player</label>
      <label htmlFor="cv">Video ID or URL for the chat (needed in Channel mode)</label>
      <input id="cv" value={f.chatVideoId} onChange={set('chatVideoId')} placeholder="Paste the current live video link" />
      <p className="hint">YouTube only offers chat for a specific video, so in Channel mode paste the link of today's live video here.</p>

      <label htmlFor="ns">Next scheduled stream (shows a countdown)</label>
      <input id="ns" type="datetime-local" value={toLocal(f.nextStreamAt)} onChange={(e) => setF({ ...f, nextStreamAt: e.target.value ? new Date(e.target.value).toISOString() : '' })} />
      <label htmlFor="nt">Title of the next stream</label>
      <input id="nt" value={f.nextTitle} onChange={set('nextTitle')} />

      <label htmlFor="yl">"Watch on YouTube" link (optional)</label>
      <input id="yl" value={f.youtubeUrl} onChange={set('youtubeUrl')} placeholder="Leave empty to use the channel's live page" />
      <label htmlFor="fb">"Watch on Facebook" link (optional)</label>
      <input id="fb" value={f.facebookUrl} onChange={set('facebookUrl')} placeholder="https://www.facebook.com/…" />

      <Msg ok={ok} error={err} />
      <button className="btn" type="submit">Save livestream settings</button>
    </form>
  )
}

/* ---------- replays ---------- */
function ReplaysAdmin() {
  const [list, setList] = useState([])
  const [title, setTitle] = useState('')
  const [link, setLink] = useState('')
  const [date, setDate] = useState('')
  const [err, setErr] = useState('')
  const load = () => api('/api/admin/replays').then(setList)
  useEffect(() => { load() }, [])
  const add = async (e) => {
    e.preventDefault(); setErr('')
    const id = ytId(link)
    if (!id) return setErr('Paste a valid YouTube link or video ID.')
    try {
      await api('/api/admin/replays', { method: 'POST', body: { title, youtube_id: id, streamed_at: date ? new Date(date).toISOString() : undefined } })
      setTitle(''); setLink(''); setDate(''); load()
    } catch (x) { setErr(x.message) }
  }
  const del = async (id) => { if (confirm('Delete this replay?')) { await api('/api/admin/replays/' + id, { method: 'DELETE' }); load() } }
  return (
    <>
      <h1>Replays</h1>
      <form onSubmit={add} className="adm-form">
        <label htmlFor="rt">Title</label><input id="rt" value={title} onChange={(e) => setTitle(e.target.value)} required />
        <label htmlFor="rl">YouTube link</label><input id="rl" value={link} onChange={(e) => setLink(e.target.value)} required />
        <label htmlFor="rd">Date streamed (optional)</label><input id="rd" type="datetime-local" value={date} onChange={(e) => setDate(e.target.value)} />
        <Msg error={err} />
        <button className="btn" type="submit">Add replay</button>
      </form>
      <ul className="adm-list">
        {list.map((r) => (
          <li key={r.id}><span>{r.title} <small>{fmtDate(r.streamed_at)}</small></span><CopyLink kind="replay" id={r.id} /><button className="link-btn" onClick={() => del(r.id)}>Delete</button></li>
        ))}
        {list.length === 0 && <li className="muted">No replays yet.</li>}
      </ul>
    </>
  )
}

/* ---------- podcast ---------- */
function EpisodeList() {
  const nav = useNavigate()
  const [list, setList] = useState([])
  const load = () => api('/api/admin/episodes').then(setList)
  useEffect(() => { load() }, [])
  const del = async (id) => { if (confirm('Delete this episode?')) { await api('/api/admin/episodes/' + id, { method: 'DELETE' }); load() } }
  const dup = async (id) => { const r = await api(`/api/admin/episodes/${id}/duplicate`, { method: 'POST' }); nav(`/admin/podcast/${r.id}`) }
  return (
    <>
      <h1>Podcast episodes</h1>
      <Link className="btn" to="/admin/podcast/new">Add episode</Link>
      <ul className="adm-list">
        {list.map((e) => (
          <li key={e.id}>
            <Link to={`/admin/podcast/${e.id}`}>{e.title}</Link>
            <small>{e.published ? fmtDate(e.published_at) : 'Draft'}</small>
            <CopyLink kind="episode" id={e.id} published={!!e.published} />
            <button className="link-btn" onClick={() => dup(e.id)}>Duplicate</button>
            <button className="link-btn" onClick={() => del(e.id)}>Delete</button>
          </li>
        ))}
        {list.length === 0 && <li className="muted">No episodes yet.</li>}
      </ul>
    </>
  )
}

function EpisodeEdit() {
  const { id } = useParams()
  const nav = useNavigate()
  const isNew = id === 'new'
  const [f, setF] = useState({ title: '', description: '', embed_url: '', published: 1, published_at: '' })
  const [err, setErr] = useState('')
  const [ok, setOk] = useState('')
  useEffect(() => { if (!isNew) api('/api/admin/episodes/' + id).then(setF).catch((x) => setErr(x.message)) }, [id, isNew])
  const save = async (e) => {
    e.preventDefault(); setErr('')
    try {
      const body = { ...f, published: f.published ? 1 : 0 }
      let sid = id
      if (isNew) sid = (await api('/api/admin/episodes', { method: 'POST', body })).id
      else await api('/api/admin/episodes/' + id, { method: 'PUT', body })
      setOk('Saved. The share link is at the top of the page.')
      if (isNew) nav(`/admin/podcast/${sid}`, { replace: true })
    } catch (x) { setErr(x.message) }
  }
  return (
    <form onSubmit={save} className="adm-form">
      <h1>{isNew ? 'Add episode' : 'Edit episode'}</h1>
      {!isNew && <SharePanel kind="episode" id={id} title={f.title} published={!!f.published} />}
      <label htmlFor="et">Title</label><input id="et" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} required />
      <label htmlFor="ed">Description</label><textarea id="ed" rows="4" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
      <label htmlFor="eu">Spotify episode link</label>
      <input id="eu" value={f.embed_url} onChange={(e) => setF({ ...f, embed_url: e.target.value })} placeholder="https://open.spotify.com/episode/…" required />
      <p className="hint">In Spotify for Creators or Spotify, choose Share → Copy link to episode. Embed links from YouTube and SoundCloud also work.</p>
      <label className="check"><input type="checkbox" checked={!!f.published} onChange={(e) => setF({ ...f, published: e.target.checked ? 1 : 0 })} /> Published</label>
      <Msg ok={ok} error={err} />
      <button className="btn" type="submit">Save episode</button>
    </form>
  )
}

/* ---------- subscribers ---------- */
function Subscribers() {
  const [list, setList] = useState([])
  const load = () => api('/api/admin/subscribers').then(setList)
  useEffect(() => { load() }, [])
  const del = async (id) => { await api('/api/admin/subscribers/' + id, { method: 'DELETE' }); load() }
  return (
    <>
      <h1>Subscribers</h1>
      <a className="btn" href="/api/admin/subscribers.csv">Download CSV</a>
      <ul className="adm-list">
        {list.map((s) => <li key={s.id}><span>{s.email}</span><small>{fmtDate(s.created_at)}</small><button className="link-btn" onClick={() => del(s.id)}>Remove</button></li>)}
        {list.length === 0 && <li className="muted">No subscribers yet.</li>}
      </ul>
    </>
  )
}

/* ---------- page content ---------- */
const TABS = ['Global', 'Home', 'About', 'Live', 'Podcast', 'Series', 'Portfolio', 'Blog', 'Give', 'Book', 'Contact', 'Interface', 'All buttons']

function ContentAdmin() {
  const site = useSite()
  const langs = site.languages || ['en']
  const [lang, setLang] = useState('en')
  const [draft, setDraft] = useState(null)
  const [tab, setTab] = useState('Home')
  const [q, setQ] = useState('')
  const [ok, setOk] = useState('')
  const [err, setErr] = useState('')
  const isEn = lang === 'en'
  const source = (l) => (l === 'en' ? site.content : site.i18n?.[l] || {})
  useEffect(() => { if (site.ready) setDraft({ ...source(lang) }) }, [site.ready, lang])
  if (!draft) return <p>Loading…</p>

  const english = (f) => site.content[f.key] ?? f.default
  const val = (f) => (isEn ? draft[f.key] ?? f.default : draft[f.key] ?? '')
  const setVal = (f, v) => setDraft({ ...draft, [f.key]: v })
  const reset = (f) => { const d = { ...draft }; delete d[f.key]; setDraft(d) }
  const changed = (f) => (isEn ? draft[f.key] !== undefined && draft[f.key] !== f.default : !!draft[f.key])
  const shown = fields.filter((f) => {
    const inTab = q ? true : tab === 'All buttons' ? f.key.includes('.btn') : f.page === tab
    const hit = !q || (f.label + f.key + val(f) + english(f)).toLowerCase().includes(q.toLowerCase())
    return inTab && hit
  })
  const save = async () => {
    setOk(''); setErr('')
    const overrides = Object.fromEntries(fields.filter((f) => (isEn ? draft[f.key] !== undefined && draft[f.key] !== f.default : !!draft[f.key])).map((f) => [f.key, draft[f.key]]))
    try {
      if (isEn) await api('/api/admin/settings/content', { method: 'PUT', body: overrides })
      else await api('/api/admin/settings/content_i18n', { method: 'PUT', body: { ...site.i18n, [lang]: overrides } })
      await site.reload(); setOk(`Page content saved (${languageNames[lang] || lang}).`)
    } catch (x) { setErr(x.message) }
  }
  const v = (k) => { const f = fields.find((x) => x.key === k); return val(f) || english(f) }

  return (
    <div className="adm-two">
      <div>
        <h1>Page content</h1>
        {langs.length > 1 && (
          <div className="row">
            <label htmlFor="cl">Language</label>
            <select id="cl" value={lang} onChange={(e) => setLang(e.target.value)} style={{ width: 'auto' }}>
              {langs.map((l) => <option key={l} value={l}>{languageNames[l] || l}</option>)}
            </select>
          </div>
        )}
        {!isEn && <p className="hint">Leave a box empty to show the English text. The English wording is shown in grey as a guide.</p>}
        <label className="sr" htmlFor="cq">Search content</label>
        <input id="cq" type="search" placeholder="Search text, labels and links" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="adm-tabs" role="tablist">
          {TABS.map((t) => <button key={t} role="tab" aria-selected={tab === t && !q} className={tab === t && !q ? 'on' : ''} onClick={() => { setTab(t); setQ('') }}>{t}</button>)}
        </div>
        {shown.map((f) => (
          <div key={f.key} className="adm-field">
            <label htmlFor={f.key}>{f.label}</label>
            {f.type === 'textarea'
              ? <textarea id={f.key} rows="3" value={val(f)} placeholder={isEn ? undefined : english(f)} onChange={(e) => setVal(f, e.target.value)} />
              : <input id={f.key} value={val(f)} placeholder={isEn ? undefined : english(f)} onChange={(e) => setVal(f, e.target.value)} />}
            {f.type === 'image' && isEn && <LibraryButton type="image" onPick={(u) => setVal(f, u)} />}
            {changed(f) && <button type="button" className="link-btn" onClick={() => reset(f)}>{isEn ? 'Reset to default' : 'Use the English text'}</button>}
          </div>
        ))}
        {shown.length === 0 && <p className="muted">Nothing matches.</p>}
        <Msg ok={ok} error={err} />
        <button className="btn sticky-save" onClick={save}>Save page content</button>
      </div>
      <aside className="adm-preview" aria-label="Hero preview">
        <p className="muted">Hero preview</p>
        <div className="mini-hero">
          <h2>{v('home.hero.title')}</h2>
          <p>{v('home.hero.sub')}</p>
          <span className="btn">{v('home.hero.btn1.label')}</span>
        </div>
      </aside>
    </div>
  )
}

/* ---------- theme ---------- */
function ThemeAdmin() {
  const site = useSite()
  const [theme, setTheme] = useState(site.theme)
  const [ok, setOk] = useState('')
  const [err, setErr] = useState('')
  useEffect(() => setTheme(site.theme), [site.theme])
  // live preview: apply while editing, restore the saved theme when leaving
  useEffect(() => {
    document.documentElement.style.cssText = themeToCss(theme)
    return () => { document.documentElement.style.cssText = themeToCss(site.theme) }
  }, [theme, site.theme])

  const vars = themeVars(theme)
  const px = (k) => parseInt(vars[k], 10) || 0
  const setVar = (k, v) => setTheme({ ...theme, overrides: { ...theme.overrides, [k]: v } })
  const save = async (t = theme) => {
    setOk(''); setErr('')
    try { await api('/api/admin/settings/theme', { method: 'PUT', body: t }); await site.reload(); setOk('Theme saved.') }
    catch (x) { setErr(x.message) }
  }
  const choose = (key) => { const t = { preset: key, overrides: {} }; setTheme(t); save(t) }

  return (
    <>
      <h1>Theme and buttons</h1>
      <h2>Presets</h2>
      <div className="adm-presets">
        {Object.entries(presets).map(([key, p]) => (
          <button key={key} className={theme.preset === key && !Object.keys(theme.overrides || {}).length ? 'on' : ''} onClick={() => choose(key)}>
            <span className="swatches">{['--ink', '--primary', '--sand', '--accent'].map((c) => <i key={c} style={{ background: p.vars[c] }} />)}</span>
            {p.name}
          </button>
        ))}
      </div>
      <h2>Colours</h2>
      <div className="adm-colors">
        {colorFields.map((c) => (
          <label key={c.key}>{c.label}<input type="color" value={vars[c.key]} onChange={(e) => setVar(c.key, e.target.value)} /></label>
        ))}
      </div>
      <h2>Shapes</h2>
      <label htmlFor="rb">Button corner radius: {px('--radius-btn') > 40 ? 'pill' : px('--radius-btn') + 'px'}</label>
      <input id="rb" type="range" min="0" max="40" value={Math.min(px('--radius-btn'), 40)} onChange={(e) => setVar('--radius-btn', e.target.value + 'px')} />
      <button type="button" className="link-btn" onClick={() => setVar('--radius-btn', '999px')}>Make buttons pill-shaped</button>
      <label htmlFor="rc">Card corner radius: {px('--radius-card')}px</label>
      <input id="rc" type="range" min="0" max="40" value={px('--radius-card')} onChange={(e) => setVar('--radius-card', e.target.value + 'px')} />
      <div className="adm-sample"><span className="btn">Sample button</span><div className="card sand">Sample card</div></div>
      <Msg ok={ok} error={err} />
      <div className="btn-row">
        <button className="btn" onClick={() => save()}>Save theme</button>
        <button className="btn btn-ghost" onClick={() => choose(theme.preset)}>Reset to the preset</button>
      </div>
    </>
  )
}

/* ---------- help ---------- */
function Help() {
  return (
    <div className="prose">
      <h1>Help: going live</h1>
      <h2>The simple way (recommended to start)</h2>
      <ol>
        <li>Open StreamYard (or YouTube Studio → Create → Go live) and connect the YouTube channel.</li>
        <li>Start the broadcast. Copy the live video link from YouTube.</li>
        <li>In Admin → Livestream, set the status to “Live now” and paste the link (Channel mode needs the chat video link too).</li>
        <li>When the broadcast ends, set the status to “Replay”, and add the video under Replays.</li>
      </ol>
      <h2>Streaming to YouTube and Facebook together</h2>
      <p>Use a multistream tool such as StreamYard or Restream (connect both destinations), or OBS with a multi-output plugin. Facebook cannot be embedded as an always-on player, so the site shows a “Watch on Facebook” button instead.</p>
      <h2>Good to know</h2>
      <ul>
        <li>Embedding must be allowed on the YouTube video (Studio → Content → Details → Show more → Allow embedding).</li>
        <li>New channels must be verified before they can stream; this channel already is.</li>
        <li>Live chat only works on the real website address, not on local previews.</li>
        <li>Turn on “Automatic status” in Livestream to let the site detect live broadcasts, add replays and email subscribers by itself.</li>
      </ul>
    </div>
  )
}
