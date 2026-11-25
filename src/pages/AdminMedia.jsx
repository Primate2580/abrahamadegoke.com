import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import { useSite } from '../lib/site.jsx'

const fmtSize = (b) => (b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB')

function Msg({ ok, error }) {
  if (error) return <p className="error" role="alert">{error}</p>
  if (ok) return <p className="ok" role="status">{ok}</p>
  return null
}

async function uploadFile(file) {
  const body = new FormData()
  body.append('file', file)
  const res = await fetch('/api/admin/media', { method: 'POST', body, credentials: 'same-origin' })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(`${file.name}: ${data.error || 'Upload failed.'}`)
  return data
}

function Thumb({ m }) {
  if (m.type === 'image') return <img src={m.url} alt="" loading="lazy" />
  if (m.type === 'audio') return <div className="media-icon"><span>Audio</span><audio controls preload="none" src={m.url} /></div>
  return <video src={m.url} preload="metadata" muted playsInline />
}

/* ---------- media library page ---------- */
export function MediaLibrary({ pick, onPick, type: forcedType }) {
  const [items, setItems] = useState([])
  const [q, setQ] = useState('')
  const [type, setType] = useState(forcedType || '')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [ok, setOk] = useState('')

  const load = () => api(`/api/admin/media?q=${encodeURIComponent(q)}&type=${type}`).then(setItems).catch((x) => setErr(x.message))
  useEffect(() => { load() }, [q, type])

  const upload = async (e) => {
    const files = [...e.target.files]
    e.target.value = ''
    if (!files.length) return
    setBusy(true); setErr(''); setOk('')
    const errors = []
    for (const f of files) { try { await uploadFile(f) } catch (x) { errors.push(x.message) } }
    setBusy(false)
    if (errors.length) setErr(errors.join(' '))
    else setOk(files.length === 1 ? 'Uploaded.' : `${files.length} files uploaded.`)
    load()
  }
  const del = async (m) => {
    if (!confirm(`Delete "${m.name}"? Pages that use it will show a broken file.`)) return
    await api('/api/admin/media/' + m.id, { method: 'DELETE' }); load()
  }
  const copy = async (m) => {
    try { await navigator.clipboard.writeText(location.origin + m.url); setOk('Link copied.') } catch { setErr('Could not copy. Select the link and copy it manually.') }
  }

  return (
    <>
      {!pick && <h1>Media library</h1>}
      <div className="media-bar">
        <label className="btn media-upload">
          {busy ? 'Uploading…' : 'Upload files'}
          <input type="file" multiple hidden disabled={busy} onChange={upload}
            accept={forcedType === 'image' ? 'image/*' : forcedType === 'audio' ? 'audio/*' : 'image/*,audio/*,video/mp4,video/webm,video/quicktime'} />
        </label>
        <input type="search" aria-label="Search files" placeholder="Search by file name" value={q} onChange={(e) => setQ(e.target.value)} />
        {!forcedType && (
          <select aria-label="Filter by type" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="">All types</option><option value="image">Images</option><option value="audio">Audio</option><option value="video">Video</option>
          </select>
        )}
      </div>
      <p className="hint">Files up to 50 MB. For long videos, use YouTube and paste the link instead.</p>
      <Msg ok={ok} error={err} />
      {items.length === 0 && <p className="muted">No files found.</p>}
      <ul className="media-grid">
        {items.map((m) => (
          <li key={m.id} className="media-card">
            <div className="media-thumb"><Thumb m={m} /></div>
            <p className="media-name" title={m.name}>{m.name}</p>
            <p className="muted media-meta">{fmtSize(m.size)}</p>
            <div className="media-actions">
              {pick ? <button className="btn" onClick={() => onPick(m.url)}>Use this file</button> : (
                <>
                  <button className="link-btn" onClick={() => copy(m)}>Copy link</button>
                  <button className="link-btn" onClick={() => del(m)}>Delete</button>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}

/* ---------- "Library" button + picker dialog for any upload field ---------- */
export function LibraryButton({ type, onPick, label = 'Library' }) {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!open) return
    const esc = (e) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [open])
  return (
    <>
      <button type="button" className="btn btn-ghost lib-btn" onClick={() => setOpen(true)}>{label}</button>
      {open && (
        <div className="picker" role="dialog" aria-modal="true" aria-label="Choose a file from the media library">
          <div className="picker-box">
            <div className="picker-head"><h2>Media library</h2><button className="link-btn" onClick={() => setOpen(false)} autoFocus>Close</button></div>
            <MediaLibrary pick type={type} onPick={(url) => { onPick(url); setOpen(false) }} />
          </div>
        </div>
      )}
    </>
  )
}

/* ---------- logo and site name ---------- */
export function BrandAdmin() {
  const site = useSite()
  const [logo, setLogo] = useState(site.brand?.logoUrl || '')
  const [name, setName] = useState(site.t('site.name'))
  const [ok, setOk] = useState('')
  const [err, setErr] = useState('')
  const save = async (e) => {
    e.preventDefault(); setOk(''); setErr('')
    try {
      await api('/api/admin/settings/brand', { method: 'PUT', body: { logoUrl: logo } })
      await api('/api/admin/settings/content', { method: 'PUT', body: { ...site.content, 'site.name': name } })
      await site.reload(); setOk('Logo and site name saved.')
    } catch (x) { setErr(x.message) }
  }
  return (
    <form onSubmit={save} className="adm-form">
      <h1>Logo and site name</h1>
      <label htmlFor="sn">Site name</label>
      <input id="sn" value={name} onChange={(e) => setName(e.target.value)} required />
      <label htmlFor="lg">Logo image link</label>
      <div className="row">
        <input id="lg" value={logo} onChange={(e) => setLogo(e.target.value)} placeholder="Leave empty to show the site name as text" />
        <LibraryButton type="image" onPick={setLogo} />
      </div>
      <p className="hint">Use a PNG with a transparent background. It shows in the top bar, so a light logo on a dark backdrop works best for now.</p>
      {logo && <div className="logo-preview"><img src={logo} alt="Logo preview" /></div>}
      <Msg ok={ok} error={err} />
      <button className="btn" type="submit">Save</button>
    </form>
  )
}

/* ---------- announcement bar ---------- */
export function AnnouncementAdmin() {
  const site = useSite()
  const [f, setF] = useState({ on: false, text: '', label: '', link: '', ...site.announcement })
  const [ok, setOk] = useState('')
  const [err, setErr] = useState('')
  const save = async (e) => {
    e.preventDefault(); setOk(''); setErr('')
    try { await api('/api/admin/settings/announcement', { method: 'PUT', body: f }); await site.reload(); setOk('Announcement saved.') }
    catch (x) { setErr(x.message) }
  }
  return (
    <form onSubmit={save} className="adm-form">
      <h1>Announcement bar</h1>
      <label className="check"><input type="checkbox" checked={f.on} onChange={(e) => setF({ ...f, on: e.target.checked })} /> Show the announcement on the site</label>
      <label htmlFor="at">Message</label>
      <input id="at" value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} placeholder="We go live this Sunday at 6 PM" />
      <label htmlFor="al">Button label (optional)</label>
      <input id="al" value={f.label} onChange={(e) => setF({ ...f, label: e.target.value })} placeholder="Join us" />
      <label htmlFor="ak">Button link (optional)</label>
      <input id="ak" value={f.link} onChange={(e) => setF({ ...f, link: e.target.value })} placeholder="/live" />
      <Msg ok={ok} error={err} />
      <button className="btn" type="submit">Save announcement</button>
    </form>
  )
}
