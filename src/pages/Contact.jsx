import { useState } from 'react'
import { api } from '../lib/api'
import { useSite } from '../lib/site.jsx'
import { usePageTitle } from '../lib/util'

export default function Contact() {
  const { t } = useSite()
  const [f, setF] = useState({ name: '', email: '', message: '', website: '' })
  const [state, setState] = useState({ done: false, error: '', busy: false })
  usePageTitle(`${t('contact.title')} · ${t('site.name')}`, t('contact.intro'))
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const submit = async (e) => {
    e.preventDefault()
    setState({ done: false, error: '', busy: true })
    try { await api('/api/contact', { method: 'POST', body: f }); setState({ done: true, error: '', busy: false }) }
    catch (x) { setState({ done: false, error: x.message, busy: false }) }
  }
  const direct = t('contact.direct')
  return (
    <>
      <section className="page-hero grain"><div className="wrap">
        <h1>{t('contact.title')}</h1>
        <p className="lead">{t('contact.intro')}</p>
      </div></section>
      <section className="section wrap narrow">
        {state.done ? <p className="done" role="status">{t('contact.done')}</p> : (
          <form className="contact-form" onSubmit={submit}>
            <label htmlFor="c-name">{t('contact.name')}</label>
            <input id="c-name" required maxLength="120" autoComplete="name" value={f.name} onChange={set('name')} />
            <label htmlFor="c-email">{t('contact.email')}</label>
            <input id="c-email" type="email" required autoComplete="email" value={f.email} onChange={set('email')} />
            <label htmlFor="c-msg">{t('contact.message')}</label>
            <textarea id="c-msg" required minLength="5" maxLength="4000" rows="7" value={f.message} onChange={set('message')} />
            <div className="hp" aria-hidden="true"><label htmlFor="c-web">Leave this empty</label><input id="c-web" tabIndex="-1" autoComplete="off" value={f.website} onChange={set('website')} /></div>
            {state.error && <p className="error" role="alert">{state.error}</p>}
            <button className="btn" type="submit" disabled={state.busy}>{state.busy ? t('ui.sending') : t('contact.btn.send')}</button>
          </form>
        )}
        {direct && <p className="mt-lg">Or write to <a className="inline-link" href={`mailto:${direct}`}>{direct}</a></p>}
      </section>
    </>
  )
}
