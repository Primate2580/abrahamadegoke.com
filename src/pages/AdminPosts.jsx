import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { fmtDate } from '../lib/util'
import RichEditor from '../components/RichEditor.jsx'
import { LibraryButton } from './AdminMedia.jsx'
import { CopyLink, SharePanel } from '../components/ShareLink.jsx'

function Msg({ error }) { return error ? <p className="error" role="alert">{error}</p> : null }

/* ---------- list (used for both blog posts and portfolio items) ---------- */
function RecordList({ path, route, title, noun }) {
  const nav = useNavigate()
  const [list, setList] = useState([])
  const load = () => api(`/api/admin/${path}`).then(setList)
  useEffect(() => { load() }, [])
  const del = async (id) => { if (confirm(`Delete this ${noun}?`)) { await api(`/api/admin/${path}/${id}`, { method: 'DELETE' }); load() } }
  const dup = async (id) => { const r = await api(`/api/admin/${path}/${id}/duplicate`, { method: 'POST' }); nav(`/admin/${route}/${r.id}`) }
  return (
    <>
      <h1>{title}</h1>
      <Link className="btn" to={`/admin/${route}/new`}>Add {noun}</Link>
      <ul className="adm-list">
        {list.map((r) => (
          <li key={r.id}>
            <Link to={`/admin/${route}/${r.id}`}>{r.title}</Link>
            <small>{r.published ? fmtDate(r.published_at) : 'Draft'}</small>
            <CopyLink kind={noun} id={r.id} published={!!r.published} />
            <button className="link-btn" onClick={() => dup(r.id)}>Duplicate</button>
            <button className="link-btn" onClick={() => del(r.id)}>Delete</button>
          </li>
        ))}
        {list.length === 0 && <li className="muted">Nothing here yet.</li>}
      </ul>
    </>
  )
}
export const PostList = () => <RecordList path="posts" route="posts" title="Blog posts" noun="post" />
export const ProjectList = () => <RecordList path="projects" route="projects" title="Portfolio items" noun="project" />

/* ---------- a text input with a Library button ---------- */
function FileField({ id, label, value, onChange, type, placeholder }) {
  return (
    <>
      <label htmlFor={id}>{label}</label>
      <div className="row">
        <input id={id} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
        <LibraryButton type={type} onPick={onChange} />
      </div>
    </>
  )
}

/* ---------- edit: blog post ---------- */
export function PostEdit() {
  const { id } = useParams()
  const nav = useNavigate()
  const isNew = id === 'new'
  const [f, setF] = useState({ title: '', slug: '', excerpt: '', cover: '', body: '', video_url: '', audio_url: '', tags: '', published: 1, published_at: '' })
  const [ready, setReady] = useState(isNew)
  const [err, setErr] = useState('')
  const [ok, setOk] = useState('')
  useEffect(() => { if (!isNew) api('/api/admin/posts/' + id).then((r) => { setF(r); setReady(true) }).catch((x) => setErr(x.message)) }, [id, isNew])
  const set = (k) => (v) => setF((s) => ({ ...s, [k]: v }))
  const save = async (e) => {
    e.preventDefault(); setErr('')
    try {
      const body = { ...f, published: f.published ? 1 : 0 }
      let sid = id
      if (isNew) sid = (await api('/api/admin/posts', { method: 'POST', body })).id
      else await api('/api/admin/posts/' + id, { method: 'PUT', body })
      setOk('Saved.')
      if (isNew) nav(`/admin/posts/${sid}`, { replace: true })
    } catch (x) { setErr(x.message) }
  }
  return (
    <form onSubmit={save} className="adm-form wide">
      <h1>{isNew ? 'Add blog post' : 'Edit blog post'}</h1>
      {!isNew && <SharePanel kind="post" id={id} title={f.title} published={!!f.published} />}
      <label htmlFor="p-title">Title</label><input id="p-title" value={f.title} onChange={(e) => set('title')(e.target.value)} required />
      <label htmlFor="p-slug">Web address ending (optional)</label><input id="p-slug" value={f.slug} onChange={(e) => set('slug')(e.target.value)} placeholder="made from the title if empty" />
      <label htmlFor="p-ex">Short summary (shown on the list and in link previews)</label><textarea id="p-ex" rows="2" value={f.excerpt} onChange={(e) => set('excerpt')(e.target.value)} />
      <FileField id="p-cover" label="Cover image" value={f.cover} onChange={set('cover')} type="image" />
      <label htmlFor="p-body">Article</label>
      <RichEditor id="p-body" value={f.body} ready={ready} onChange={set('body')} />
      <FileField id="p-video" label="Video (YouTube link or uploaded MP4)" value={f.video_url} onChange={set('video_url')} type="video" />
      <FileField id="p-audio" label="Audio (Spotify link or uploaded MP3/M4A)" value={f.audio_url} onChange={set('audio_url')} type="audio" />
      <label htmlFor="p-tags">Tags (separated by commas)</label><input id="p-tags" value={f.tags} onChange={(e) => set('tags')(e.target.value)} />
      <label className="check"><input type="checkbox" checked={!!f.published} onChange={(e) => set('published')(e.target.checked ? 1 : 0)} /> Published</label>
      {ok && <p className="ok" role="status">{ok} The share link is at the top of the page.</p>}
      <Msg error={err} />
      <button className="btn" type="submit">Save post</button>
    </form>
  )
}

