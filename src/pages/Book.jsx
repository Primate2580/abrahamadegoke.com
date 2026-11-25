import { useState } from 'react'
import { api } from '../lib/api'
import { useSite } from '../lib/site.jsx'
import { usePageTitle } from '../lib/util'

export default function Book() {
  const { t } = useSite()
  const blank = { name: '', email: '', phone: '', org: '', event_type: '', event_date: '', location: '', audience: '', message: '', website: '' }
  const [f, setF] = useState(blank)
  const [state, setState] = useState({ done: false, error: '', busy: false })
  usePageTitle(`${t('book.title')} · ${t('site.name')}`, t('book.intro'))
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const types = t('book.type.options').split('\n').map((x) => x.trim()).filter(Boolean)
  const submit = async (e) => {
    e.preventDefault()
    setState({ done: false, error: '', busy: true })
    try { await api('/api/booking', { method: 'POST', body: f }); setState({ done: true, error: '', busy: false }) }
    catch (x) { setState({ done: false, error: x.message, busy: false }) }
  }
  return (
    <>
      <section className="page-hero grain"><div className="wrap">
        <h1>{t('book.title')}</h1>
        <p className="lead">{t('book.intro')}</p>
      </div></section>
      <section className="section wrap narrow">
        {state.done ? <p className="done" role="status">{t('book.done')}</p> : (
          <form className="contact-form" onSubmit={submit}>
            <label htmlFor="b-name">{t('book.name')}</label>
            <input id="b-name" required maxLength="120" autoComplete="name" value={f.name} onChange={set('name')} />
            <label htmlFor="b-email">{t('book.email')}</label>
            <input id="b-email" type="email" required autoComplete="email" value={f.email} onChange={set('email')} />
            <label htmlFor="b-phone">{t('book.phone')}</label>
            <input id="b-phone" type="tel" maxLength="40" autoComplete="tel" value={f.phone} onChange={set('phone')} />
            <label htmlFor="b-org">{t('book.org')}</label>
            <input id="b-org" maxLength="150" value={f.org} onChange={set('org')} />
            <label htmlFor="b-type">{t('book.type')}</label>
            <select id="b-type" value={f.event_type} onChange={set('event_type')}>
              <option value="">–</option>
              {types.map((x) => <option key={x} value={x}>{x}</option>)}
            </select>
            <label htmlFor="b-date">{t('book.date')}</label>
            <input id="b-date" maxLength="100" value={f.event_date} onChange={set('event_date')} />
            <label htmlFor="b-loc">{t('book.location')}</label>
            <input id="b-loc" maxLength="200" value={f.location} onChange={set('location')} />
            <label htmlFor="b-aud">{t('book.audience')}</label>
            <input id="b-aud" maxLength="60" value={f.audience} onChange={set('audience')} />
            <label htmlFor="b-msg">{t('book.message')}</label>
            <textarea id="b-msg" required minLength="5" maxLength="4000" rows="6" value={f.message} onChange={set('message')} />
            <div className="hp" aria-hidden="true"><label htmlFor="b-web">Leave this empty</label><input id="b-web" tabIndex="-1" autoComplete="off" value={f.website} onChange={set('website')} /></div>
            {state.error && <p className="error" role="alert">{state.error}</p>}
            <button className="btn" type="submit" disabled={state.busy}>{state.busy ? t('ui.sending') : t('book.btn.send')}</button>
          </form>
        )}
      </section>
    </>
  )
}
