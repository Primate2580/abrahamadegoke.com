import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import { useSite } from '../lib/site.jsx'

function Msg({ ok, error }) {
  if (error) return <p className="error" role="alert">{error}</p>
  if (ok) return <p className="ok" role="status">{ok}</p>
  return null
}
const when = (iso) => (iso ? new Date(iso).toLocaleString() : 'never')
const STATUS = { live: 'Live now', soon: 'Starting soon', offline: 'Offline', replay: 'Replay' }

/* ---------- shown inside the Livestream form: automatic status from YouTube ---------- */
export function AutoStatusPanel({ auto, hours, onChange }) {
  const [info, setInfo] = useState(null)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const [err, setErr] = useState('')
  useEffect(() => { api('/api/admin/youtube').then(setInfo).catch(() => {}) }, [])
  const check = async () => {
    setBusy(true); setErr(''); setNote('')
    try {
      const s = await api('/api/admin/youtube/check', { method: 'POST' })
      if (s.skipped) setNote(s.skipped)
      else if (s.error && !s.status) setErr(s.error)
      else { setInfo((i) => ({ ...i, state: s })); if (s.error) setErr(s.error) }
    } catch (x) { setErr(x.message) }
    setBusy(false)
  }
  const st = info?.state
  return (
    <fieldset className="auto-panel">
      <legend>Automatic status (YouTube)</legend>
      <label className="check">
        <input type="checkbox" checked={!!auto} onChange={(e) => onChange({ autoStatus: e.target.checked })} />
        Let the website read YouTube and set the status, chat and replays by itself
      </label>
      <p className="hint">Needs the channel ID below (Channel mode) and the YOUTUBE_API_KEY secret. It checks every 5 minutes, so changes show up within about 5 minutes.
        {info && !info.configured && <strong> The API key is not set on the server yet.</strong>}</p>
      <label htmlFor="rh">Keep showing the replay for (hours after a broadcast ends)</label>
      <input id="rh" type="number" min="1" max="720" value={hours ?? 72} onChange={(e) => onChange({ replayHours: Number(e.target.value) || 72 })} />
      <div className="row">
        <button type="button" className="btn btn-ghost" onClick={check} disabled={busy}>{busy ? 'Checking…' : 'Check YouTube now'}</button>
        <span className="hint">Save first, then check.</span>
      </div>
      {st && st.checkedAt && (
        <p className="hint">Last check {when(st.checkedAt)}: <strong>{STATUS[st.status] || 'Unknown'}</strong>{st.title ? ` (${st.title})` : ''}.{st.emailNote ? ` ${st.emailNote}` : ''}</p>
      )}
      {st?.error && <p className="error">Last problem: {st.error}</p>}
      <Msg ok={note} error={err} />
      {auto && <p className="hint">While this is on, the manual status below is ignored.</p>}
    </fieldset>
  )
}

/* ---------- Email page ---------- */
export function EmailAdmin() {
  const site = useSite()
  const [info, setInfo] = useState(null)
  const [s, setS] = useState({ notifyOnLive: true, alertEmail: '' })
  const [testTo, setTestTo] = useState('')
  const [f, setF] = useState({ subject: '', message: '' })
  const [msg, setMsg] = useState({ ok: '', error: '' })
  const load = () => api('/api/admin/email').then((r) => { setInfo(r); setS((x) => ({ ...x, ...r.settings })); setTestTo((t) => t || r.settings?.alertEmail || '') })
  useEffect(() => { load() }, [])

  const run = async (fn, okText) => {
    setMsg({ ok: '', error: '' })
    try { const r = await fn(); setMsg({ ok: typeof okText === 'function' ? okText(r) : okText, error: '' }) } catch (x) { setMsg({ ok: '', error: x.message }) }
  }
  const save = (e) => { e.preventDefault(); run(() => api('/api/admin/settings/email', { method: 'PUT', body: s }), 'Email settings saved.') }
  const test = () => run(() => api('/api/admin/email/test', { method: 'POST', body: { to: testTo } }), 'Test email sent. Check the inbox (and spam folder).')
  const send = () => {
    if (!confirm(`Send this email to ${info?.subscribers ?? 0} subscribers now? This cannot be undone.`)) return
    run(async () => { const r = await api('/api/admin/email/send', { method: 'POST', body: f }); setF({ subject: '', message: '' }); return r }, (r) => `Sent to ${r.sent} subscribers.`)
  }
  if (!info) return <p>Loading…</p>
  const ready = info.resend && info.from
  return (
    <div className="adm-form wide">
      <h1>Email</h1>
      <p>{ready ? 'Email sending is set up.' : 'Email sending is not set up yet. Add the RESEND_API_KEY and MAIL_FROM secrets on the server (see PATCH_NOTES).'}
        {' '}Subscribers: <strong>{info.subscribers}</strong>.</p>
      <p className="hint">Free Resend accounts can send about 100 emails a day, so a notification to a bigger list will be cut off.</p>

      <form onSubmit={save} className="adm-form">
        <h2>Automatic emails</h2>
        <label className="check"><input type="checkbox" checked={!!s.notifyOnLive} onChange={(e) => setS({ ...s, notifyOnLive: e.target.checked })} /> Email subscribers when a broadcast goes live (automatic status must be on)</label>
        <label htmlFor="ae">Send me an email when someone uses the contact form (optional)</label>
        <input id="ae" type="email" value={s.alertEmail || ''} onChange={(e) => setS({ ...s, alertEmail: e.target.value })} placeholder="you@example.com" />
        <button className="btn" type="submit">Save</button>
      </form>

      <h2>Send a test email</h2>
      <div className="row">
        <label className="sr" htmlFor="tt">Test address</label>
        <input id="tt" type="email" value={testTo} onChange={(e) => setTestTo(e.target.value)} placeholder="you@example.com" />
        <button type="button" className="btn btn-ghost" onClick={test} disabled={!ready}>Send test</button>
      </div>

      <h2>Email all subscribers</h2>
      <label htmlFor="es">Subject</label>
      <input id="es" value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} maxLength="150" />
      <label htmlFor="em">Message (blank line between paragraphs)</label>
      <textarea id="em" rows="6" value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} maxLength="4000" />
      <p className="hint">Each email has a "Watch live" style button to the Live page and an unsubscribe link.</p>
      <button type="button" className="btn" onClick={send} disabled={!ready || !f.subject || !f.message}>Send to all subscribers</button>
      <Msg ok={msg.ok} error={msg.error} />
    </div>
  )
}