/* ---------- edit: portfolio item ---------- */
export function ProjectEdit() {
  const { id } = useParams()
  const nav = useNavigate()
  const isNew = id === 'new'
  const [f, setF] = useState({ title: '', slug: '', summary: '', cover: '', body: '', video_url: '', tags: '', published: 1, published_at: '' })
  const [gallery, setGallery] = useState('')
  const [ready, setReady] = useState(isNew)
  const [err, setErr] = useState('')
  const [ok, setOk] = useState('')
  useEffect(() => {
    if (isNew) return
    api('/api/admin/projects/' + id).then((r) => {
      setF(r)
      try { setGallery(JSON.parse(r.gallery || '[]').join('\n')) } catch { setGallery('') }
      setReady(true)
    }).catch((x) => setErr(x.message))
  }, [id, isNew])
  const set = (k) => (v) => setF((s) => ({ ...s, [k]: v }))
  const save = async (e) => {
    e.preventDefault(); setErr('')
    try {
      const urls = gallery.split('\n').map((u) => u.trim()).filter(Boolean)
      const body = { ...f, gallery: JSON.stringify(urls), published: f.published ? 1 : 0 }
      let sid = id
      if (isNew) sid = (await api('/api/admin/projects', { method: 'POST', body })).id
      else await api('/api/admin/projects/' + id, { method: 'PUT', body })
      setOk('Saved.')
      if (isNew) nav(`/admin/projects/${sid}`, { replace: true })
    } catch (x) { setErr(x.message) }
  }
  return (
    <form onSubmit={save} className="adm-form wide">
      <h1>{isNew ? 'Add portfolio item' : 'Edit portfolio item'}</h1>
      {!isNew && <SharePanel kind="project" id={id} title={f.title} published={!!f.published} />}
      <label htmlFor="j-title">Title</label><input id="j-title" value={f.title} onChange={(e) => set('title')(e.target.value)} required />
      <label htmlFor="j-slug">Web address ending (optional)</label><input id="j-slug" value={f.slug} onChange={(e) => set('slug')(e.target.value)} placeholder="made from the title if empty" />
      <label htmlFor="j-sum">Short description (shown on the grid and in link previews)</label><textarea id="j-sum" rows="2" value={f.summary} onChange={(e) => set('summary')(e.target.value)} />
      <FileField id="j-cover" label="Cover image" value={f.cover} onChange={set('cover')} type="image" />
      <label htmlFor="j-body">Details</label>
      <RichEditor id="j-body" value={f.body} ready={ready} onChange={set('body')} />
      <FileField id="j-video" label="Video (YouTube link or uploaded MP4)" value={f.video_url} onChange={set('video_url')} type="video" />
      <label htmlFor="j-gal">Gallery images (one link per line)</label>
      <textarea id="j-gal" rows="4" value={gallery} onChange={(e) => setGallery(e.target.value)} />
      <div><LibraryButton type="image" label="Add image from library" onPick={(u) => setGallery((g) => (g ? g + '\n' : '') + u)} /></div>
      <label htmlFor="j-tags">Tags (separated by commas, used for the filters)</label><input id="j-tags" value={f.tags} onChange={(e) => set('tags')(e.target.value)} />
      <label className="check"><input type="checkbox" checked={!!f.published} onChange={(e) => set('published')(e.target.checked ? 1 : 0)} /> Published</label>
      {ok && <p className="ok" role="status">{ok} The share link is at the top of the page.</p>}
      <Msg error={err} />
      <button className="btn" type="submit">Save item</button>
    </form>
  )
}

/* ---------- contact messages ---------- */
export function Messages() {
  const [list, setList] = useState([])
  const load = () => api('/api/admin/messages').then(setList)
  useEffect(() => { load() }, [])
  const del = async (id) => { if (confirm('Delete this message?')) { await api('/api/admin/messages/' + id, { method: 'DELETE' }); load() } }
  return (
    <>
      <h1>Messages</h1>
      <a className="btn" href="/api/admin/messages.csv">Download CSV</a>
      <ul className="adm-msgs">
        {list.map((m) => (
          <li key={m.id}>
            <div className="adm-msg-head"><strong>{m.name}</strong> <a href={`mailto:${m.email}`}>{m.email}</a> <small>{fmtDate(m.created_at)}</small></div>
            <p>{m.message}</p>
            <button className="link-btn" onClick={() => del(m.id)}>Delete</button>
          </li>
        ))}
        {list.length === 0 && <li className="muted">No messages yet.</li>}
      </ul>
    </>
  )
}
