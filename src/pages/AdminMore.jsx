import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { fmtDate } from '../lib/util'
import { LibraryButton } from './AdminMedia.jsx'
import { CopyLink, SharePanel } from '../components/ShareLink.jsx'

function Msg({ error }) { return error ? <p className="error" role="alert">{error}</p> : null }

function FileField({ id, label, value, onChange, type }) {
  return (
    <>
      <label htmlFor={id}>{label}</label>
      <div className="row">
        <input id={id} value={value} onChange={(e) => onChange(e.target.value)} />
        <LibraryButton type={type} onPick={onChange} />
      </div>
    </>
  )
}

/* ---------- testimonials ---------- */
export function TestimonialList() {
  const [list, setList] = useState([])
  const load = () => api('/api/admin/testimonials').then(setList)
  useEffect(() => { load() }, [])
  const del = async (id) => { if (confirm('Delete this testimonial?')) { await api('/api/admin/testimonials/' + id, { method: 'DELETE' }); load() } }
  return (
    <>
      <h1>Testimonials</h1>
      <Link className="btn" to="/admin/testimonials/new">Add testimonial</Link>
      <ul className="adm-list">
        {list.map((r) => (
          <li key={r.id}>
            <Link to={`/admin/testimonials/${r.id}`}>{r.name}</Link>
            <small>{r.published ? 'Shown' : 'Hidden'}</small>
            <button className="link-btn" onClick={() => del(r.id)}>Delete</button>
          </li>
        ))}
        {list.length === 0 && <li className="muted">No testimonials yet.</li>}
      </ul>
    </>
  )
}

export function TestimonialEdit() {
  const { id } = useParams()
  const nav = useNavigate()
  const isNew = id === 'new'
  const [f, setF] = useState({ name: '', role: '', quote: '', photo: '', published: 1, published_at: '' })
  const [err, setErr] = useState('')
  useEffect(() => { if (!isNew) api('/api/admin/testimonials/' + id).then(setF).catch((x) => setErr(x.message)) }, [id, isNew])
  const save = async (e) => {
    e.preventDefault(); setErr('')
    try {
      const body = { ...f, published: f.published ? 1 : 0 }
      if (isNew) await api('/api/admin/testimonials', { method: 'POST', body })
      else await api('/api/admin/testimonials/' + id, { method: 'PUT', body })
      nav(-1)
    } catch (x) { setErr(x.message) }
  }
  return (
    <form onSubmit={save} className="adm-form">
      <h1>{isNew ? 'Add testimonial' : 'Edit testimonial'}</h1>
      <label htmlFor="t-q">What they said</label><textarea id="t-q" rows="5" value={f.quote} onChange={(e) => setF({ ...f, quote: e.target.value })} required maxLength="600" />
      <label htmlFor="t-n">Name</label><input id="t-n" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required />
      <label htmlFor="t-r">Role or place (optional)</label><input id="t-r" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })} />
      <FileField id="t-p" label="Photo (optional)" value={f.photo} onChange={(v) => setF({ ...f, photo: v })} type="image" />
      <label className="check"><input type="checkbox" checked={!!f.published} onChange={(e) => setF({ ...f, published: e.target.checked ? 1 : 0 })} /> Show on the site</label>
      <Msg error={err} />
      <button className="btn" type="submit">Save</button>
    </form>
  )
}

/* ---------- teaching series ---------- */
export function SeriesList() {
  const nav = useNavigate()
  const [list, setList] = useState([])
  const load = () => api('/api/admin/series').then(setList)
  useEffect(() => { load() }, [])
  const del = async (id) => { if (confirm('Delete this series? The articles and episodes in it are not deleted.')) { await api('/api/admin/series/' + id, { method: 'DELETE' }); load() } }
  const dup = async (id) => { const r = await api(`/api/admin/series/${id}/duplicate`, { method: 'POST' }); nav(`/admin/series/${r.id}`) }
  return (
    <>
      <h1>Teaching series</h1>
      <Link className="btn" to="/admin/series/new">Add series</Link>
      <ul className="adm-list">
        {list.map((r) => (
          <li key={r.id}>
            <Link to={`/admin/series/${r.id}`}>{r.title}</Link>
            <small>{r.published ? 'Published' : 'Draft'}</small>
            <CopyLink kind="series" id={r.id} published={!!r.published} />
            <button className="link-btn" onClick={() => dup(r.id)}>Duplicate</button>
            <button className="link-btn" onClick={() => del(r.id)}>Delete</button>
          </li>
        ))}
        {list.length === 0 && <li className="muted">No series yet.</li>}
      </ul>
    </>
  )
}

const KIND = { post: 'Article', episode: 'Podcast episode', replay: 'Replay' }

export function SeriesEdit() {
  const { id } = useParams()
  const nav = useNavigate()
  const isNew = id === 'new'
  const [f, setF] = useState({ title: '', slug: '', description: '', cover: '', published: 1, published_at: '' })
  const [items, setItems] = useState([])
  const [pool, setPool] = useState({ post: [], episode: [], replay: [] })
  const [pick, setPick] = useState({ kind: 'post', ref: '' })
  const [err, setErr] = useState('')
  const [ok, setOk] = useState('')
  useEffect(() => {
    Promise.all([api('/api/admin/posts'), api('/api/admin/episodes'), api('/api/admin/replays')]).then(([post, episode, replay]) => setPool({ post, episode, replay })).catch(() => {})
    if (!isNew) {
      api('/api/admin/series/' + id).then(setF).catch((x) => setErr(x.message))
      api(`/api/admin/series/${id}/items`).then(setItems).catch(() => {})
    }
  }, [id, isNew])
  const nameOf = (it) => (pool[it.kind].find((r) => r.id === it.ref_id)?.title) || `(removed ${KIND[it.kind].toLowerCase()})`
  const add = () => {
    const ref = Number(pick.ref)
    if (!ref || items.some((x) => x.kind === pick.kind && x.ref_id === ref)) return
    setItems([...items, { kind: pick.kind, ref_id: ref }]); setPick({ ...pick, ref: '' })
  }
  const move = (i, d) => { const l = [...items]; const j = i + d; if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; setItems(l) }
  const save = async (e) => {
    e.preventDefault(); setErr('')
    try {
      const body = { ...f, published: f.published ? 1 : 0 }
      let sid = id
      if (isNew) sid = (await api('/api/admin/series', { method: 'POST', body })).id
      else await api('/api/admin/series/' + id, { method: 'PUT', body })
      await api(`/api/admin/series/${sid}/items`, { method: 'PUT', body: { items } })
      setOk('Saved. The share link is at the top of the page.')
      if (isNew) nav(`/admin/series/${sid}`, { replace: true })
    } catch (x) { setErr(x.message) }
  }
  return (
    <form onSubmit={save} className="adm-form wide">
      <h1>{isNew ? 'Add series' : 'Edit series'}</h1>
      {!isNew && <SharePanel kind="series" id={id} title={f.title} published={!!f.published} />}
      <label htmlFor="s-t">Title</label><input id="s-t" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} required />
      <label htmlFor="s-s">Web address ending (optional)</label><input id="s-s" value={f.slug} onChange={(e) => setF({ ...f, slug: e.target.value })} />
      <label htmlFor="s-d">Description</label><textarea id="s-d" rows="3" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
      <FileField id="s-c" label="Cover image" value={f.cover} onChange={(v) => setF({ ...f, cover: v })} type="image" />
      <h2>Teachings in this series (in order)</h2>
      <ol className="series-admin">
        {items.map((it, i) => (
          <li key={`${it.kind}-${it.ref_id}`}>
            <span><small>{KIND[it.kind]}</small> {nameOf(it)}</span>
            <span className="sec-moves">
              <button type="button" onClick={() => move(i, -1)} aria-label="Move up">↑</button>
              <button type="button" onClick={() => move(i, 1)} aria-label="Move down">↓</button>
              <button type="button" onClick={() => setItems(items.filter((_, k) => k !== i))} aria-label="Remove">×</button>
            </span>
          </li>
        ))}
        {items.length === 0 && <li className="muted">Nothing added yet.</li>}
      </ol>
      <div className="row">
        <label className="sr" htmlFor="s-k">Type</label>
        <select id="s-k" value={pick.kind} onChange={(e) => setPick({ kind: e.target.value, ref: '' })} style={{ width: 'auto' }}>
          {Object.entries(KIND).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <label className="sr" htmlFor="s-r">Item</label>
        <select id="s-r" value={pick.ref} onChange={(e) => setPick({ ...pick, ref: e.target.value })}>
          <option value="">Choose…</option>
          {pool[pick.kind].map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}
        </select>
        <button type="button" className="btn btn-ghost" onClick={add}>Add</button>
      </div>
      <label className="check"><input type="checkbox" checked={!!f.published} onChange={(e) => setF({ ...f, published: e.target.checked ? 1 : 0 })} /> Published</label>
      {ok && <p className="ok" role="status">{ok}</p>}
      <Msg error={err} />
      <button className="btn" type="submit">Save series</button>
    </form>
  )
}

/* ---------- bookings ---------- */
export function BookingsAdmin() {
  const [list, setList] = useState([])
  const load = () => api('/api/admin/bookings').then(setList)
  useEffect(() => { load() }, [])
  const setStatus = async (id, status) => { await api(`/api/admin/bookings/${id}/status`, { method: 'PUT', body: { status } }); load() }
  const del = async (id) => { if (confirm('Delete this invitation?')) { await api('/api/admin/bookings/' + id, { method: 'DELETE' }); load() } }
  return (
    <>
      <h1>Invitations</h1>
      <a className="btn" href="/api/admin/bookings.csv">Download CSV</a>
      <ul className="adm-msgs">
        {list.map((b) => (
          <li key={b.id}>
            <div className="adm-msg-head"><strong>{b.name}</strong> <a href={`mailto:${b.email}`}>{b.email}</a>{b.phone && <span>{b.phone}</span>} <small>{fmtDate(b.created_at)}</small></div>
            <p><strong>{[b.event_type, b.event_date, b.location, b.audience && `${b.audience} people`, b.org].filter(Boolean).join(' · ')}</strong></p>
            <p>{b.message}</p>
            <div className="row">
              <label className="sr" htmlFor={`bs-${b.id}`}>Status</label>
              <select id={`bs-${b.id}`} value={b.status} onChange={(e) => setStatus(b.id, e.target.value)} style={{ width: 'auto' }}>
                <option value="new">New</option><option value="confirmed">Confirmed</option><option value="declined">Declined</option>
              </select>
              <button className="link-btn" onClick={() => del(b.id)}>Delete</button>
            </div>
          </li>
        ))}
        {list.length === 0 && <li className="muted">No invitations yet.</li>}
      </ul>
    </>
  )
}
